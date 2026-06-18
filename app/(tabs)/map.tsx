import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Dimensions, ActivityIndicator, Alert, TextInput, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Marker, PROVIDER_GOOGLE } from '../../components/Map';
import * as Location from 'expo-location';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { stations as dummyStations, Station } from '../../data/dummyData';

const { width, height } = Dimensions.get('window');

const API_KEY = '697bbf00-b288-46a2-b2bf-c8d3d40a5206';
// Default to Pune if location fails
const DEFAULT_LAT = 18.5204;
const DEFAULT_LNG = 73.8567;

const mapDarkStyle = [
  { "elementType": "geometry", "stylers": [{ "color": "#111827" }] },
  { "elementType": "labels.icon", "stylers": [{ "visibility": "off" }] },
  { "elementType": "labels.text.fill", "stylers": [{ "color": "#94A3B8" }] },
  { "elementType": "labels.text.stroke", "stylers": [{ "color": "#0A0E1A" }] },
  { "featureType": "administrative.land_parcel", "elementType": "labels.text.fill", "stylers": [{ "color": "#bdbdbd" }] },
  { "featureType": "poi", "elementType": "geometry", "stylers": [{ "color": "#1A2035" }] },
  { "featureType": "poi", "elementType": "labels.text.fill", "stylers": [{ "color": "#94A3B8" }] },
  { "featureType": "poi.park", "elementType": "geometry", "stylers": [{ "color": "#181818" }] },
  { "featureType": "poi.park", "elementType": "labels.text.fill", "stylers": [{ "color": "#616161" }] },
  { "featureType": "road", "elementType": "geometry", "stylers": [{ "color": "#2D3748" }] },
  { "featureType": "road.arterial", "elementType": "labels.text.fill", "stylers": [{ "color": "#757575" }] },
  { "featureType": "road.highway", "elementType": "geometry", "stylers": [{ "color": "#2D3748" }] },
  { "featureType": "road.highway", "elementType": "labels.text.fill", "stylers": [{ "color": "#616161" }] },
  { "featureType": "road.local", "elementType": "labels.text.fill", "stylers": [{ "color": "#9e9e9e" }] },
  { "featureType": "transit.line", "elementType": "geometry", "stylers": [{ "color": "#3B82F6" }] },
  { "featureType": "transit.station", "elementType": "geometry", "stylers": [{ "color": "#eeeeee" }] },
  { "featureType": "water", "elementType": "geometry", "stylers": [{ "color": "#0A0E1A" }] },
  { "featureType": "water", "elementType": "labels.text.fill", "stylers": [{ "color": "#9e9e9e" }] }
];

