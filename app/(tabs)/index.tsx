import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  FlatList,
  ActivityIndicator,
  Modal,
  TextInput,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Svg, Circle } from 'react-native-svg';
import {
  Zap,
  MapPin,
  Star,
  MapPinOff,
  PlugZap,
  CornerUpRight,
  Edit2,
  Plus,
  AlertTriangle,
  Sparkles,
  WifiOff,
  Wind,
} from 'lucide-react-native';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { userProfile as fallbackUserProfile, type Station, type Vehicle } from '../../data/dummyData';
import { useAuthStore } from '../../store/useAuthStore';
import { useBatteryState } from '../../hooks/useBatteryState';
import { useCachedBookings } from '../../hooks/useCachedBookings';
import { useNearbyStations, type StationWithSource } from '../../hooks/useNearbyStations';
import { recommendBestStations } from '../../lib/stationScoring';
import { fitCostRegressionOLS, type CostRegressionModel } from '../../lib/regression';
import { getVehicleSpecs } from '../../data/vehicleDatabase';
import { RESCUE_TRIGGER_BATTERY_PCT, normalizeVehicleCategory } from '../../lib/config';
import RangeRescueModal from '../../components/rescue/RangeRescueModal';

const { width: screenWidth } = Dimensions.get('window');

function NearbyStationCard({
  station,
  onPress,
}: {
  station: StationWithSource;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.stationCard,
        pressed && { opacity: 0.7, transform: [{ scale: 0.98 }] },
      ]}
    >
      <View style={styles.stationCardLeft}>
        <View style={styles.stationIconCircle}>
          {station.localStationId ? (
            <MapPin size={20} color={colors.textPrimary} />
          ) : (
            <Zap size={20} color={colors.textPrimary} />
          )}
        </View>
        <View style={styles.stationCardInfo}>
          <View style={styles.stationNameRow}>
            <Text style={styles.stationCardName} numberOfLines={1}>
              {station.name}
            </Text>
            {station.rating > 0 && (
              <View style={styles.ratingPill}>
                <Star size={10} color="#FFFFFF" fill="#FFFFFF" style={{ marginRight: 4 }} />
                <Text style={styles.ratingText}>{station.rating.toFixed(1)}</Text>
              </View>
            )}
          </View>
          <Text style={styles.stationCardAddress} numberOfLines={2}>
            {station.address}
          </Text>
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

