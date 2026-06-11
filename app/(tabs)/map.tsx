import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Dimensions, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { stations as dummyStations, Station } from '../../data/dummyData';

const { width, height } = Dimensions.get('window');

const API_KEY = 'a955b57b-2cd5-4438-9ad4-25e3a9239436';
const PUNE_LAT = 18.5204;
const PUNE_LNG = 73.8567;

export default function MapScreen() {
  const router = useRouter();
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [stationList, setStationList] = useState<Station[]>(dummyStations);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchStations() {
      try {
        setIsLoading(true);
        const url = `https://api.openchargemap.io/v3/poi?maxresults=10&latitude=${PUNE_LAT}&longitude=${PUNE_LNG}&distance=15&distanceunit=Miles`;
        
        const response = await fetch(url, {
          method: 'GET',
          headers: {
            'X-API-Key': API_KEY,
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        
        if (data && Array.isArray(data) && data.length > 0) {
          const mappedStations: Station[] = data.map((poi: any, index: number) => {
            const addressInfo = poi.AddressInfo || {};
            const connections = poi.Connections || [];
            
            const connectors = connections.map((c: any) => {
              let type: 'CCS2' | 'Type2' | 'CHAdeMO' = 'CCS2';
              const title = (c.ConnectionType?.Title || '').toLowerCase();
              if (title.includes('type 2') || title.includes('type2')) {
                type = 'Type2';
              } else if (title.includes('chademo')) {
                type = 'CHAdeMO';
              }
              return {
                type,
                powerKw: c.PowerKW || 50,
                count: c.Quantity || 1,
                available: c.StatusType?.IsOperational !== false ? (c.Quantity || 1) : 0,
                status: c.StatusType?.IsOperational !== false ? 'Available' : 'Faulted',
              };
            });

            return {
              id: String(poi.ID || `api-${index}`),
              name: addressInfo.Title || `EV Station #${poi.ID}`,
              network: poi.OperatorInfo?.Title || 'Independent Network',
              networkColor: index % 2 === 0 ? colors.accentGreen : colors.blue,
              address: addressInfo.AddressLine1 || addressInfo.AddressLine2 || 'Pune, MH',
              lat: addressInfo.Latitude || PUNE_LAT,
              lng: addressInfo.Longitude || PUNE_LNG,
              connectors: connectors.length > 0 ? connectors : [{ type: 'CCS2', powerKw: 50, count: 1, available: 1, status: 'Available' }],
              pricePerKwh: 16 + (index % 4),
              rating: Number((4.0 + (poi.ID % 10) / 10).toFixed(1)),
              ratingBreakdown: { speed: 4.2, cleanliness: 4.5, amenities: 4.1 },
              hours: '24×7',
              is24x7: true,
              amenities: ['Parking', 'Restroom'],
              amenityEmojis: ['🅿️', '🚻'],
              nearbyPlaces: [],
              reviews: [],
              distance: addressInfo.Distance ? `${addressInfo.Distance.toFixed(1)} mi` : '2.1 mi',
              status: connectors.some((c: any) => c.available > 0) ? 'Available' : 'Busy',
            };
          });

          setStationList(mappedStations);
        }
      } catch (err: any) {
        console.error('Error fetching from Open Charge Map API:', err);
        setApiError(err.message || 'Failed to load live API data');
      } finally {
        setIsLoading(false);
      }
    }

    fetchStations();
  }, []);

  // Map latitude/longitude boundaries to fit Pune simulation
  const getSimulatedPosition = (lat: number, lng: number, index: number) => {
    const minLat = PUNE_LAT - 0.15;
    const maxLat = PUNE_LAT + 0.15;
    const minLng = PUNE_LNG - 0.15;
    const maxLng = PUNE_LNG + 0.15;

    let latPct = (lat - minLat) / (maxLat - minLat);
    let lngPct = (lng - minLng) / (maxLng - minLng);

    // Keep within bounds
    latPct = Math.max(0, Math.min(1, latPct));
    lngPct = Math.max(0, Math.min(1, lngPct));

    // Scatter inside 15% to 75% region of screen
    const top = `${15 + (1 - latPct) * 60}%`;
    const left = `${15 + lngPct * 65}%`;

    return { top, left };
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Search overlay */}
      <View style={styles.searchOverlay}>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <Text style={styles.searchPlaceholder}>Search charging stations...</Text>
        </View>
      </View>

      {/* API Key Status overlay at top right below search */}
      <View style={styles.apiKeyBadge}>
        <View style={styles.apiDot} />
        <Text style={styles.apiKeyText} numberOfLines={1}>
          API Key: {API_KEY.slice(0, 8)}... (Open Charge Map)
        </Text>
      </View>

      {/* Mock Map Area */}
      <View style={styles.mapArea}>
        <View style={styles.mapGrid}>
          {/* Simulated dark map with grid lines */}
          {Array.from({ length: 8 }).map((_, i) => (
            <View key={`h-${i}`} style={[styles.gridLine, { top: i * (height / 8) }]} />
          ))}
          {Array.from({ length: 6 }).map((_, i) => (
            <View key={`v-${i}`} style={[styles.gridLineV, { left: i * (width / 6) }]} />
          ))}
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.accentGreen} />
            <Text style={styles.loadingText}>Fetching stations from Open Charge Map...</Text>
          </View>
        ) : (
          /* Station Markers */
          stationList.map((station, index) => {
            const pos = getSimulatedPosition(station.lat, station.lng, index);
            const isSelected = selectedStation?.id === station.id;
            const markerColor = station.status === 'Available' ? colors.accentGreen : colors.accentOrange;

            return (
              <Pressable
                key={station.id}
                onPress={() => setSelectedStation(station)}
                style={[styles.marker, { top: pos.top as any, left: pos.left as any }]}
              >
                <View style={[
                  styles.markerDot,
                  { backgroundColor: markerColor },
                  isSelected && styles.markerDotSelected,
                ]}>
                  <Text style={styles.markerIcon}>⚡</Text>
                </View>
                {isSelected && (
                  <View style={styles.markerLabel}>
                    <Text style={styles.markerLabelText} numberOfLines={1}>
                      {station.name.split('—')[0]}
                    </Text>
                  </View>
                )}
              </Pressable>
            );
          })
        )}

        {/* Map label */}
        <View style={styles.mapLabel}>
          <Text style={styles.mapLabelText}>
            📍 Pune, Maharashtra {apiError ? '(Dummy Data Loaded)' : ''}
          </Text>
        </View>
      </View>

      {/* Bottom Sheet */}
      {selectedStation && (
        <View style={styles.bottomSheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetContent}>
            <View style={styles.sheetHeader}>
              <View style={styles.sheetHeaderLeft}>
                <Text style={styles.sheetName} numberOfLines={1}>{selectedStation.name}</Text>
                <Text style={styles.sheetAddress} numberOfLines={1}>{selectedStation.address}</Text>
              </View>
              <View style={styles.ratingBadge}>
                <Text style={styles.ratingStar}>★</Text>
                <Text style={styles.ratingValue}>{selectedStation.rating}</Text>
              </View>
            </View>

            <View style={styles.sheetMeta}>
              <View style={styles.metaItem}>
                <Text style={styles.metaIcon}>📍</Text>
                <Text style={styles.metaText}>{selectedStation.distance}</Text>
              </View>
              <View style={styles.metaItem}>
                <Text style={styles.metaIcon}>⚡</Text>
                <Text style={styles.metaText}>
                  {selectedStation.connectors.reduce((s, c) => s + c.available, 0)} available
                </Text>
              </View>
              <View style={[
                styles.statusPill,
                { backgroundColor: selectedStation.status === 'Available' ? colors.accentGreen + '20' : colors.accentOrange + '20' },
              ]}>
                <Text style={[
                  styles.statusText,
                  { color: selectedStation.status === 'Available' ? colors.accentGreen : colors.accentOrange },
                ]}>
                  {selectedStation.status}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={() => router.push(`/station/${selectedStation.id}`)}
              style={({ pressed }) => [styles.viewBtn, pressed && { opacity: 0.8, transform: [{ scale: 0.96 }] }]}
            >
              <Text style={styles.viewBtnText}>View Details →</Text>
            </Pressable>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  searchOverlay: {
    position: 'absolute',
    top: 60,
    left: 20,
    right: 20,
    zIndex: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardSurface + 'E0',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 10,
  },
  searchPlaceholder: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 14,
    color: colors.textSecondary,
  },
  apiKeyBadge: {
    position: 'absolute',
    top: 135,
    right: 20,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#000000E0',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  apiDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accentGreen,
    marginRight: 6,
  },
  apiKeyText: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 10,
    color: colors.textSecondary,
  },
  mapArea: {
    flex: 1,
    backgroundColor: '#000000',
    position: 'relative',
  },
  mapGrid: {
    ...StyleSheet.absoluteFill,
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: colors.border + '20',
  },
  gridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: colors.border + '20',
  },
  loadingContainer: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000000B0',
    zIndex: 5,
  },
  loadingText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 10,
  },
  marker: {
    position: 'absolute',
    alignItems: 'center',
  },
  markerDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#00FF88',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 5,
  },
  markerDotSelected: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 3,
    borderColor: colors.textPrimary,
  },
  markerIcon: {
    fontSize: 16,
  },
  markerLabel: {
    backgroundColor: colors.cardSurface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 4,
    maxWidth: 120,
  },
  markerLabelText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 10,
    color: colors.textPrimary,
  },
  mapLabel: {
    position: 'absolute',
    bottom: 12,
    left: 16,
    backgroundColor: colors.cardSurface + 'CC',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  mapLabelText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  bottomSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.cardSurface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 34,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetContent: {},
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  sheetHeaderLeft: {
    flex: 1,
    marginRight: 12,
  },
  sheetName: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 16,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  sheetAddress: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardAlt,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 4,
  },
  ratingStar: {
    fontSize: 14,
    color: '#FFD700',
  },
  ratingValue: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  sheetMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaIcon: {
    fontSize: 14,
  },
  metaText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 13,
    color: colors.textSecondary,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 12,
  },
  viewBtn: {
    backgroundColor: colors.accentGreen,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  viewBtnText: {
    fontFamily: fonts.sora.bold,
    fontSize: 15,
    color: colors.bgPrimary,
  },
});
