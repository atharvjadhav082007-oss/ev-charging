import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, FlatList, ActivityIndicator, Linking, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { stations as dummyStations, userProfile as fallbackUserProfile } from '../../data/dummyData';
import { useBookingStore } from '../../store/useBookingStore';
import { useAuthStore } from '../../store/useAuthStore';
import { Svg, Path, Circle } from 'react-native-svg';
import { Hand, Zap, MapPin, Star, Car, Battery, IndianRupee, Map as MapIcon, FileText, BarChart3, MapPinOff, PlugZap, CornerUpRight, Edit2, Plus } from 'lucide-react-native';
import { Modal, TextInput, Dimensions } from 'react-native';
import { Vehicle } from '../../data/dummyData';

const { width: screenWidth } = Dimensions.get('window');

// ─── Types ────────────────────────────────────────────────
interface NearbyStation {
  id: string;
  name: string;
  address: string;
  distance: string;
  distanceKm: number;
  rating: number | null;
  isOpen: boolean | null;
  lat: number;
  lng: number;
  source: 'places' | 'local'; // 'places' = from Google, 'local' = from dummyData
  localStationId?: string;    // if matched to a /stations doc
}

// ─── Haversine formula ────────────────────────────────────
function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

// ─── Fetch real nearby stations from Google Places API ────
async function fetchNearbyChargingStations(lat: number, lng: number): Promise<NearbyStation[]> {
  const apiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    console.warn('[Places] No API key — skipping Places API');
    return [];
  }

  try {
    const response = await fetch(
      'https://places.googleapis.com/v1/places:searchNearby',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.location,places.rating,places.currentOpeningHours',
        },
        body: JSON.stringify({
          includedTypes: ['electric_vehicle_charging_station'],
          maxResultCount: 10,
          locationRestriction: {
            circle: {
              center: { latitude: lat, longitude: lng },
              radius: 10000.0, // 10km
            },
          },
          rankPreference: 'DISTANCE',
        }),
      }
    );

    if (!response.ok) {
      console.warn('[Places] API error:', response.status);
      return [];
    }

    const data = await response.json();
    if (!data.places || data.places.length === 0) return [];

    return data.places.map((place: any, index: number) => {
      const placeLat = place.location?.latitude || 0;
      const placeLng = place.location?.longitude || 0;
      const distKm = haversineDistance(lat, lng, placeLat, placeLng);

      // Check if this place matches a local station by proximity (within 500m)
      const matchedLocal = dummyStations.find(s => {
        return haversineDistance(s.lat, s.lng, placeLat, placeLng) < 0.5;
      });

      return {
        id: `places-${index}`,
        name: place.displayName?.text || 'EV Charging Station',
        address: place.formattedAddress || 'Unknown address',
        distance: formatDistance(distKm),
        distanceKm: distKm,
        rating: place.rating || null,
        isOpen: place.currentOpeningHours?.openNow ?? null,
        lat: placeLat,
        lng: placeLng,
        source: 'places' as const,
        localStationId: matchedLocal?.id,
      };
    }).sort((a: NearbyStation, b: NearbyStation) => a.distanceKm - b.distanceKm);
  } catch (error) {
    console.warn('[Places] Fetch error:', error);
    return [];
  }
}

