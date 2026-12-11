import test from 'node:test';
import assert from 'node:assert/strict';
import type { Booking, Station } from '../../data/dummyData';
import {
  computeReachableRangeKm,
  evaluateRangeRescue,
  getEfficiencyFactor,
} from '../rangeRescue';
import { computeStationHourQueueRisk, findLowCrowdUntilHour } from '../queueRisk';
import { evaluateTimeSlots } from '../greenestSlot';
import { computeSavingsFromKwh, computeUserImpactStats } from '../impact';
import { learnUserScoringWeights, recommendBestStations } from '../stationScoring';
import { fitCostRegressionOLS } from '../regression';
import { getVehicleSpecs } from '../../data/vehicleDatabase';
import { formatBookingDate } from '../dateUtils';
import { SCORING_WEIGHTS } from '../config';

const makeStation = (id: string, lat: number, lng: number, type: 'CCS2' | 'Type2' = 'CCS2', powerKw = 50): Station => ({
  id,
  name: `Station ${id}`,
  network: 'TestNet',
  networkColor: '#00C853',
  address: 'Pune',
  lat,
  lng,
  connectors: [{ type, powerKw, count: 2, available: 2, status: 'Available' }],
  pricePerKwh: 18,
  rating: 4.5,
  ratingBreakdown: { speed: 4.5, cleanliness: 4.5, amenities: 4.5 },
  hours: '24x7',
  is24x7: true,
  amenities: ['Parking'],
  amenityEmojis: [],
  nearbyPlaces: [],
  reviews: [],
  distance: '1 km',
  status: 'Available',
});

test('rangeRescue: AC on reduces Car efficiency factor and reachable range', () => {
  assert.equal(getEfficiencyFactor('Car', false), 0.85);
  assert.equal(getEfficiencyFactor('Car', true), 0.78);
  assert.equal(getEfficiencyFactor('Bike', true), 0.85);

  const rangeNoAc = computeReachableRangeKm(20, 'Car', false);
  const rangeAc = computeReachableRangeKm(20, 'Car', true);
  assert.ok(rangeNoAc > rangeAc, 'AC on should reduce reachable range for Car');
  assert.equal(rangeNoAc, 35.7);
  assert.equal(rangeAc, 32.8);
});

test('rangeRescue: low battery and tight margin (<10% arrival) reduces eco speed by 5 km/h', () => {
  const nearStation = makeStation('s1', 18.525, 73.8567); // ~0.5 km north
  const tightStation = makeStation('s2', 18.61, 73.8567); // ~10 km north -> ~13 km road
  const report = evaluateRangeRescue({
    batteryPct: 12,
    vehicleType: 'Car',
    acOn: false,
    userLat: 18.5204,
    userLng: 73.8567,
    stations: [tightStation, nearStation],
    bookings: [],
    roadDistancesById: {
      s1: { roadDistKm: 2.0, usedOsrm: false },
      s2: { roadDistKm: 13.0, usedOsrm: false }, // 12 - (13/238)*100 ≈ 6.5% arrival (<10%)
    },
  });

  assert.equal(report.reachableStations.length, 2);
  assert.equal(report.reachableStations[0].station.id, 's1');
  assert.equal(report.reachableStations[0].ecoSpeedKmh, 50);
  assert.equal(report.reachableStations[1].station.id, 's2');
  assert.equal(report.reachableStations[1].ecoSpeedKmh, 45);
});

test('rangeRescue: no reachable station returns nearest station marked risky', () => {
  const farStation = makeStation('far', 19.076, 72.8777); // Mumbai ~120+ km from Pune
  const report = evaluateRangeRescue({
    batteryPct: 8,
    vehicleType: 'Scooty',
    acOn: false,
    userLat: 18.5204,
    userLng: 73.8567,
    stations: [farStation],
    bookings: [],
  });

  assert.equal(report.reachableStations.length, 0);
  assert.ok(report.nearestRiskyStation !== null);
  assert.equal(report.nearestRiskyStation?.isRisky, true);
});

