/**
 * Pure Range Rescue logic for emergency low-battery station reachability,
 * eco-speed recommendation, and ETA calculation.
 */
import type { Booking, Station } from '../data/dummyData';
import {
  AC_EFFICIENCY_PENALTY,
  ECO_SPEED_KMH,
  OSRM_BASE_URL,
  OSRM_TIMEOUT_MS,
  ROAD_DISTANCE_MULTIPLIER,
  SAFETY_RESERVE_PCT,
  TIGHT_MARGIN_ARRIVAL_PCT,
  TIGHT_MARGIN_SPEED_PENALTY_KMH,
  TRAFFIC_EFFICIENCY_FACTOR,
  VEHICLE_RANGES_KM,
  normalizeVehicleCategory,
} from './config';
import { computeStationHourQueueRisk, type QueueRiskResult } from './queueRisk';
import { isStationCompatible } from './stationScoring';

export interface RescueCandidate {
  station: Station;
  roadDistKm: number;
  usedOsrm: boolean;
  arrivalBatteryPct: number;
  ecoSpeedKmh: number;
  etaMinutes: number;
  queueRisk: QueueRiskResult;
  isRisky: boolean;
}

export interface RangeRescueReport {
  reachableRangeKm: number;
  efficiencyFactor: number;
  reachableStations: RescueCandidate[];
  nearestRiskyStation: RescueCandidate | null;
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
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

export function getEfficiencyFactor(vehicleType: string | undefined, acOn: boolean): number {
  const category = normalizeVehicleCategory(vehicleType);
  const penalty = category === 'Car' && acOn ? AC_EFFICIENCY_PENALTY : 0;
  return Number((TRAFFIC_EFFICIENCY_FACTOR - penalty).toFixed(2));
}

export function computeReachableRangeKm(
  batteryPct: number,
  vehicleType: string | undefined,
  acOn: boolean,
  realRangeKm?: number
): number {
  const category = normalizeVehicleCategory(vehicleType);
  const fullRangeKm = realRangeKm && realRangeKm > 0 ? realRangeKm : VEHICLE_RANGES_KM[category];
  const efficiencyFactor = getEfficiencyFactor(category, acOn);
  const usablePct = Math.max(0, batteryPct - SAFETY_RESERVE_PCT);
  return Number(((usablePct / 100) * fullRangeKm * efficiencyFactor).toFixed(1));
}

export function estimateRoadDistanceKm(
  userLat: number,
  userLng: number,
  stationLat: number,
  stationLng: number
): number {
  return Number((haversineKm(userLat, userLng, stationLat, stationLng) * ROAD_DISTANCE_MULTIPLIER).toFixed(2));
}

/**
 * Fetches actual road distance from public OSRM API with a 3s timeout,
 * falling back to Haversine * 1.3 on any failure.
 */
export async function fetchOsrmRoadDistanceKm(
  userLat: number,
  userLng: number,
  stationLat: number,
  stationLng: number
): Promise<{ roadDistKm: number; usedOsrm: boolean }> {
  const fallback = estimateRoadDistanceKm(userLat, userLng, stationLat, stationLng);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OSRM_TIMEOUT_MS);
  try {
    const url = `${OSRM_BASE_URL}/${userLng},${userLat};${stationLng},${stationLat}?overview=false`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return { roadDistKm: fallback, usedOsrm: false };
    const data = await res.json();
    const meters = data?.routes?.[0]?.distance;
    if (typeof meters === 'number' && meters > 0) {
      return { roadDistKm: Number((meters / 1000).toFixed(2)), usedOsrm: true };
    }
    return { roadDistKm: fallback, usedOsrm: false };
  } catch {
    return { roadDistKm: fallback, usedOsrm: false };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Evaluates all stations for Range Rescue:
 * - arrivalBatteryPct = batteryPct - (roadDistKm / (fullRangeKm * efficiencyFactor)) * 100
 * - Filters reachable stations with arrival >= 5%, sorted by highest arrival battery then lowest queue risk.
 * - If none reachable, returns nearest station marked isRisky = true.
 */
export function evaluateRangeRescue(params: {
  batteryPct: number;
  vehicleType?: string;
  realRangeKm?: number;
  acOn: boolean;
  userLat: number;
  userLng: number;
  stations: Station[];
  bookings: Booking[];
  roadDistancesById?: Record<string, { roadDistKm: number; usedOsrm: boolean }>;
  now?: Date;
}): RangeRescueReport {
  const {
    batteryPct,
    vehicleType,
    realRangeKm,
    acOn,
    userLat,
    userLng,
    stations,
    bookings,
    roadDistancesById = {},
    now = new Date(),
  } = params;

  const category = normalizeVehicleCategory(vehicleType);
  const fullRangeKm = realRangeKm && realRangeKm > 0 ? realRangeKm : VEHICLE_RANGES_KM[category];
  const efficiencyFactor = getEfficiencyFactor(category, acOn);
  const reachableRangeKm = computeReachableRangeKm(batteryPct, category, acOn, fullRangeKm);
  const effectiveFullRangeKm = fullRangeKm * efficiencyFactor;

  const compatible = stations.filter((s) => isStationCompatible(s, category));
  const pool = compatible.length > 0 ? compatible : stations;

  const evaluated: RescueCandidate[] = pool.map((station) => {
    const override = roadDistancesById[station.id];
    const roadDistKm = override
      ? override.roadDistKm
      : estimateRoadDistanceKm(userLat, userLng, station.lat, station.lng);
    const usedOsrm = override ? override.usedOsrm : false;

    const arrivalBatteryPct = Number(
      (batteryPct - (roadDistKm / effectiveFullRangeKm) * 100).toFixed(1)
    );

    const baseEco = ECO_SPEED_KMH[category];
    const ecoSpeedKmh =
      arrivalBatteryPct < TIGHT_MARGIN_ARRIVAL_PCT
        ? Math.max(15, baseEco - TIGHT_MARGIN_SPEED_PENALTY_KMH)
        : baseEco;

    const etaMinutes = Math.max(1, Math.round((roadDistKm / ecoSpeedKmh) * 60));
    const connectorCount = station.connectors.reduce((sum, c) => sum + c.count, 0) || 1;
    const queueRisk = computeStationHourQueueRisk({
      stationId: station.id,
      connectorCount,
      targetDate: now,
      targetHour: now.getHours(),
      bookings,
      now,
    });

    return {
      station,
      roadDistKm,
      usedOsrm,
      arrivalBatteryPct,
      ecoSpeedKmh,
      etaMinutes,
      queueRisk,
      isRisky: arrivalBatteryPct < SAFETY_RESERVE_PCT,
    };
  });

  const reachableStations = evaluated
    .filter((c) => c.arrivalBatteryPct >= SAFETY_RESERVE_PCT)
    .sort((a, b) => {
      if (b.arrivalBatteryPct !== a.arrivalBatteryPct) {
        return b.arrivalBatteryPct - a.arrivalBatteryPct;
      }
      return a.queueRisk.risk - b.queueRisk.risk;
    });

  const nearestRiskyStation =
    reachableStations.length === 0 && evaluated.length > 0
      ? [...evaluated].sort((a, b) => a.roadDistKm - b.roadDistKm)[0]
      : null;

  return {
    reachableRangeKm,
    efficiencyFactor,
    reachableStations,
    nearestRiskyStation,
  };
}