// ─── Fallback: sort local dummy stations by real distance ──
function getLocalStationsByDistance(lat: number, lng: number): NearbyStation[] {
  return dummyStations
    .map(station => {
      const distKm = haversineDistance(lat, lng, station.lat, station.lng);
      return {
        id: station.id,
        name: station.name,
        address: station.address,
        distance: formatDistance(distKm),
        distanceKm: distKm,
        rating: station.rating,
        isOpen: station.is24x7 ? true : null,
        lat: station.lat,
        lng: station.lng,
        source: 'local' as const,
        localStationId: station.id,
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 5);
}

// ─── Station Card Component ──────────────────────────────
function NearbyStationCard({ station, onPress }: { station: NearbyStation; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.stationCard, pressed && { opacity: 0.7, transform: [{ scale: 0.98 }] }]}
    >
      <View style={styles.stationCardLeft}>
        <View style={styles.stationIconCircle}>
          {station.source === 'local' ? (
            <MapPin size={20} color={colors.textPrimary} />
          ) : (
            <Zap size={20} color={colors.textPrimary} />
          )}
        </View>
        <View style={styles.stationCardInfo}>
          <View style={styles.stationNameRow}>
            <Text style={styles.stationCardName} numberOfLines={1}>{station.name}</Text>
            {station.isOpen !== null && (
              <View style={[styles.openPill, { backgroundColor: station.isOpen ? colors.accentGreen : colors.accentOrange }]}>
                <Text style={styles.openText}>
                  {station.isOpen ? 'Open' : 'Closed'}
                </Text>
              </View>
            )}
            {station.rating && (
              <View style={styles.ratingPill}>
                <Star size={10} color="#FFFFFF" fill="#FFFFFF" style={{ marginRight: 4 }} />
                <Text style={styles.ratingText}>{station.rating.toFixed(1)}</Text>
              </View>
            )}
          </View>
          <Text style={styles.stationCardAddress} numberOfLines={2}>{station.address}</Text>
        </View>
      </View>
      <View style={styles.stationCardRight}>
        <View style={styles.directionIconBox}>
          <View style={{ transform: [{ rotate: '-45deg' }] }}>
            <CornerUpRight size={16} color={colors.textSecondary} />
          </View>
        </View>
        <Text style={styles.distanceText}>{station.distance}</Text>
      </View>
    </Pressable>
  );
}

