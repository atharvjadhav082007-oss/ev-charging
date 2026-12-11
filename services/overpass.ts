/**
 * Free OpenStreetMap (Photon + Nominatim) service for EV charging stations and nearby POIs.
 * Requires no API key and no billing account.
 */
import { Platform } from 'react-native';
import type { Connector } from '../data/dummyData';

export interface OverpassStation {
  id: string;
  name: string;
  network: string;
  address: string;
  lat: number;
  lng: number;
  distance: string;
  distanceKm: number;
  isOpen: boolean | null;
  is24x7: boolean;
  connectors: Connector[];
}

export interface OverpassPOI {
  id: string;
  name: string;
  types: string[];
  distance: string;
  distanceKm: number;
  lat: number;
  lng: number;
}

/**
 * Computes great-circle distance between two coordinates in kilometers.
 */
export function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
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

/**
 * Formats a distance in kilometers as meters (<1 km) or km.
 */
export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 8000): Promise<{ ok: boolean; data: any | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (Platform.OS !== 'web') {
      headers['User-Agent'] = 'ChargeGoApp/1.0.0 (contact@chargego.app)';
    }
    const response = await fetch(url, { headers, signal: controller.signal });
    if (!response.ok) return { ok: false, data: null };
    return { ok: true, data: await response.json() };
  } catch {
    return { ok: false, data: null };
  } finally {
    clearTimeout(timer);
  }
}

function buildPhotonAddress(props: Record<string, any>): string {
  const parts = [props.street, props.district || props.locality, props.city || props.county, props.state].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : 'OpenStreetMap Location';
}

function defaultConnectors(): Connector[] {
  return [{ type: 'CCS2', powerKw: 50, count: 1, available: 1, status: 'Available' }];
}

/**
 * Fetches nearby EV charging stations from OpenStreetMap (Photon + Nominatim).
 */
export async function fetchOverpassStations(
  lat: number,
  lng: number,
  radiusMeters = 25000,
  maxResults = 25
): Promise<OverpassStation[]> {
  const deg = Math.max(0.12, radiusMeters / 111000);
  const bbox = `${lng - deg},${lat - deg},${lng + deg},${lat + deg}`;
  const viewbox = `${lng - deg},${lat + deg},${lng + deg},${lat - deg}`;

  const photonUrls = [
    `https://photon.komoot.io/api/?q=charging&osm_tag=amenity:charging_station&bbox=${bbox}&limit=20`,
    `https://photon.komoot.io/api/?q=ev&osm_tag=amenity:charging_station&bbox=${bbox}&limit=20`,
    `https://photon.komoot.io/api/?q=station&osm_tag=amenity:charging_station&bbox=${bbox}&limit=20`,
  ];
  const nominatimUrls = [
    `https://nominatim.openstreetmap.org/search?format=json&q=charging+station&viewbox=${viewbox}&bounded=1&limit=20`,
    `https://nominatim.openstreetmap.org/search?format=json&q=EV+charging&viewbox=${viewbox}&bounded=1&limit=20`,
  ];

  const [photonResults, nominatimResults] = await Promise.all([
    Promise.all(photonUrls.map((u) => fetchJsonWithTimeout(u))),
    Promise.all(nominatimUrls.map((u) => fetchJsonWithTimeout(u))),
  ]);

  const stations: OverpassStation[] = [];
  const addUniqueStation = (candidate: OverpassStation) => {
    const existing = stations.find(
      (s) => haversineDistance(s.lat, s.lng, candidate.lat, candidate.lng) < 0.1
    );
    if (!existing) {
      stations.push(candidate);
    } else if (existing.name === 'EV Charging Station' && candidate.name !== 'EV Charging Station') {
      existing.name = candidate.name;
      existing.address = candidate.address;
    }
  };

  for (const photonRes of photonResults) {
    const photonData = photonRes.data;
    if (!Array.isArray(photonData?.features)) continue;
    for (const feature of photonData.features) {
      const coords = feature?.geometry?.coordinates;
      if (!Array.isArray(coords) || coords.length < 2) continue;
      const [pLng, pLat] = coords;
      const props = feature.properties || {};
      const distKm = haversineDistance(lat, lng, pLat, pLng);

      addUniqueStation({
        id: `osm-p-${props.osm_id || `${pLat}-${pLng}`}`,
        name: props.name || 'EV Charging Station',
        network: 'OpenStreetMap',
        address: buildPhotonAddress(props),
        lat: pLat,
        lng: pLng,
        distance: formatDistance(distKm),
        distanceKm: distKm,
        isOpen: null,
        is24x7: false,
        connectors: defaultConnectors(),
      });
    }
  }

  for (const nominatimRes of nominatimResults) {
    const nominatimData = nominatimRes.data;
    if (!Array.isArray(nominatimData)) continue;
    for (const item of nominatimData) {
      const pLat = parseFloat(item.lat);
      const pLng = parseFloat(item.lon);
      if (!Number.isFinite(pLat) || !Number.isFinite(pLng)) continue;

      const distKm = haversineDistance(lat, lng, pLat, pLng);
      const parts = String(item.display_name || '').split(',').map((s: string) => s.trim());
      const name = parts[0] || 'EV Charging Station';
      const address = parts.slice(1, 4).join(', ') || item.display_name || 'OpenStreetMap Location';

      addUniqueStation({
        id: `osm-n-${item.osm_id || `${pLat}-${pLng}`}`,
        name,
        network: 'OpenStreetMap',
        address,
        lat: pLat,
        lng: pLng,
        distance: formatDistance(distKm),
        distanceKm: distKm,
        isOpen: null,
        is24x7: false,
        connectors: defaultConnectors(),
      });
    }
  }

  const anySucceeded = [...photonResults, ...nominatimResults].some((r) => r.ok);
  if (!anySucceeded && stations.length === 0) {
    throw new Error('Unable to reach OpenStreetMap servers');
  }

  return stations.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, maxResults);
}

