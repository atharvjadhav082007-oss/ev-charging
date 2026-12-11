/**
 * Pure queue-risk and crowd prediction logic using Firestore booking history
 * with a documented baseline hourly demand fallback.
 */
import type { Booking } from '../data/dummyData';
import {
  BASELINE_HOURLY_DEMAND,
  MIN_STATION_HISTORY_COUNT,
  QUEUE_RISK_THRESHOLDS,
  WEEK_DECAY_WEIGHTS,
} from './config';
import { formatHourLabel, parseBookingDate, parseTimeSlotStart } from './dateUtils';

export type QueueRiskLevel = 'Low' | 'Medium' | 'High';

export interface QueueRiskResult {
  risk: number;
  level: QueueRiskLevel;
  expectedWaitMinutes: number;
  isEstimated: boolean;
}

export interface LowCrowdWindow {
  untilHour: number | null;
  label: string;
  isEstimated: boolean;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MS_PER_MIN = 60 * 1000;

export function classifyQueueRisk(risk: number): QueueRiskLevel {
  if (risk < QUEUE_RISK_THRESHOLDS.lowMax) return 'Low';
  if (risk <= QUEUE_RISK_THRESHOLDS.mediumMax) return 'Medium';
  return 'High';
}

/**
 * Computes queueRisk per station per hour:
 * (averaged bookings for same weekday & hour over last 28 days + upcoming bookings in next 60 min) / connectorCount.
 * Falls back to BASELINE_HOURLY_DEMAND when station has < MIN_STATION_HISTORY_COUNT bookings in 28 days.
 */
export function computeStationHourQueueRisk(params: {
  stationId: string;
  connectorCount: number;
  targetDate: Date;
  targetHour: number;
  bookings: Booking[];
  now?: Date;
}): QueueRiskResult {
  const { stationId, connectorCount, targetDate, targetHour, bookings, now = new Date() } = params;
  const safeConnectors = Math.max(1, connectorCount);
  const targetWeekday = targetDate.getDay();
  const windowStartMs = now.getTime() - 28 * MS_PER_DAY;
  const hour = ((targetHour % 24) + 24) % 24;

  const stationRecentBookings = bookings.filter((b) => {
    if (b.stationId !== stationId || b.status === 'Cancelled') return false;
    const parsedDate = parseBookingDate(b.date);
    if (!parsedDate) return false;
    return parsedDate.getTime() >= windowStartMs && parsedDate.getTime() <= now.getTime() + 7 * MS_PER_DAY;
  });

  // Count upcoming bookings in the next 60 minutes for this station
  const isTargetToday =
    targetDate.getFullYear() === now.getFullYear() &&
    targetDate.getMonth() === now.getMonth() &&
    targetDate.getDate() === now.getDate();

  let upcomingNext60Min = 0;
  if (isTargetToday && (hour === now.getHours() || hour === (now.getHours() + 1) % 24)) {
    for (const b of stationRecentBookings) {
      const d = parseBookingDate(b.date);
      const t = parseTimeSlotStart(b.timeSlot);
      if (!d || !t) continue;
      const slotDate = new Date(d.getFullYear(), d.getMonth(), d.getDate(), t.hour, t.minute);
      const diffMin = (slotDate.getTime() - now.getTime()) / MS_PER_MIN;
      if (diffMin >= 0 && diffMin <= 60) {
        upcomingNext60Min += 1;
      }
    }
  }

  // If little or no booking history exists for this station, use documented baseline demand curve
  if (stationRecentBookings.length < MIN_STATION_HISTORY_COUNT) {
    const baseline = BASELINE_HOURLY_DEMAND[hour] ?? 0.3;
    const rawRisk = Math.min(1.5, baseline + upcomingNext60Min / safeConnectors);
    const level = classifyQueueRisk(rawRisk);
    const expectedWaitMinutes = level === 'Low' ? 2 : level === 'Medium' ? 10 : 22;
    return {
      risk: Number(rawRisk.toFixed(2)),
      level,
      expectedWaitMinutes,
      isEstimated: true,
    };
  }

  // Exponential Time Decay across the last 4 weeks (0.45, 0.28, 0.17, 0.10)
  const weekCounts = [0, 0, 0, 0];
  for (const b of stationRecentBookings) {
    const d = parseBookingDate(b.date);
    const t = parseTimeSlotStart(b.timeSlot);
    if (!d || !t) continue;
    if (d.getTime() < windowStartMs || d.getTime() > now.getTime()) continue;
    if (d.getDay() !== targetWeekday || t.hour !== hour) continue;

    const daysAgo = Math.max(0, (now.getTime() - d.getTime()) / MS_PER_DAY);
    const weekIdx = Math.min(3, Math.floor(daysAgo / 7));
    weekCounts[weekIdx] += 1;
  }

  const weightedHistoricalBookings = weekCounts.reduce(
    (sum, count, idx) => sum + count * WEEK_DECAY_WEIGHTS[idx],
    0
  );
  const rawRisk = Math.min(1.5, (weightedHistoricalBookings + upcomingNext60Min) / safeConnectors);
  const level = classifyQueueRisk(rawRisk);
  const expectedWaitMinutes = Math.round(rawRisk * 18);

  return {
    risk: Number(rawRisk.toFixed(2)),
    level,
    expectedWaitMinutes,
    isEstimated: false,
  };
}

/**
 * Finds the first upcoming hour today that is Medium or High crowd.
 * Returns e.g. "Low crowd until 6 PM".
 */
export function findLowCrowdUntilHour(params: {
  stationId: string;
  connectorCount: number;
  bookings: Booking[];
  now?: Date;
}): LowCrowdWindow {
  const { stationId, connectorCount, bookings, now = new Date() } = params;
  const startHour = now.getHours();
  let anyEstimated = false;

  for (let offset = 1; offset <= 12; offset++) {
    const checkHour = (startHour + offset) % 24;
    const checkDate = new Date(now);
    if (startHour + offset >= 24) {
      checkDate.setDate(checkDate.getDate() + 1);
    }

    const res = computeStationHourQueueRisk({
      stationId,
      connectorCount,
      targetDate: checkDate,
      targetHour: checkHour,
      bookings,
      now,
    });
    if (res.isEstimated) anyEstimated = true;

    if (res.level === 'Medium' || res.level === 'High') {
      return {
        untilHour: checkHour,
        label: `Low crowd until ${formatHourLabel(checkHour)}`,
        isEstimated: anyEstimated,
      };
    }
  }

  return {
    untilHour: null,
    label: 'Low crowd next 12 hrs',
    isEstimated: anyEstimated,
  };
}