// ─── Vehicle Card Component ──────────────────────────────
function VehicleCard({ vehicle }: { vehicle: Vehicle }) {
  const [batteryPct, setBatteryPct] = useState(80);
  const [isEditingBattery, setIsEditingBattery] = useState(false);
  const [tempBatteryPct, setTempBatteryPct] = useState('80');

  // Linear Regression Formula Coefficients for Time
  const beta0_time = 0.05; // Baseline overhead time in hours (~3 mins)
  const beta1_time = 1.15; // Efficiency coefficient (heat loss)
  const beta2_time = 0;    // Weather impact coefficient (0 for now)
  const tempFactor = 1.0;  // Standard temperature factor

  // Linear Regression Formula Coefficients for Cost
  const beta0_cost = 20; // Fixed session startup fee (₹20)
  const beta1_cost = 15; // Electricity rate per kWh (₹15)
  const beta2_cost = 2;  // Cost per minute of parking/charging (₹2)

  const batteryCapacity = vehicle.batteryKwh || 30;
  const currentPct = batteryPct;
  const remainingPct = Math.max(0, 100 - currentPct);
  const deltaBatteryKwh = batteryCapacity * (remainingPct / 100);

  let time22KwMins = 0;
  let time50KwMins = 0;
  let expectedCost = 0;

  if (currentPct < 100) {
    let kwh_0_80 = 0;
    let kwh_80_100 = 0;

    if (currentPct < 80) {
      kwh_0_80 = batteryCapacity * ((80 - currentPct) / 100);
      kwh_80_100 = batteryCapacity * (20 / 100);
    } else {
      kwh_80_100 = batteryCapacity * ((100 - currentPct) / 100);
    }

    const time22KwHours = beta0_time + beta1_time * (kwh_0_80 / 22) + beta1_time * (kwh_80_100 / 11) + beta2_time * tempFactor;
    time22KwMins = Math.round(time22KwHours * 60);

    const time50KwHours = beta0_time + beta1_time * (kwh_0_80 / 50) + beta1_time * (kwh_80_100 / 15) + beta2_time * tempFactor;
    time50KwMins = Math.round(time50KwHours * 60);

    expectedCost = Math.round(beta0_cost + (beta1_cost * deltaBatteryKwh) + (beta2_cost * time50KwMins));
  }

  const time22Hr = Math.floor(time22KwMins / 60);
  const time22Min = time22KwMins % 60;
  const time50Hr = Math.floor(time50KwMins / 60);
  const time50Min = time50KwMins % 60;
  
  const strokeDashoffset = 471 - (471 * batteryPct) / 100;

  return (
    <View style={{ width: screenWidth }}>
      <View style={styles.activeSessionCard}>
        <View style={styles.activeSessionHeader}>
          <Text style={styles.vehicleName}>{vehicle.brand} {vehicle.model}</Text>
          <Pressable onPress={() => { setTempBatteryPct(String(batteryPct)); setIsEditingBattery(true); }} style={styles.editBtn}>
            <Edit2 size={16} color={colors.textSecondary} />
          </Pressable>
        </View>
        
        <View style={styles.progressContainer}>
          <Svg width="180" height="180" viewBox="0 0 180 180">
            <Circle cx="90" cy="90" r="75" stroke={colors.border} strokeWidth="10" fill="none" />
            <Circle 
              cx="90" cy="90" r="75" 
              stroke={colors.accentGreen} 
              strokeWidth="10" 
              fill="none" 
              strokeDasharray="471" 
              strokeDashoffset={strokeDashoffset} 
              strokeLinecap="round" 
              transform="rotate(-90 90 90)" 
            />
          </Svg>
          <View style={styles.progressTextContainer}>
            <Zap size={36} color={colors.accentGreen} fill={colors.accentGreen} />
            <Text style={styles.progressPercent}>{batteryPct}%</Text>
            <Text style={styles.progressLabel}>Current</Text>
          </View>
        </View>
        
        <Text style={styles.vehicleNumber}>{vehicle.rto}</Text>
      </View>

      <View style={styles.quickStatsRow}>
        <View style={[styles.statBox, { flex: 1 }]}>
          <Text style={styles.statBoxLabel}>22kW Time</Text>
          <Text style={styles.statBoxValue}>
            {time22Hr > 0 && `${time22Hr} `}
            {time22Hr > 0 && <Text style={styles.statBoxUnit}>hr </Text>}
            {time22Min} <Text style={styles.statBoxUnit}>m</Text>
          </Text>
        </View>
        <View style={[styles.statBox, { flex: 1.2, marginHorizontal: 12 }]}>
          <Text style={styles.statBoxLabel}>50kW Time</Text>
          <Text style={styles.statBoxValue}>
            {time50Hr > 0 && `${time50Hr} `}
            {time50Hr > 0 && <Text style={styles.statBoxUnit}>hr </Text>}
            {time50Min} <Text style={styles.statBoxUnit}>m</Text>
          </Text>
        </View>
        <View style={[styles.statBox, { flex: 1 }]}>
          <Text style={styles.statBoxLabel}>Expected Cost</Text>
          <Text style={styles.statBoxValue}>₹{expectedCost}</Text>
        </View>
      </View>

      <Modal visible={isEditingBattery} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Update Battery %</Text>
            <TextInput
              style={styles.modalInput}
              keyboardType="number-pad"
              value={tempBatteryPct}
              onChangeText={setTempBatteryPct}
              maxLength={3}
            />
            <View style={styles.modalButtons}>
              <Pressable style={styles.modalBtnCancel} onPress={() => setIsEditingBattery(false)}>
                <Text style={styles.modalBtnCancelText}>Cancel</Text>
              </Pressable>
              <Pressable 
                style={styles.modalBtnSave} 
                onPress={() => {
                  let val = parseInt(tempBatteryPct);
                  if (isNaN(val)) val = 0;
                  if (val > 100) val = 100;
                  if (val < 0) val = 0;
                  setBatteryPct(val);
                  setIsEditingBattery(false);
                }}
              >
                <Text style={styles.modalBtnSaveText}>Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ─── Main Dashboard ──────────────────────────────────────
export default function DashboardScreen() {
  const router = useRouter();
  const storeUser = useAuthStore(s => s.user);
  const userProfile = storeUser || fallbackUserProfile;
  const bookmarkedIds = useBookingStore(s => s.bookmarkedIds);

  const [nearbyStations, setNearbyStations] = useState<NearbyStation[]>([]);
  const [locationLoading, setLocationLoading] = useState(true);
  const [locationDenied, setLocationDenied] = useState(false);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);

  const vehicles = userProfile.vehicles || [];

  // Fetch location and nearby stations on mount
  useEffect(() => {
    loadNearbyStations();
  }, []);

  const loadNearbyStations = useCallback(async () => {
    setLocationLoading(true);
    setLocationDenied(false);

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationDenied(true);
        setLocationLoading(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const lat = location.coords.latitude;
      const lng = location.coords.longitude;
      setUserCoords({ lat, lng });

      // Try Google Places API first, fall back to local dummy data sorted by real distance
      let stations = await fetchNearbyChargingStations(lat, lng);
      if (stations.length === 0) {
        stations = getLocalStationsByDistance(lat, lng);
      } else {
        stations = stations.slice(0, 5);
      }

      setNearbyStations(stations);
    } catch (error) {
      console.error('[Dashboard] Location error:', error);
      // Fallback: use Pune center coordinates for dummy data
      const fallback = getLocalStationsByDistance(18.5204, 73.8567);
      setNearbyStations(fallback);
    } finally {
      setLocationLoading(false);
    }
  }, []);

  const handleStationPress = (station: NearbyStation) => {
    if (station.localStationId) {
      // This station exists in our database — navigate to full details
      router.push(`/station/${station.localStationId}`);
    } else {
      // External station — navigate to new external details screen
      router.push({
        pathname: '/station/external',
        params: {
          name: station.name,
          address: station.address,
          lat: station.lat,
          lng: station.lng,
          distance: station.distance,
          rating: station.rating ? String(station.rating) : '',
          isOpen: station.isOpen !== null ? String(station.isOpen) : '',
        },
      });
    }
  };

  // Greeting based on time
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';
  const firstName = userProfile.name.split(' ')[0] || 'User';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* Greeting Header */}
        <View style={styles.greetingSection}>
          <Text style={styles.greetingName}>My Vehicles</Text>
        </View>

        {/* Swipeable Vehicle Carousel */}
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          pagingEnabled
          snapToInterval={screenWidth}
          snapToAlignment="center"
          decelerationRate="fast"
          data={[...vehicles, { isAddBtn: true } as any]}
          keyExtractor={(item, index) => item.id || `add-btn-${index}`}
          renderItem={({ item }) => {
            if (item.isAddBtn) {
              return (
                <View style={[styles.addVehicleContainer, { width: screenWidth }]}>
                  <Pressable 
                    style={styles.addVehicleCard}
                    onPress={() => router.push('/profile/add-vehicle')}
                  >
                    <View style={styles.addVehicleIcon}>
                      <Plus size={32} color={colors.accentGreen} />
                    </View>
                    <Text style={styles.addVehicleText}>Add New Vehicle</Text>
                    <Text style={styles.addVehicleSub}>Bike, Scooty, Car, E-Rickshaw</Text>
                  </Pressable>
                </View>
              );
            }
            return <VehicleCard vehicle={item} />;
          }}
        />

        {/* Nearby Stations Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Nearby Stations</Text>
          <Pressable onPress={() => router.push('/(tabs)/map')}>
            <Text style={styles.seeAll}>View Map</Text>
          </Pressable>
        </View>

        {locationLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color={colors.accentGreen} />
            <Text style={styles.loadingText}>Finding stations near you...</Text>
          </View>
        ) : locationDenied ? (
          <View style={styles.emptyContainer}>
            <MapPinOff size={40} color={colors.textSecondary} style={{ marginBottom: 12 }} />
            <Text style={styles.emptyTitle}>Location Access Needed</Text>
            <Text style={styles.emptySubtitle}>
              Enable location access to discover nearby EV charging stations
            </Text>
            <Pressable
              onPress={loadNearbyStations}
              style={({ pressed }) => [styles.retryBtn, pressed && { opacity: 0.7 }]}
            >
              <Text style={styles.retryText}>Try Again</Text>
            </Pressable>
          </View>
        ) : nearbyStations.length === 0 ? (
          <View style={styles.emptyContainer}>
            <PlugZap size={40} color={colors.textSecondary} style={{ marginBottom: 12 }} />
            <Text style={styles.emptyTitle}>No Stations Found</Text>
            <Text style={styles.emptySubtitle}>
              No EV charging stations found within 10 km of your location
            </Text>
          </View>
        ) : (
          <View style={styles.stationsList}>
            {nearbyStations.map(station => (
              <NearbyStationCard
                key={station.id}
                station={station}
                onPress={() => handleStationPress(station)}
              />
            ))}
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ──────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  scrollContent: {
    paddingBottom: 40,
  },

  // Header
  greetingSection: {
    paddingHorizontal: 20,
    paddingTop: 16,
    marginBottom: 16,
  },
  greetingName: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 22,
    color: colors.textPrimary,
  },

  // Active Session Card
  activeSessionCard: {
    marginHorizontal: 20,
    backgroundColor: colors.cardSurface,
    borderRadius: 24,
    padding: 24,
    marginBottom: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 3,
  },
  activeSessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 12,
  },
  vehicleName: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 16,
    color: colors.textPrimary,
  },
  editBtn: {
    padding: 6,
    backgroundColor: colors.bgPrimary,
    borderRadius: 8,
  },
  progressContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
    position: 'relative',
  },
  progressTextContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressPercent: {
    fontFamily: fonts.sora.bold,
    fontSize: 32,
    color: colors.textPrimary,
    marginTop: 4,
  },
  progressLabel: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 14,
    color: colors.textPrimary,
  },
  vehicleNumber: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 16,
    color: colors.textSecondary,
    marginTop: 16,
  },

  // Quick Stats Row
  quickStatsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  statBox: {
    backgroundColor: colors.cardSurface,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  statBoxLabel: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 11,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  statBoxValue: {
    fontFamily: fonts.sora.bold,
    fontSize: 18,
    color: colors.textPrimary,
  },
  statBoxUnit: {
    fontSize: 14,
    fontFamily: fonts.dmSans.medium,
  },
  
  // Add Vehicle Card
  addVehicleContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    justifyContent: 'flex-start',
  },
  addVehicleCard: {
    backgroundColor: colors.cardSurface,
    borderRadius: 24,
    height: 350,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 3,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  addVehicleIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.accentGreen + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  addVehicleText: {
    fontFamily: fonts.sora.bold,
    fontSize: 18,
    color: colors.textPrimary,
    marginBottom: 8,
  },
  addVehicleSub: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 14,
    color: colors.textSecondary,
  },

  // Nearby Section
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  sectionTitle: {
    fontFamily: fonts.sora.bold,
    fontSize: 18,
    color: colors.textPrimary,
  },
  seeAll: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 14,
    color: '#607D8B',
  },

  // Station Cards
  stationsList: {
    paddingHorizontal: 20,
    gap: 12,
  },
  stationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardSurface,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  stationCardLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  stationIconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#E8F5E9', // Light green background from screenshot
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  stationCardInfo: {
    flex: 1,
  },
  stationNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  stationCardName: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 14,
    color: colors.textPrimary,
    marginRight: 6,
    flexShrink: 1,
  },
  stationCardAddress: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  openPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  openText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 10,
    color: '#FFFFFF',
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5A623',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginLeft: 6,
  },
  ratingText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 10,
    color: '#FFFFFF',
  },
  stationCardRight: {
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  directionIconBox: {
    backgroundColor: '#F3F4F6',
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    transform: [{ rotate: '45deg' }],
  },
  distanceText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 11,
    color: colors.textPrimary,
  },

  // Loading & Empty States
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 12,
  },
  loadingText: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 14,
    color: colors.textSecondary,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 16,
    color: colors.textPrimary,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },
  retryBtn: {
    backgroundColor: colors.accentGreen + '20',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.accentGreen + '40',
  },
  retryText: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 14,
    color: colors.accentGreen,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: colors.cardAlt,
    width: '80%',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  modalTitle: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 18,
    color: colors.textPrimary,
    marginBottom: 16,
  },
  modalInput: {
    width: '100%',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    fontFamily: fonts.jetBrains.medium,
    fontSize: 24,
    textAlign: 'center',
    color: colors.textPrimary,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  modalBtnCancel: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: colors.bgPrimary,
  },
  modalBtnCancelText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 16,
    color: colors.textSecondary,
  },
  modalBtnSave: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: colors.accentGreen,
  },
  modalBtnSaveText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 16,
    color: '#FFF',
  },
});
