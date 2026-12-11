/**
 * Pure Greenest Slot & Fastest Slot evaluator for TimeSlotGrid.
 * Combines 10:00-16:00 solar hours with live/baseline queue risk.
 */
import type { Booking } from '../data/dummyData';
import { EMISSION_AND_COST_CONFIG, SOLAR_HOURS } from './config';
import { parseBookingDate, parseTimeSlotStart } from './dateUtils';
import { computeStationHourQueueRisk, type QueueRiskResult } from './queueRisk';

export interface EvaluatedSlot {
  time: string;
  hour: number;
  available: boolean;
  isSolarHour: boolean;
  queueRisk: QueueRiskResult;
  greenScore: number;
  isGreenest: boolean;
  isFastest: boolean;
}

export interface SlotEvaluationSummary {
  slots: EvaluatedSlot[];
  greenestTime: string | null;
  fastestTime: string | null;
  comparisonText: string | null;
}

export function evaluateTimeSlots(params: {
  slotTimes: string[];
  occupiedTimes: string[];
  stationId: string;
  connectorCount: number;
  dateStr: string;
  bookings: Booking[];
  estimatedKwh?: number;
  now?: Date;
}): SlotEvaluationSummary {
  const {
    slotTimes,
    occupiedTimes,
    stationId,
    connectorCount,
    dateStr,
    bookings,
    estimatedKwh = 20,
    now = new Date(),
  } = params;

  const targetDate = parseBookingDate(dateStr) || now;
  const occupiedSet = new Set(occupiedTimes);

  const evaluated: EvaluatedSlot[] = slotTimes.map((time) => {
    const parsed = parseTimeSlotStart(time);
    const hour = parsed ? parsed.hour : 12;
    const available = !occupiedSet.has(time);
    const isSolarHour = hour >= SOLAR_HOURS.startHour && hour < SOLAR_HOURS.endHour;

    const queueRisk = computeStationHourQueueRisk({
      stationId,
      connectorCount,
      targetDate,
      targetHour: hour,
      bookings,
      now,
    });

    const crowdScore = Math.max(0, 1 - Math.min(1, queueRisk.risk));
    const greenScore = (isSolarHour ? 0.65 : 0) + 0.35 * crowdScore;

    return {
      time,
      hour,
      available,
      isSolarHour,
      queueRisk,
      greenScore: Number(greenScore.toFixed(3)),
      isGreenest: false,
      isFastest: false,
    };
  });

  const availableSlots = evaluated.filter((s) => s.available);
  if (availableSlots.length === 0) {
    return {
      slots: evaluated,
      greenestTime: null,
      fastestTime: null,
      comparisonText: null,
    };
  }

  const greenest = [...availableSlots].sort((a, b) => b.greenScore - a.greenScore)[0];
  const fastest = [...availableSlots].sort((a, b) => {
    if (a.queueRisk.expectedWaitMinutes !== b.queueRisk.expectedWaitMinutes) {
      return a.queueRisk.expectedWaitMinutes - b.queueRisk.expectedWaitMinutes;
    }
    return a.queueRisk.risk - b.queueRisk.risk;
  })[0];

  greenest.isGreenest = true;
  fastest.isFastest = true;

  // Compare Greenest Slot against the 7 PM (19:00) peak
  const peak7PmRisk = computeStationHourQueueRisk({
    stationId,
    connectorCount,
    targetDate,
    targetHour: 19,
    bookings,
    now,
  });

  const co2SavedKg = greenest.isSolarHour
    ? Number(
        (
          estimatedKwh *
          EMISSION_AND_COST_CONFIG.gridKgPerKwh *
          SOLAR_HOURS.solarGridReductionFactor
        ).toFixed(1)
      )
    : 0;
  const waitSavedMin = Math.max(0, peak7PmRisk.expectedWaitMinutes - greenest.queueRisk.expectedWaitMinutes);

  const estTag = greenest.queueRisk.isEstimated ? ' (Estimate)' : '';
  const comparisonText = `≈ ${co2SavedKg} kg less CO2 and ~${waitSavedMin} min less waiting than the 7 PM peak${estTag}`;

  return {
    slots: evaluated,
    greenestTime: greenest.time,
    fastestTime: fastest.time,
    comparisonText,
  };
}
