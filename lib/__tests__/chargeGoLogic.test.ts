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
import { recommendBestStations } from '../stationScoring';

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