export default function MapScreen() {
  const router = useRouter();
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [stationList, setStationList] = useState<Station[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [apiError, setApiError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  const [locationName, setLocationName] = useState<string>('Your Location');

  const fetchStationsForLocation = async (lat: number, lng: number) => {
    try {
      setIsLoading(true);
      const params = {
        output: "json",
        key: API_KEY,
        latitude: lat.toString(),
        longitude: lng.toString(),
        distance: "20"
      };

      const queryString = Object.entries(params)
        .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
        .join("&");

      const url = `https://api.openchargemap.io/v3/poi/?${queryString}`;
      
      const response = await fetch(url);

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
            address: addressInfo.AddressLine1 || addressInfo.AddressLine2 || `${addressInfo.Town || 'Unknown City'}, ${addressInfo.StateOrProvince || ''}`,
            lat: addressInfo.Latitude || lat,
            lng: addressInfo.Longitude || lng,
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
            distance: addressInfo.Distance ? `${addressInfo.Distance.toFixed(1)} km` : 'Unknown',
            status: connectors.some((c: any) => c.available > 0) ? 'Available' : 'Busy',
          };
        });

        setStationList(mappedStations);
      } else {
        setStationList([]);
      }
    } catch (err: any) {
      console.error('Error fetching from Open Charge Map API:', err);
      setApiError(err.message || 'Failed to load live API data');
      setStationList(dummyStations); // Fallback to dummy data on error
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    async function setupInitialMap() {
      let currentLat = DEFAULT_LAT;
      let currentLng = DEFAULT_LNG;
      
      try {
        // Request location permissions
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          let location = await Location.getCurrentPositionAsync({});
          currentLat = location.coords.latitude;
          currentLng = location.coords.longitude;
          setUserLocation({ lat: currentLat, lng: currentLng });
          setLocationName('Your Location');
        } else {
          setApiError("Location permission denied. Showing default area.");
          setUserLocation({ lat: currentLat, lng: currentLng });
          setLocationName('Pune, Maharashtra');
        }
      } catch (e) {
        setUserLocation({ lat: currentLat, lng: currentLng });
        setLocationName('Pune, Maharashtra');
      }

      fetchStationsForLocation(currentLat, currentLng);
    }

    setupInitialMap();
  }, []);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    try {
      setIsSearching(true);
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}`;
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'ChargeGoApp/1.0.0 (contact@chargego.com)',
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data && data.length > 0) {
        const lat = parseFloat(data[0].lat);
        const lon = parseFloat(data[0].lon);
        const name = data[0].display_name.split(',')[0]; // Get the most relevant part
        
        setUserLocation({ lat, lng: lon });
        setLocationName(name);
        setSelectedStation(null);
        
        // Fetch EV stations for this new location
        fetchStationsForLocation(lat, lon);
      } else {
        Alert.alert('Location not found', 'Could not find the location you searched for.');
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to search for location.');
    } finally {
      setIsSearching(false);
    }
  };

  const initialRegion = {
    latitude: userLocation?.lat || DEFAULT_LAT,
    longitude: userLocation?.lng || DEFAULT_LNG,
    latitudeDelta: 0.1,
    longitudeDelta: 0.1,
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Search overlay */}
      <View style={styles.searchOverlay}>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search charging stations or cities..."
            placeholderTextColor={colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          {isSearching && <ActivityIndicator size="small" color={colors.accentGreen} style={{ marginLeft: 10 }} />}
        </View>
      </View>

      {/* API Key Status overlay at top right below search */}
      <View style={styles.apiKeyBadge}>
        <View style={styles.apiDot} />
        <Text style={styles.apiKeyText} numberOfLines={1}>
          API: Open Charge Map
        </Text>
      </View>

      {/* Real Map Area */}
      <View style={styles.mapArea}>
        <MapView
          provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
          style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
          showsUserLocation={true}
          showsMyLocationButton={true}
          initialRegion={initialRegion}
          userLocation={userLocation}
          region={userLocation ? {
            latitude: userLocation.lat,
            longitude: userLocation.lng,
            latitudeDelta: 0.1,
            longitudeDelta: 0.1,
          } : undefined}
          markers={stationList.map(s => ({
            id: s.id,
            lat: s.lat,
            lng: s.lng,
            color: s.status === 'Available' ? '#00FF88' : '#FF6B00',
            status: s.status,
            name: s.name,
          }))}
          onMarkerPress={(id: string) => {
            const station = stationList.find(s => s.id === id);
            if (station) setSelectedStation(station);
          }}
          onPress={() => setSelectedStation(null)}
        />

        {isLoading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.accentGreen} />
            <Text style={styles.loadingText}>Locating & Fetching stations...</Text>
          </View>
        )}

        {/* Map label */}
        <View style={styles.mapLabel}>
          <Text style={styles.mapLabelText}>
            📍 {locationName} {apiError ? '(Fallback Data)' : ''}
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
                <Text style={styles.sheetName} numberOfLines={1}>{selectedStation.name.split('—')[0]}</Text>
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
  searchInput: {
    flex: 1,
    fontFamily: fonts.dmSans.regular,
    fontSize: 14,
    color: colors.textPrimary,
    outlineWidth: 0, // For web to remove focus ring
  } as any,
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
  map: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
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
