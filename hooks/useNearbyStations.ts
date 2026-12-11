/**
 * GPS location + OpenStreetMap stations hook with AsyncStorage offline cache.
 */
import { useState, useEffect, useCallback } from 'react';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { stations as localStations, type Station } from '../data/dummyData';
import { fetchOverpassStations, haversineDistance, formatDistance } from '../services/overpass';
import { STORAGE_KEYS } from '../lib/config';
import { colors } from '../constants/colors';

const DEFAULT_COORDS = { lat: 18.5204, lng: 73.8567 };

export interface StationWithSource extends Station {
  isExternal?: boolean;
  localStationId?: string;
}

export function useNearbyStations() {
  const [stations, setStations] = useState<StationWithSource[]>([]);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [locationDenied, setLocationDenied] = useState<boolean>(false);
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadStations = useCallback(async () => {
    setLoading(true);
    setLocationDenied(false);
    setError(null);

    let lat = DEFAULT_COORDS.lat;
    let lng = DEFAULT_COORDS.lng;

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationDenied(true);
      } else {
        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        lat = loc.coords.latitude;
        lng = loc.coords.longitude;
      }
    } catch {
      // Fall back to default coordinates if GPS fails
    }

    setUserCoords({ lat, lng });

    try {
      const osmStations = await fetchOverpassStations(lat, lng, 25000, 15);
      const localMapped: StationWithSource[] = localStations
        .filter((s) => haversineDistance(lat, lng, s.lat, s.lng) <= 25)
        .map((s) => {
          const km = haversineDistance(lat, lng, s.lat, s.lng);
          return {
            ...s,
            distance: formatDistance(km),
            localStationId: s.id,
            isExternal: false,
          };
        });

      const osmMapped: StationWithSource[] = osmStations.map((s) => {
        const matchedLocal = localStations.find(
          (ls) => haversineDistance(ls.lat, ls.lng, s.lat, s.lng) < 0.5
        );
        return {
          id: s.id,
          name: s.name,
          network: s.network,
          networkColor: matchedLocal?.networkColor || colors.blue,
          address: s.address,
          lat: s.lat,
          lng: s.lng,
          connectors: matchedLocal?.connectors || s.connectors,
          pricePerKwh: matchedLocal?.pricePerKwh || 18,
          rating: matchedLocal?.rating || 4.2,
          ratingBreakdown: matchedLocal?.ratingBreakdown || { speed: 4.2, cleanliness: 4.0, amenities: 4.0 },
          hours: s.is24x7 ? '24×7' : 'Check hours',
          is24x7: s.is24x7,
          amenities: matchedLocal?.amenities || ['Parking'],
          amenityEmojis: matchedLocal?.amenityEmojis || [],
          nearbyPlaces: matchedLocal?.nearbyPlaces || [],
          reviews: matchedLocal?.reviews || [],
          distance: s.distance,
          status: 'Available',
          localStationId: matchedLocal?.id,
          isExternal: !matchedLocal,
        };
      });

      // Merge local curated stations + live OSM stations without duplicates within 500m
      const merged: StationWithSource[] = [...localMapped];
      for (const osm of osmMapped) {
        if (!osm.localStationId) {
          merged.push(osm);
        }
      }

      merged.sort(
        (a, b) => haversineDistance(lat, lng, a.lat, a.lng) - haversineDistance(lat, lng, b.lat, b.lng)
      );

      setStations(merged);
      setIsOffline(false);
      AsyncStorage.setItem(STORAGE_KEYS.cachedStations, JSON.stringify(merged)).catch(() => {});
    } catch (err: any) {
      setIsOffline(true);
      setError(err?.message || 'Network unavailable');
      try {
        const cached = await AsyncStorage.getItem(STORAGE_KEYS.cachedStations);
        if (cached) {
          setStations(JSON.parse(cached));
        } else {
          setStations(
            localStations
              .filter((s) => haversineDistance(lat, lng, s.lat, s.lng) <= 25)
              .map((s) => ({
                ...s,
                distance: formatDistance(haversineDistance(lat, lng, s.lat, s.lng)),
                localStationId: s.id,
                isExternal: false,
              }))
          );
        }
      } catch {
        setStations([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStations();
  }, [loadStations]);

  return {
    stations,
    userCoords,
    loading,
    locationDenied,
    isOffline,
    error,
    reload: loadStations,
  };
}
