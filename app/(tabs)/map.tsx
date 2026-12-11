import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Dimensions, ActivityIndicator, Alert, TextInput, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Marker, PROVIDER_GOOGLE } from '../../components/Map';
import * as Location from 'expo-location';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { stations as dummyStations, Station } from '../../data/dummyData';
import { fetchOverpassStations, haversineDistance } from '../../services/overpass';
import { Search, MapPin, Star, Zap } from 'lucide-react-native';

const { width, height } = Dimensions.get('window');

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
      const osmStations = await fetchOverpassStations(lat, lng, 25000, 25);

      if (osmStations.length > 0) {
        const mappedStations = osmStations.map((station) => ({
          id: station.id,
          name: station.name,
          network: station.network,
          networkColor: colors.blue,
          address: station.address,
          lat: station.lat,
          lng: station.lng,
          connectors: station.connectors,
          pricePerKwh: 18,
          rating: 4.2,
          ratingBreakdown: { speed: 4.2, cleanliness: 4.0, amenities: 4.0 },
          hours: station.is24x7 ? '24×7' : 'Check hours',
          is24x7: station.is24x7,
          amenities: ['Parking'],
          amenityEmojis: [],
          nearbyPlaces: [],
          reviews: [],
          distance: station.distance,
          status: 'Available',
          isExternal: true,
        } as any));

        setStationList(mappedStations);
        setApiError(null);
      } else {
        const nearbyLocal = dummyStations.filter(
          (s) => haversineDistance(lat, lng, s.lat, s.lng) <= 25
        );
        setApiError('No stations found in this area');
        setStationList(nearbyLocal);
      }
    } catch (err: any) {
      console.error('Error fetching from Overpass API:', err);
      setApiError(err.message || 'Failed to load live OSM data');
      setStationList([]);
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
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (Platform.OS !== 'web') {
        headers['User-Agent'] = 'ChargeGoApp/1.0.0 (contact@chargego.com)';
      }
      const response = await fetch(url, { headers });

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
          <Search size={16} color={colors.textSecondary} style={{ marginRight: 10 }} />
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
        <View style={[styles.apiDot, { backgroundColor: apiError ? colors.accentOrange : colors.accentGreen }]} />
        <Text style={styles.apiKeyText} numberOfLines={1}>
          Map: OpenStreetMap {apiError ? '(Fallback)' : '(Live)'}
        </Text>
      </View>

      {/* Real Map Area */}
      <View style={styles.mapArea}>
        <MapView
          provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
          style={styles.map}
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

        {!isLoading && stationList.length === 0 && (
          <View style={styles.emptyMapBanner}>
            <Text style={styles.emptyMapText}>No EV stations found in this area</Text>
          </View>
        )}

        {/* Map label */}
        <View style={styles.mapLabel}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <MapPin size={12} color={colors.textSecondary} style={{ marginRight: 4 }} />
            <Text style={styles.mapLabelText}>
              {locationName} {apiError ? '(Fallback Data)' : ''}
            </Text>
          </View>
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
                <Star size={14} color="#FFD700" fill="#FFD700" />
                <Text style={styles.ratingValue}>{selectedStation.rating}</Text>
              </View>
            </View>

            <View style={styles.sheetMeta}>
              <View style={styles.metaItem}>
                <MapPin size={14} color={colors.textPrimary} />
                <Text style={styles.metaText}>{selectedStation.distance}</Text>
              </View>
              <View style={styles.metaItem}>
                <Zap size={14} color={colors.textPrimary} />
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
              onPress={() => {
                if ((selectedStation as any).isExternal) {
                  router.push({
                    pathname: '/station/external',
                    params: {
                      name: selectedStation.name,
                      address: selectedStation.address,
                      lat: selectedStation.lat,
                      lng: selectedStation.lng,
                      distance: selectedStation.distance,
                      rating: String(selectedStation.rating),
                      isOpen: selectedStation.status === 'Available' ? 'true' : 'false',
                    },
                  });
                } else {
                  router.push(`/station/${selectedStation.id}`);
                }
              }}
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
    backgroundColor: colors.bgPrimary,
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
    // Replaced with vector icon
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
    backgroundColor: colors.bgPrimary,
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
    backgroundColor: colors.bgPrimary + 'B0',
    zIndex: 5,
  },
  loadingText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 10,
  },
  emptyMapBanner: {
    position: 'absolute',
    bottom: 52,
    alignSelf: 'center',
    backgroundColor: colors.cardSurface + 'EE',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyMapText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 12,
    color: colors.textSecondary,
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
