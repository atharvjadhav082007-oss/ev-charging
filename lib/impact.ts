/**
 * Pure user impact, CO2/INR savings, charging-hour histogram,
 * and natural-language insights computed from real Firestore bookings.
 */
import type { Booking } from '../data/dummyData';
import { EMISSION_AND_COST_CONFIG, normalizeVehicleCategory } from './config';
import { formatHourLabel, getDayName, parseBookingDate, parseTimeSlotStart } from './dateUtils';

export interface HourlyBucket {
  label: string;
  startHour: number;
  endHour: number;
  sessions: number;
}

export interface MonthlyBucket {
  month: string;
  sessions: number;
  kwh: number;
}

export interface NetworkShare {
  network: string;
  count: number;
  percentage: number;
  color: string;
}

export interface UserImpactReport {
  totalSessions: number;
  totalKwh: number;
  hasEstimatedKwh: boolean;
  co2SavedKg: number;
  rupeesSavedInr: number;
  evCostInr: number;
  petrolCostInr: number;
  monthlyData: MonthlyBucket[];
  networkData: NetworkShare[];
  hourlyHistogram: HourlyBucket[];
  insights: string[];
}

const NETWORK_COLORS = ['#00C853', '#3B82F6', '#F59E0B', '#8B5CF6', '#94A3B8'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function computeBookingKwh(booking: Booking): { kwh: number; estimated: boolean } {
  if (typeof booking.kwhUsed === 'number' && booking.kwhUsed > 0) {
    return { kwh: booking.kwhUsed, estimated: false };
  }
  if (typeof booking.estimatedKwh === 'number' && booking.estimatedKwh > 0) {
    return { kwh: booking.estimatedKwh, estimated: true };
  }
  const powerKw = booking.powerKw > 0 ? booking.powerKw : 22;
  return {
    kwh: Number((powerKw * EMISSION_AND_COST_CONFIG.defaultAssumedChargeHours).toFixed(1)),
    estimated: true,
  };
}

export function computeSavingsFromKwh(
  totalKwh: number,
  totalEvCostInr: number,
  vehicleType?: string
): { petrolKm: number; co2SavedKg: number; petrolCostInr: number; rupeesSavedInr: number } {
  const category = normalizeVehicleCategory(vehicleType);
  const evKmPerKwh = EMISSION_AND_COST_CONFIG.evKmPerKwh[category];
  const petrolKmPerLiter = EMISSION_AND_COST_CONFIG.petrolKmPerLiter[category];

  const petrolKm = totalKwh * evKmPerKwh;
  const petrolLiters = petrolKm / petrolKmPerLiter;
  const petrolCo2Kg = petrolLiters * EMISSION_AND_COST_CONFIG.petrolKgPerLiter;
  const gridCo2Kg = totalKwh * EMISSION_AND_COST_CONFIG.gridKgPerKwh;
  const co2SavedKg = Number(Math.max(0, petrolCo2Kg - gridCo2Kg).toFixed(1));

  const petrolCostInr = Math.round(petrolLiters * EMISSION_AND_COST_CONFIG.petrolPricePerLiterInr);
  const rupeesSavedInr = Math.round(Math.max(0, petrolCostInr - totalEvCostInr));

  return {
    petrolKm: Number(petrolKm.toFixed(1)),
    co2SavedKg,
    petrolCostInr,
    rupeesSavedInr,
  };
}

export function computeUserImpactStats(
  bookings: Booking[],
  vehicleType?: string
): UserImpactReport {
  const validBookings = bookings.filter((b) => b.status !== 'Cancelled');
  const totalSessions = validBookings.length;

  let totalKwh = 0;
  let hasEstimatedKwh = false;
  let evCostInr = 0;

  const monthMap = new Map<string, { sessions: number; kwh: number; sortKey: number }>();
  const networkMap = new Map<string, number>();
  const dayCounts = new Array<number>(7).fill(0);
  const hourCounts = new Array<number>(24).fill(0);

  const histogramBuckets: HourlyBucket[] = [
    { label: '6-9 AM', startHour: 6, endHour: 9, sessions: 0 },
    { label: '9-12 PM', startHour: 9, endHour: 12, sessions: 0 },
    { label: '12-3 PM', startHour: 12, endHour: 15, sessions: 0 },
    { label: '3-6 PM', startHour: 15, endHour: 18, sessions: 0 },
    { label: '6-11 PM', startHour: 18, endHour: 23, sessions: 0 },
  ];

  for (const b of validBookings) {
    const { kwh, estimated } = computeBookingKwh(b);
    totalKwh += kwh;
    if (estimated) hasEstimatedKwh = true;
    evCostInr += b.cost > 0 ? b.cost : Math.round(kwh * EMISSION_AND_COST_CONFIG.defaultEvTariffPerKwhInr);

    const parsedDate = parseBookingDate(b.date);
    if (parsedDate) {
      dayCounts[parsedDate.getDay()] += 1;
      const key = `${MONTH_NAMES[parsedDate.getMonth()]} ${String(parsedDate.getFullYear()).slice(-2)}`;
      const sortKey = parsedDate.getFullYear() * 12 + parsedDate.getMonth();
      const prev = monthMap.get(key) || { sessions: 0, kwh: 0, sortKey };
      monthMap.set(key, {
        sessions: prev.sessions + 1,
        kwh: Number((prev.kwh + kwh).toFixed(1)),
        sortKey,
      });
    }

    const net = b.network || 'Public Network';
    networkMap.set(net, (networkMap.get(net) || 0) + 1);

    const parsedTime = parseTimeSlotStart(b.timeSlot);
    if (parsedTime) {
      hourCounts[parsedTime.hour] += 1;
      const bucket = histogramBuckets.find(
        (bk) => parsedTime.hour >= bk.startHour && parsedTime.hour < bk.endHour
      );
      if (bucket) bucket.sessions += 1;
    }
  }

  totalKwh = Number(totalKwh.toFixed(1));
  const savings = computeSavingsFromKwh(totalKwh, evCostInr, vehicleType);

  const monthlyData: MonthlyBucket[] = Array.from(monthMap.entries())
    .sort((a, b) => a[1].sortKey - b[1].sortKey)
    .slice(-6)
    .map(([month, val]) => ({ month, sessions: val.sessions, kwh: val.kwh }));

  const networkData: NetworkShare[] = Array.from(networkMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([network, count], idx) => ({
      network,
      count,
      percentage: totalSessions > 0 ? Math.round((count / totalSessions) * 100) : 0,
      color: NETWORK_COLORS[idx % NETWORK_COLORS.length],
    }));

  const insights: string[] = [];
  if (totalSessions > 0) {
    const topDayIdx = dayCounts.indexOf(Math.max(...dayCounts));
    const topHourIdx = hourCounts.indexOf(Math.max(...hourCounts));
    insights.push(
      `You charge most often on ${getDayName(topDayIdx)}s around ${formatHourLabel(topHourIdx)}.`
    );

    if (topHourIdx >= 17 && topHourIdx <= 21) {
      insights.push(
        'Shifting from evening peak (5-9 PM) to 11 AM-2 PM solar hours can save ~10-15 min of wait time per visit.'
      );
    } else {
      insights.push(
        'Your usual charging hours avoid the 5-9 PM peak, saving an estimated ~8-12 min of queue time per session.'
      );
    }

    const monthCount = Math.max(1, monthlyData.length);
    const avgMonthlySavings = Math.round(savings.rupeesSavedInr / monthCount);
    insights.push(
      `You saved ₹${savings.rupeesSavedInr.toLocaleString()} total vs petrol (~₹${avgMonthlySavings.toLocaleString()}/month) and avoided ${savings.co2SavedKg} kg of CO2.`
    );
  }

  return {
    totalSessions,
    totalKwh,
    hasEstimatedKwh,
    co2SavedKg: savings.co2SavedKg,
    rupeesSavedInr: savings.rupeesSavedInr,
    evCostInr,
    petrolCostInr: savings.petrolCostInr,
    monthlyData,
    networkData,
    hourlyHistogram: histogramBuckets,
    insights,
  };
}