function VehicleCard({
  vehicle,
  batteryPct,
  onChangeBattery,
  acOn,
  onToggleAc,
  costModel,
}: {
  vehicle: Vehicle;
  batteryPct: number;
  onChangeBattery: (val: number) => void;
  acOn: boolean;
  onToggleAc: (next: boolean) => void;
  costModel: CostRegressionModel;
}) {
  const [isEditingBattery, setIsEditingBattery] = useState(false);
  const [tempBatteryPct, setTempBatteryPct] = useState(String(batteryPct));
  const category = normalizeVehicleCategory(vehicle.type);

  const beta0_time = 0.05;
  const beta1_time = 1.15;
  const beta0_cost = costModel.beta0Cost;
  const beta1_cost = costModel.beta1Cost;
  const beta2_cost = 2;

  const specs = getVehicleSpecs(vehicle.type, vehicle.brand, vehicle.model);
  const batteryCapacity = vehicle.batteryKwh > 0 ? vehicle.batteryKwh : specs.batteryKwh;
  const remainingPct = Math.max(0, 100 - batteryPct);
  const deltaBatteryKwh = batteryCapacity * (remainingPct / 100);

  let time22KwMins = 0;
  let time50KwMins = 0;
  let expectedCost = 0;

  if (batteryPct < 100) {
    const kwh_0_80 = batteryPct < 80 ? batteryCapacity * ((80 - batteryPct) / 100) : 0;
    const kwh_80_100 =
      batteryPct < 80 ? batteryCapacity * 0.2 : batteryCapacity * ((100 - batteryPct) / 100);

    time22KwMins = Math.round((beta0_time + beta1_time * (kwh_0_80 / 22) + beta1_time * (kwh_80_100 / 11)) * 60);
    time50KwMins = Math.round((beta0_time + beta1_time * (kwh_0_80 / 50) + beta1_time * (kwh_80_100 / 15)) * 60);
    expectedCost = Math.round(beta0_cost + beta1_cost * deltaBatteryKwh + beta2_cost * time50KwMins);
  }

  const time22Hr = Math.floor(time22KwMins / 60);
  const time22Min = time22KwMins % 60;
  const time50Hr = Math.floor(time50KwMins / 60);
  const time50Min = time50KwMins % 60;
  const strokeDashoffset = 471 - (471 * batteryPct) / 100;
  const ringColor = batteryPct <= RESCUE_TRIGGER_BATTERY_PCT ? colors.error : colors.accentGreen;

  return (
    <View style={{ width: screenWidth }}>
      <View style={styles.activeSessionCard}>
        <View style={styles.activeSessionHeader}>
          <Text style={styles.vehicleName}>
            {vehicle.brand} {vehicle.model}
          </Text>
          <Pressable
            onPress={() => {
              setTempBatteryPct(String(batteryPct));
              setIsEditingBattery(true);
            }}
            style={styles.editBtn}
          >
            <Edit2 size={16} color={colors.textSecondary} />
          </Pressable>
        </View>

        <View style={styles.progressContainer}>
          <Svg width="180" height="180" viewBox="0 0 180 180">
            <Circle cx="90" cy="90" r="75" stroke={colors.border} strokeWidth="10" fill="none" />
            <Circle
              cx="90"
              cy="90"
              r="75"
              stroke={ringColor}
              strokeWidth="10"
              fill="none"
              strokeDasharray="471"
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              transform="rotate(-90 90 90)"
            />
          </Svg>
          <View style={styles.progressTextContainer}>
            <Zap size={32} color={ringColor} fill={ringColor} />
            <Text style={styles.progressPercent}>{batteryPct}%</Text>
            <Text style={styles.progressLabel}>Battery</Text>
          </View>
        </View>

        {/* Persisted Battery % Stepper */}
        <View style={styles.stepperRow}>
          <Pressable
            onPress={() => onChangeBattery(batteryPct - 5)}
            style={styles.stepperBtn}
          >
            <Text style={styles.stepperBtnText}>-5%</Text>
          </Pressable>
          <Text style={styles.vehicleNumber}>{vehicle.rto}</Text>
          <Pressable
            onPress={() => onChangeBattery(batteryPct + 5)}
            style={styles.stepperBtn}
          >
            <Text style={styles.stepperBtnText}>+5%</Text>
          </Pressable>
        </View>

        {category === 'Car' && (
          <Pressable
            onPress={() => onToggleAc(!acOn)}
            style={[styles.acChip, acOn && styles.acChipActive]}
          >
            <Wind size={13} color={acOn ? colors.accentOrange : colors.textSecondary} />
            <Text style={styles.acChipText}>A/C {acOn ? 'ON' : 'OFF'}</Text>
          </Pressable>
        )}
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
          <Text style={styles.statBoxLabel}>
            Expected Cost{costModel.isCalibrated ? ' (OLS)' : ''}
          </Text>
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
                  const val = parseInt(tempBatteryPct, 10);
                  onChangeBattery(Number.isFinite(val) ? val : 0);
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

export default function DashboardScreen() {
  const router = useRouter();
  const storeUser = useAuthStore((s) => s.user);
  const firebaseUid = useAuthStore((s) => s.firebaseUid);
  const userProfile = storeUser || fallbackUserProfile;
  const vehicles = userProfile.vehicles || [];
  const activeVehicle =
    vehicles.find((v) => v.id === userProfile.activeVehicleId) || vehicles[0];

  const { batteryPct, setBatteryPct, acOn, setAcOn } = useBatteryState(80);
  const { bookings, isOffline: bookingsOffline } = useCachedBookings();
  const {
    stations,
    userCoords,
    loading: locationLoading,
    locationDenied,
    isOffline: stationsOffline,
    error: stationsError,
    reload: loadNearbyStations,
  } = useNearbyStations();

  const [rescueVisible, setRescueVisible] = useState(false);
  const isOffline = stationsOffline || bookingsOffline;
  const currentUserId = firebaseUid || 'anonymous';

  const myBookings = useMemo(
    () => bookings.filter((b) => b.userId === currentUserId),
    [bookings, currentUserId]
  );

  const costModel = useMemo(() => fitCostRegressionOLS(myBookings), [myBookings]);

  const bestMatch = useMemo(() => {
    if (!userCoords || stations.length === 0) return null;
    const ranked = recommendBestStations({
      stations,
      vehicleType: activeVehicle?.type,
      batteryPct,
      userLat: userCoords.lat,
      userLng: userCoords.lng,
      bookings,
      userId: currentUserId,
    });
    return ranked[0] || null;
  }, [stations, activeVehicle?.type, batteryPct, userCoords, bookings, currentUserId]);

  const navigateToBooking = (station: Station, preselectedTime?: string) => {
    const withSource = station as StationWithSource;
    if (withSource.localStationId && !withSource.isExternal) {
      router.push({
        pathname: '/station/booking',
        params: {
          stationId: withSource.localStationId,
          ...(preselectedTime ? { preselectedTime } : {}),
        },
      });
    } else {
      router.push({
        pathname: '/station/booking',
        params: {
          isExternal: 'true',
          externalName: station.name,
          ...(preselectedTime ? { preselectedTime } : {}),
        },
      });
    }
  };

  const handleStationPress = (station: StationWithSource) => {
    if (station.localStationId && !station.isExternal) {
      router.push(`/station/${station.localStationId}`);
    } else {
      router.push({
        pathname: '/station/external',
        params: {
          name: station.name,
          address: station.address,
          lat: String(station.lat),
          lng: String(station.lng),
          distance: station.distance,
          rating: station.rating ? String(station.rating) : '',
          isOpen: station.is24x7 ? 'true' : '',
        },
      });
    }
  };

  const showRescueButton = batteryPct <= RESCUE_TRIGGER_BATTERY_PCT;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.greetingSection}>
          <Text style={styles.greetingName}>My Vehicles</Text>
          {isOffline && (
            <View style={styles.offlineBadge}>
              <WifiOff size={12} color={colors.accentOrange} />
              <Text style={styles.offlineText}>Offline</Text>
            </View>
          )}
        </View>

        {/* Range Rescue CTA when battery <= 20% */}
        {showRescueButton && (
          <Pressable
            onPress={() => setRescueVisible(true)}
            style={({ pressed }) => [styles.rescueBtn, pressed && { opacity: 0.9 }]}
          >
            <AlertTriangle size={20} color="#FFFFFF" />
            <View style={{ flex: 1 }}>
              <Text style={styles.rescueBtnTitle}>Rescue Me · {batteryPct}% Battery</Text>
              <Text style={styles.rescueBtnSub}>
                Find safely reachable chargers & eco speed
              </Text>
            </View>
            <Text style={styles.rescueArrow}>→</Text>
          </Pressable>
        )}

        {/* Best Match Card */}
        {bestMatch && (
          <Pressable
            onPress={() => navigateToBooking(bestMatch.station, bestMatch.bestSlotLabel)}
            style={({ pressed }) => [styles.bestMatchCard, pressed && { opacity: 0.9 }]}
          >
            <View style={styles.bestMatchTop}>
              <View style={styles.bestMatchPill}>
                <Sparkles size={12} color={colors.bgPrimary} />
                <Text style={styles.bestMatchPillText}>Best Match</Text>
              </View>
              {bestMatch.queueRisk.isEstimated && (
                <Text style={styles.estimatedLabel}>Estimated</Text>
              )}
            </View>
            <Text style={styles.bestMatchTitle} numberOfLines={2}>
              {bestMatch.station.name} ·{' '}
              {bestMatch.distanceKm < 1
                ? `${Math.round(bestMatch.distanceKm * 1000)} m`
                : `${bestMatch.distanceKm.toFixed(1)} km`}{' '}
              · {bestMatch.maxPowerKw >= 50 ? 'Fast charger' : `${bestMatch.maxPowerKw}kW`} ·{' '}
              {bestMatch.lowCrowdLabel}
            </Text>
            <View style={styles.whyRow}>
              {bestMatch.whyChips.map((chip) => (
                <View key={chip} style={styles.whyChip}>
                  <Text style={styles.whyChipText}>{chip}</Text>
                </View>
              ))}
              {bestMatch.learnedPreferenceLabel && (
                <View style={[styles.whyChip, { borderColor: colors.accentGreen }]}>
                  <Text style={[styles.whyChipText, { color: colors.accentGreen }]}>
                    {bestMatch.learnedPreferenceLabel}
                  </Text>
                </View>
              )}
            </View>
            <Text style={styles.bestMatchAction}>
              Tap to book recommended slot ({bestMatch.bestSlotLabel}) →
            </Text>
          </Pressable>
        )}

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
            return (
              <VehicleCard
                vehicle={item}
                batteryPct={batteryPct}
                onChangeBattery={setBatteryPct}
                acOn={acOn}
                onToggleAc={setAcOn}
                costModel={costModel}
              />
            );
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
        ) : locationDenied && stations.length === 0 ? (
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
        ) : stationsError && stations.length === 0 ? (
          <View style={styles.emptyContainer}>
            <PlugZap size={40} color={colors.textSecondary} style={{ marginBottom: 12 }} />
            <Text style={styles.emptyTitle}>Could Not Load Stations</Text>
            <Text style={styles.emptySubtitle}>{stationsError}</Text>
            <Pressable
              onPress={loadNearbyStations}
              style={({ pressed }) => [styles.retryBtn, pressed && { opacity: 0.7 }]}
            >
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          </View>
        ) : stations.length === 0 ? (
          <View style={styles.emptyContainer}>
            <PlugZap size={40} color={colors.textSecondary} style={{ marginBottom: 12 }} />
            <Text style={styles.emptyTitle}>No Stations Found</Text>
            <Text style={styles.emptySubtitle}>
              No EV charging stations found near your location
            </Text>
          </View>
        ) : (
          <View style={styles.stationsList}>
            {stations.slice(0, 10).map((station) => (
              <NearbyStationCard
                key={station.id}
                station={station}
                onPress={() => handleStationPress(station)}
              />
            ))}
          </View>
        )}
      </ScrollView>

      <RangeRescueModal
        visible={rescueVisible}
        onClose={() => setRescueVisible(false)}
        batteryPct={batteryPct}
        vehicleType={activeVehicle?.type}
        vehicleBrand={activeVehicle?.brand}
        vehicleModel={activeVehicle?.model}
        acOn={acOn}
        onToggleAc={setAcOn}
        userCoords={userCoords}
        stations={stations}
        bookings={bookings}
        isOffline={isOffline}
        onBookStation={(station) => navigateToBooking(station)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgPrimary },
  scrollContent: { paddingBottom: 40 },
  greetingSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    marginBottom: 12,
  },
  greetingName: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 22,
    color: colors.textPrimary,
  },
  offlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.accentOrange + '20',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  offlineText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 11,
    color: colors.accentOrange,
  },
  rescueBtn: {
    marginHorizontal: 20,
    marginBottom: 14,
    backgroundColor: colors.error,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rescueBtnTitle: {
    fontFamily: fonts.sora.bold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  rescueBtnSub: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: '#FFFFFFCC',
    marginTop: 2,
  },
  rescueArrow: {
    fontFamily: fonts.sora.bold,
    fontSize: 18,
    color: '#FFFFFF',
  },
  bestMatchCard: {
    marginHorizontal: 20,
    marginBottom: 16,
    backgroundColor: colors.cardSurface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.5,
    borderColor: colors.accentGreen + '55',
  },
  bestMatchTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  bestMatchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.accentGreen,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  bestMatchPillText: {
    fontFamily: fonts.sora.bold,
    fontSize: 11,
    color: colors.bgPrimary,
  },
  estimatedLabel: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 11,
    color: colors.textSecondary,
  },
  bestMatchTitle: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 14,
    color: colors.textPrimary,
    lineHeight: 20,
    marginBottom: 10,
  },
  whyRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  whyChip: {
    backgroundColor: colors.bgPrimary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  whyChipText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 11,
    color: colors.textSecondary,
  },
  bestMatchAction: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 12,
    color: colors.accentGreen,
  },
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
    fontSize: 13,
    color: colors.textSecondary,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginTop: 12,
  },
  stepperBtn: {
    backgroundColor: colors.bgPrimary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stepperBtnText: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 12,
    color: colors.textPrimary,
  },
  vehicleNumber: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 15,
    color: colors.textSecondary,
  },
  acChip: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: colors.bgPrimary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  acChipActive: {
    borderColor: colors.accentOrange,
  },
  acChipText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 11,
    color: colors.textSecondary,
  },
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
  stationsList: { paddingHorizontal: 20, gap: 12 },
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
  stationCardLeft: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  stationIconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  stationCardInfo: { flex: 1 },
  stationNameRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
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
  loadingContainer: { alignItems: 'center', paddingVertical: 40, gap: 12 },
  loadingText: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 14,
    color: colors.textSecondary,
  },
  emptyContainer: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: 40 },
  emptyTitle: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 16,
    color: colors.textPrimary,
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 16,
  },
  retryBtn: {
    backgroundColor: colors.accentGreen,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },
  retryText: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 13,
    color: colors.bgPrimary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: colors.cardSurface,
    borderRadius: 20,
    padding: 24,
    width: '80%',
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
  modalButtons: { flexDirection: 'row', gap: 12, width: '100%' },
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
