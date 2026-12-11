/**
 * Central configuration constants for ChargeGo on-device AI/analytics features.
 * All range, efficiency, emission, cost, scoring, and demand baseline parameters live here.
 */

export type VehicleCategory = 'Car' | 'Bike' | 'Scooty' | 'E-Rickshaw';

/** Full-charge real-world baseline range (km) per vehicle category. */
export const VEHICLE_RANGES_KM: Record<VehicleCategory, number> = {
  Car: 280,
  Bike: 100,
  Scooty: 80,
  'E-Rickshaw': 90,
};

/** Default traffic/elevation buffer applied to all vehicles. */
export const TRAFFIC_EFFICIENCY_FACTOR = 0.85;

/** Additional efficiency penalty when A/C is on (Cars only). */
export const AC_EFFICIENCY_PENALTY = 0.07;

/** Minimum battery % reserve required at arrival for safe reachability. */
export const SAFETY_RESERVE_PCT = 5;

/** Low battery threshold (%) that triggers the Range Rescue button on Home. */
export const RESCUE_TRIGGER_BATTERY_PCT = 20;

/** Low battery threshold (%) that raises distance weight in Best Match scoring. */
export const LOW_BATTERY_SCORING_THRESHOLD_PCT = 30;

/** Multiplier applied to straight-line Haversine distance to estimate road distance. */
export const ROAD_DISTANCE_MULTIPLIER = 1.3;

/** OSRM public routing API endpoint and timeout (ms). */
export const OSRM_BASE_URL = 'https://router.project-osrm.org/route/v1/driving';
export const OSRM_TIMEOUT_MS = 3000;

/** Recommended eco-driving speed (km/h) per vehicle category. */
export const ECO_SPEED_KMH: Record<VehicleCategory, number> = {
  Car: 50,
  Bike: 45,
  Scooty: 40,
  'E-Rickshaw': 30,
};

/** Speed reduction (km/h) when arrival battery is below 10%. */
export const TIGHT_MARGIN_ARRIVAL_PCT = 10;
export const TIGHT_MARGIN_SPEED_PENALTY_KMH = 5;

/** Compatible connector types per vehicle category. */
export const VEHICLE_COMPATIBLE_CONNECTORS: Record<VehicleCategory, readonly string[]> = {
  Car: ['CCS2', 'Type2', 'CHAdeMO'],
  Bike: ['Type2'],
  Scooty: ['Type2'],
  'E-Rickshaw': ['Type2'],
};

/** Queue risk thresholds (utilization ratio = demand / connectors). */
export const QUEUE_RISK_THRESHOLDS = {
  lowMax: 0.4,
  mediumMax: 0.75,
} as const;

/**
 * Documented baseline demand curve by hour of day (0-23) used when a station
 * has little or no booking history. Low overnight, higher 8-10 AM and 5-9 PM.
 */
export const BASELINE_HOURLY_DEMAND: readonly number[] = [
  0.10, // 00:00
  0.08, // 01:00
  0.08, // 02:00
  0.08, // 03:00
  0.10, // 04:00
  0.15, // 05:00
  0.22, // 06:00
  0.35, // 07:00
  0.62, // 08:00 (Morning peak)
  0.72, // 09:00 (Morning peak)
  0.55, // 10:00 (Morning peak tail)
  0.38, // 11:00
  0.35, // 12:00
  0.35, // 13:00
  0.32, // 14:00
  0.36, // 15:00
  0.42, // 16:00
  0.68, // 17:00 (Evening peak)
  0.80, // 18:00 (Evening peak)
  0.85, // 19:00 (Evening peak)
  0.76, // 20:00 (Evening peak)
  0.58, // 21:00 (Evening peak tail)
  0.28, // 22:00
  0.16, // 23:00
];

/** Minimum number of recent bookings required before trusting station history over baseline. */
export const MIN_STATION_HISTORY_COUNT = 2;

/**
 * Exponential time-decay weights across the last 4 weeks (sum = 1.0).
 * Index 0 = most recent 7 days (0.45), Index 3 = 22-28 days ago (0.10).
 */
export const WEEK_DECAY_WEIGHTS: readonly [number, number, number, number] = [0.45, 0.28, 0.17, 0.10];

/** Scoring weights for Best Match station recommender. */
export const SCORING_WEIGHTS = {
  normal: {
    distance: 0.35,
    speed: 0.35,
    crowd: 0.30,
  },
  lowBattery: {
    distance: 0.55,
    speed: 0.25,
    crowd: 0.20,
  },
} as const;

/** Solar generation window (inclusive start hour, exclusive end hour) for Greenest Slot. */
export const SOLAR_HOURS = {
  startHour: 10,
  endHour: 16,
  /** Estimated grid emission reduction factor during peak solar window (25% cleaner). */
  solarGridReductionFactor: 0.25,
} as const;

/** Emission and fuel cost constants for CO2 and INR savings calculations. */
export const EMISSION_AND_COST_CONFIG = {
  gridKgPerKwh: 0.82,
  petrolKgPerLiter: 2.31,
  petrolPricePerLiterInr: 105,
  defaultEvTariffPerKwhInr: 18,
  defaultAssumedChargeHours: 0.5,
  petrolKmPerLiter: {
    Car: 15,
    Bike: 45,
    Scooty: 45,
    'E-Rickshaw': 25,
  } as Record<VehicleCategory, number>,
  evKmPerKwh: {
    Car: 6.5,
    Bike: 35,
    Scooty: 40,
    'E-Rickshaw': 12,
  } as Record<VehicleCategory, number>,
} as const;

/** AsyncStorage keys for persisted battery state, AC toggle, and offline caches. */
export const STORAGE_KEYS = {
  batteryPct: 'chargego_battery_pct_v1',
  acOn: 'chargego_ac_on_v1',
  cachedStations: 'chargego_cached_stations_v1',
  cachedBookings: 'chargego_cached_bookings_v1',
} as const;

/** Normalizes any vehicle type string into a supported VehicleCategory. */
export function normalizeVehicleCategory(type?: string): VehicleCategory {
  if (type === 'Bike' || type === 'Scooty' || type === 'Car' || type === 'E-Rickshaw') {
    return type;
  }
  return 'Car';
}