/**
 * Fetches nearby restaurants, cafes, parks, and malls from OpenStreetMap (Photon).
 */
export async function fetchOverpassNearbyPOIs(
  lat: number,
  lng: number,
  radiusMeters = 1500,
  maxResults = 15
): Promise<OverpassPOI[]> {
  const deg = Math.max(0.015, radiusMeters / 111000);
  const bbox = `${lng - deg},${lat - deg},${lng + deg},${lat + deg}`;

  const queries = [
    { url: `https://photon.komoot.io/api/?q=cafe&osm_tag=amenity:cafe&bbox=${bbox}&limit=6`, type: 'cafe' },
    { url: `https://photon.komoot.io/api/?q=restaurant&osm_tag=amenity:restaurant&bbox=${bbox}&limit=6`, type: 'restaurant' },
    { url: `https://photon.komoot.io/api/?q=park&osm_tag=leisure:park&bbox=${bbox}&limit=5`, type: 'park' },
    { url: `https://photon.komoot.io/api/?q=mall&osm_tag=shop:mall&bbox=${bbox}&limit=4`, type: 'shopping_mall' },
  ];

  const responses = await Promise.all(queries.map((q) => fetchJsonWithTimeout(q.url)));
  const pois: OverpassPOI[] = [];

  responses.forEach((res, idx) => {
    const data = res.data;
    const type = queries[idx].type;
    if (!Array.isArray(data?.features)) return;

    for (const feature of data.features) {
      const coords = feature?.geometry?.coordinates;
      const props = feature?.properties || {};
      if (!Array.isArray(coords) || coords.length < 2 || !props.name) continue;
      const [pLng, pLat] = coords;
      const distKm = haversineDistance(lat, lng, pLat, pLng);

      const id = `poi-${props.osm_id || `${pLat}-${pLng}`}`;
      if (pois.some((p) => p.id === id)) continue;

      pois.push({
        id,
        name: props.name,
        types: [type],
        distance: formatDistance(distKm),
        distanceKm: distKm,
        lat: pLat,
        lng: pLng,
      });
    }
  });

  return pois.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, maxResults);
}