test('queueRisk: empty booking history uses documented baseline and marks isEstimated', () => {
  const now = new Date(2026, 6, 29, 10, 0, 0);
  const overnight = computeStationHourQueueRisk({
    stationId: 's1',
    connectorCount: 2,
    targetDate: now,
    targetHour: 2,
    bookings: [],
    now,
  });
  const eveningPeak = computeStationHourQueueRisk({
    stationId: 's1',
    connectorCount: 2,
    targetDate: now,
    targetHour: 19,
    bookings: [],
    now,
  });

  assert.equal(overnight.isEstimated, true);
  assert.equal(overnight.level, 'Low');
  assert.equal(eveningPeak.isEstimated, true);
  assert.equal(eveningPeak.level, 'High');

  const window = findLowCrowdUntilHour({
    stationId: 's1',
    connectorCount: 2,
    bookings: [],
    now,
  });
  assert.match(window.label, /Low crowd until/);
});

test('greenestSlot: prefers solar window 10:00-16:00 + low crowd and formats estimate', () => {
  const now = new Date(2026, 6, 29, 9, 0, 0);
  const res = evaluateTimeSlots({
    slotTimes: ['8:00 AM', '12:00 PM', '7:00 PM'],
    occupiedTimes: [],
    stationId: 's1',
    connectorCount: 2,
    dateStr: '29 Jul 2026',
    bookings: [],
    estimatedKwh: 20,
    now,
  });

  assert.equal(res.greenestTime, '12:00 PM');
  assert.equal(res.fastestTime, '12:00 PM');
  assert.ok(res.comparisonText?.includes('CO2'));
});

test('impact: computes CO2 and INR savings accurately for Car and 2-wheeler', () => {
  const carSavings = computeSavingsFromKwh(20, 360, 'Car');
  // petrolKm = 20 * 6.5 = 130; petrolLiters = 130/15 = 8.667; petrolCo2 = 20.02; gridCo2 = 16.4 => 3.6 kg
  assert.equal(carSavings.co2SavedKg, 3.6);
  // petrolCost = round(8.667 * 105) = 910; saved = 910 - 360 = 550
  assert.equal(carSavings.rupeesSavedInr, 550);

  const sampleBookings: Booking[] = [
    {
      id: 'b1',
      userId: 'u1',
      stationId: 's1',
      stationName: 'Tata Power',
      network: 'Tata Power',
      date: '29 Jul 2026',
      timeSlot: '11:00 AM',
      connector: 'CCS2',
      powerKw: 50,
      kwhUsed: 20,
      cost: 360,
      status: 'Completed',
    },
  ];

  const report = computeUserImpactStats(sampleBookings, 'Car');
  assert.equal(report.totalSessions, 1);
  assert.equal(report.totalKwh, 20);
  assert.equal(report.hasEstimatedKwh, false);
  assert.equal(report.insights.length, 3);
});

test('stationScoring: filters out incompatible connectors for Bike', () => {
  const ccsOnly = makeStation('ccs', 18.521, 73.857, 'CCS2', 50);
  const type2 = makeStation('t2', 18.53, 73.86, 'Type2', 7.4);

  const scored = recommendBestStations({
    stations: [ccsOnly, type2],
    vehicleType: 'Bike',
    batteryPct: 50,
    userLat: 18.5204,
    userLng: 73.8567,
    bookings: [],
  });

  assert.equal(scored.length, 1);
  assert.equal(scored[0].station.id, 't2');
});

