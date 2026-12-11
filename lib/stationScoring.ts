/**
 * Pure Best Match station recommender combining distance, charger-speed fit,
 * and live/baseline queue risk.
 */
import type { Booking, Station } from '../data/dummyData';
import {
  LOW_BATTERY_SCORING_THRESHOLD_PCT,
  SCORING_WEIGHTS,
  VEHICLE_COMPATIBLE_CONNECTORS,
  normalizeVehicleCategory,
} from './config';
import { computeStationHourQueueRisk, findLowCrowdUntilHour, type QueueRiskResult } from './queueRisk';
import { formatHourLabel } from './dateUtils';

export interface ScoredStation {
  station: Station;
  distanceKm: number;
  maxPowerKw: number;
  queueRisk: QueueRiskResult;
  lowCrowdLabel: string;
  bestSlotLabel: string;
  score: number;
  whyChips: string[];
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function isStationCompatible(station: Station, vehicleType?: string): boolean {
  const category = normalizeVehicleCategory(vehicleType);
  const allowed = VEHICLE_COMPATIBLE_CONNECTORS[category];
  return station.connectors.some((c) => allowed.includes(c.type));
}

export function getMaxCompatiblePowerKw(station: Station, vehicleType?: string): number {
  const category = normalizeVehicleCategory(vehicleType);
  const allowed = VEHICLE_COMPATIBLE_CONNECTORS[category];
  const powers = station.connectors
    .filter((c) => allowed.includes(c.type))
    .map((c) => c.powerKw);
  return powers.length > 0 ? Math.max(...powers) : 0;
}

/**
 * Scores and ranks compatible stations for the Best Match card and Range Rescue.
 */
export function recommendBestStations(params: {
  stations: Station[];
  vehicleType?: string;
  batteryPct: number;
  userLat: number;
  userLng: number;
  bookings: Booking[];
  now?: Date;
}): ScoredStation[] {
  const { stations, vehicleType, batteryPct, userLat, userLng, bookings, now = new Date() } = params;
  const compatible = stations.filter((s) => isStationCompatible(s, vehicleType));
  if (compatible.length === 0) return [];

  const weights =
    batteryPct <= LOW_BATTERY_SCORING_THRESHOLD_PCT
      ? SCORING_WEIGHTS.lowBattery
      : SCORING_WEIGHTS.normal;

  const currentHour = now.getHours();
  const distances = compatible.map((s) => haversineKm(userLat, userLng, s.lat, s.lng));
  const maxDist = Math.max(1, ...distances);
  const maxPowers = compatible.map((s) => getMaxCompatiblePowerKw(s, vehicleType));
  const maxPowerOverall = Math.max(22, ...maxPowers);

  const scored: ScoredStation[] = compatible.map((station, idx) => {
    const distanceKm = distances[idx];
    const maxPowerKw = maxPowers[idx];
    const totalConnectors = station.connectors.reduce((sum, c) => sum + c.count, 0) || 1;

    const queueRisk = computeStationHourQueueRisk({
      stationId: station.id,
      connectorCount: totalConnectors,
      targetDate: now,
      targetHour: currentHour,
      bookings,
      now,
    });

    const lowCrowd = findLowCrowdUntilHour({
      stationId: station.id,
      connectorCount: totalConnectors,
      bookings,
      now,
    });

    const distScore = 1 - Math.min(1, distanceKm / maxDist);
    const speedScore = Math.min(1, maxPowerKw / maxPowerOverall);
    const crowdScore = Math.max(0, 1 - Math.min(1, queueRisk.risk));

    const totalScore =
      weights.distance * distScore +
      weights.speed * speedScore +
      weights.crowd * crowdScore;

    // Pick lowest-risk upcoming hour in the next 4 hours as best pre-selected slot
    let bestHour = Math.min(22, Math.max(6, currentHour + 1));
    let bestRisk = Infinity;
    for (let h = bestHour; h <= Math.min(22, bestHour + 3); h++) {
      const r = computeStationHourQueueRisk({
        stationId: station.id,
        connectorCount: totalConnectors,
        targetDate: now,
        targetHour: h,
        bookings,
        now,
      });
      if (r.risk < bestRisk) {
        bestRisk = r.risk;
        bestHour = h;
      }
    }

    const chargerChip = maxPowerKw >= 50 ? `Fast charger (${maxPowerKw}kW)` : `${maxPowerKw}kW fit`;
    const crowdChip =
      queueRisk.level === 'Low'
        ? `${lowCrowd.label}${queueRisk.isEstimated ? ' (Est.)' : ''}`
        : `${queueRisk.level} crowd${queueRisk.isEstimated ? ' (Est.)' : ''}`;

    return {
      station,
      distanceKm,
      maxPowerKw,
      queueRisk,
      lowCrowdLabel: lowCrowd.label,
      bestSlotLabel: `${formatHourLabel(bestHour).replace(' ', ':00 ')}`,
      score: Number(totalScore.toFixed(3)),
      whyChips: [
        `${distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${distanceKm.toFixed(1)} km`} away`,
        chargerChip,
        crowdChip,
      ],
    };
  });

  return scored.sort((a, b) => b.score - a.score);
}