test('queueRisk: exponential time decay weights recent week (0.45) higher than 4th week (0.10)', () => {
  const now = new Date(2026, 6, 29, 10, 0, 0); // Wednesday
  const recentWed = new Date(2026, 6, 22, 10, 0, 0); // 7 days ago -> weekIdx 1 (0.28) or 3 days ago
  const veryRecentWed = new Date(2026, 6, 29, 9, 0, 0); // today -> weekIdx 0 (0.45)
  const oldWed = new Date(2026, 6, 8, 10, 0, 0); // 21 days ago -> weekIdx 3 (0.10)

  const makeBk = (id: string, d: Date): Booking => ({
    id,
    userId: 'u1',
    stationId: 's1',
    stationName: 'S1',
    network: 'Test',
    date: formatBookingDate(d),
    timeSlot: '6:00 PM',
    connector: 'CCS2',
    powerKw: 50,
    kwhUsed: 20,
    cost: 360,
    status: 'Completed',
  });

  const recentHeavy = computeStationHourQueueRisk({
    stationId: 's1',
    connectorCount: 1,
    targetDate: now,
    targetHour: 18,
    bookings: [makeBk('1', veryRecentWed), makeBk('2', veryRecentWed), makeBk('3', recentWed)],
    now,
  });

  const oldHeavy = computeStationHourQueueRisk({
    stationId: 's1',
    connectorCount: 1,
    targetDate: now,
    targetHour: 18,
    bookings: [makeBk('4', oldWed), makeBk('5', oldWed), makeBk('6', oldWed)],
    now,
  });

  assert.ok(recentHeavy.risk > oldHeavy.risk, 'Recent week bookings should produce higher queue risk');
});

test('stationScoring: preference learning boosts speed weight for fast-charger history', () => {
  const fastBookings: Booking[] = [1, 2, 3].map((i) => ({
    id: `fb-${i}`,
    userId: 'user-fast',
    stationId: 's1',
    stationName: 'Fast',
    network: 'Test',
    date: '29 Jul 2026',
    timeSlot: '2:00 PM',
    connector: 'CCS2',
    powerKw: 60,
    kwhUsed: 25,
    cost: 450,
    status: 'Completed',
  }));

  const adapted = learnUserScoringWeights(fastBookings, SCORING_WEIGHTS.normal, false);
  assert.ok(adapted.weights.speed > SCORING_WEIGHTS.normal.speed);
  assert.equal(adapted.learnedPreferenceLabel, 'Adapted: prefers fast chargers');
});

test('vehicleDatabase: Nexon EV vs Tiago EV return distinct batteryKwh and realRangeKm', () => {
  const nexon = getVehicleSpecs('Car', 'Tata Motors', 'Nexon EV');
  const tiago = getVehicleSpecs('Car', 'Tata Motors', 'Tiago EV');
  assert.equal(nexon.batteryKwh, 40.5);
  assert.equal(nexon.realRangeKm, 325);
  assert.equal(tiago.batteryKwh, 24);
  assert.equal(tiago.realRangeKm, 210);
});

test('regression: OLS calibrates beta0Cost and beta1Cost from 3+ completed sessions', () => {
  // Exact line: cost = 30 + 16 * kwh
  const sessions: Booking[] = [
    { id: '1', userId: 'u1', stationId: 's1', stationName: 'S', network: 'N', date: '1 Jul 2026', timeSlot: '10:00 AM', connector: 'CCS2', powerKw: 50, kwhUsed: 10, cost: 190, status: 'Completed' },
    { id: '2', userId: 'u1', stationId: 's1', stationName: 'S', network: 'N', date: '2 Jul 2026', timeSlot: '10:00 AM', connector: 'CCS2', powerKw: 50, kwhUsed: 20, cost: 350, status: 'Completed' },
    { id: '3', userId: 'u1', stationId: 's1', stationName: 'S', network: 'N', date: '3 Jul 2026', timeSlot: '10:00 AM', connector: 'CCS2', powerKw: 50, kwhUsed: 30, cost: 510, status: 'Completed' },
  ];

  const model = fitCostRegressionOLS(sessions);
  assert.equal(model.isCalibrated, true);
  assert.equal(model.sampleCount, 3);
  assert.equal(model.beta1Cost, 16);
  assert.equal(model.beta0Cost, 30);
});
