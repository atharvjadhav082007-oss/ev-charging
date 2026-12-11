import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Linking,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AlertTriangle, Navigation, Zap, X, ShieldAlert, Clock, Wind } from 'lucide-react-native';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import type { Booking, Station } from '../../data/dummyData';
import {
  evaluateRangeRescue,
  fetchOsrmRoadDistanceKm,
  type RescueCandidate,
} from '../../lib/rangeRescue';
import { normalizeVehicleCategory } from '../../lib/config';
import { getVehicleSpecs } from '../../data/vehicleDatabase';

interface RangeRescueModalProps {
  visible: boolean;
  onClose: () => void;
  batteryPct: number;
  vehicleType?: string;
  vehicleBrand?: string;
  vehicleModel?: string;
  acOn: boolean;
  onToggleAc: (next: boolean) => void;
  userCoords: { lat: number; lng: number } | null;
  stations: Station[];
  bookings: Booking[];
  isOffline: boolean;
  onBookStation: (station: Station) => void;
}

export default function RangeRescueModal({
  visible,
  onClose,
  batteryPct,
  vehicleType,
  vehicleBrand,
  vehicleModel,
  acOn,
  onToggleAc,
  userCoords,
  stations,
  bookings,
  isOffline,
  onBookStation,
}: RangeRescueModalProps) {
  const [roadDistancesById, setRoadDistancesById] = useState<
    Record<string, { roadDistKm: number; usedOsrm: boolean }>
  >({});
  const [routingLoading, setRoutingLoading] = useState(false);

  const category = normalizeVehicleCategory(vehicleType);
  const lat = userCoords?.lat ?? 18.5204;
  const lng = userCoords?.lng ?? 73.8567;

  // Enrich top 6 closest stations with real OSRM road distances (3s timeout, automatic fallback)
  useEffect(() => {
    if (!visible || stations.length === 0) return;
    let active = true;
    setRoutingLoading(true);

    const topStations = stations.slice(0, 6);
    Promise.all(
      topStations.map(async (s) => {
        const res = await fetchOsrmRoadDistanceKm(lat, lng, s.lat, s.lng);
        return [s.id, res] as const;
      })
    )
      .then((entries) => {
        if (!active) return;
        setRoadDistancesById(Object.fromEntries(entries));
      })
      .finally(() => {
        if (active) setRoutingLoading(false);
      });

    return () => {
      active = false;
    };
  }, [visible, lat, lng, stations]);

  const specs = getVehicleSpecs(category, vehicleBrand, vehicleModel);
  const report = evaluateRangeRescue({
    batteryPct,
    vehicleType: category,
    realRangeKm: specs.realRangeKm,
    acOn,
    userLat: lat,
    userLng: lng,
    stations,
    bookings,
    roadDistancesById,
  });

  const openDirections = (station: Station) => {
    const url =
      Platform.OS === 'ios'
        ? `http://maps.apple.com/?daddr=${station.lat},${station.lng}`
        : `https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}`;
    Linking.openURL(url);
  };

  const renderCandidateCard = (item: RescueCandidate) => {
    const canMakeIt = item.arrivalBatteryPct >= 5;
    return (
      <View
        key={item.station.id}
        style={[styles.card, item.isRisky && styles.cardRisky]}
      >
        <View style={styles.cardHeader}>
          <View style={{ flex: 1, marginRight: 10 }}>
            <Text style={styles.stationName} numberOfLines={1}>
              {item.station.name}
            </Text>
            <Text style={styles.stationAddress} numberOfLines={1}>
              {item.roadDistKm.toFixed(1)} km road {item.usedOsrm ? '(OSRM)' : '(Est.)'} ·{' '}
              {item.station.address}
            </Text>
          </View>
          <View style={[styles.statusBadge, canMakeIt ? styles.badgeSafe : styles.badgeRisky]}>
            <Text style={[styles.statusBadgeText, canMakeIt ? styles.textSafe : styles.textRisky]}>
              {canMakeIt ? 'You can make it' : 'Risky: may not reach'}
            </Text>
          </View>
        </View>

        <View style={styles.metricsRow}>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>Arrival Battery</Text>
            <Text style={[styles.metricValue, canMakeIt ? styles.textSafe : styles.textRisky]}>
              ~{Math.max(0, Math.round(item.arrivalBatteryPct))}%
            </Text>
          </View>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>Eco Speed</Text>
            <Text style={styles.metricValue}>Drive max {item.ecoSpeedKmh} km/h</Text>
          </View>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>ETA</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Clock size={12} color={colors.textPrimary} />
              <Text style={styles.metricValue}>{item.etaMinutes} min</Text>
            </View>
          </View>
        </View>

        <Text style={styles.crowdLine}>
          Crowd: {item.queueRisk.level} ({item.queueRisk.expectedWaitMinutes} min wait)
          {item.queueRisk.isEstimated ? ' · Estimated' : ''}
        </Text>

        <View style={styles.actionsRow}>
          <Pressable
            onPress={() => openDirections(item.station)}
            style={({ pressed }) => [styles.navBtn, pressed && { opacity: 0.8 }]}
          >
            <Navigation size={16} color="#FFFFFF" />
            <Text style={styles.navBtnText}>Navigate</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              onClose();
              onBookStation(item.station);
            }}
            style={({ pressed }) => [styles.bookBtn, pressed && { opacity: 0.8 }]}
          >
            <Zap size={16} color={colors.bgPrimary} />
            <Text style={styles.bookBtnText}>Book</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.rescuePill}>
              <AlertTriangle size={14} color="#FFFFFF" />
              <Text style={styles.rescuePillText}>RANGE RESCUE</Text>
            </View>
            {isOffline && (
              <View style={styles.offlinePill}>
                <Text style={styles.offlineText}>Offline</Text>
              </View>
            )}
          </View>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <X size={22} color={colors.textPrimary} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.summaryBanner}>
            <Text style={styles.rangeTitle}>
              Reachable range: {report.reachableRangeKm} km
            </Text>
            <Text style={styles.rangeSub}>
              Battery: {batteryPct}% · {category} · 5% safety reserve · Estimate: actual range varies
            </Text>

            {category === 'Car' && (
              <Pressable
                onPress={() => onToggleAc(!acOn)}
                style={[styles.acToggle, acOn && styles.acToggleActive]}
              >
                <Wind size={15} color={acOn ? colors.error : colors.accentGreen} />
                <Text style={styles.acToggleText}>
                  {acOn ? 'A/C ON (-7% efficiency) · Tap to turn OFF' : 'A/C OFF (Max range)'}
                </Text>
              </Pressable>
            )}
          </View>

          {routingLoading && (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={colors.error} />
              <Text style={styles.loadingText}>Checking road distances...</Text>
            </View>
          )}

          {report.reachableStations.length > 0 ? (
            <>
              <Text style={styles.sectionTitle}>
                Safely Reachable Stations ({report.reachableStations.length})
              </Text>
              {report.reachableStations.map(renderCandidateCard)}
            </>
          ) : (
            <View style={styles.emptyRescue}>
              <ShieldAlert size={36} color={colors.error} />
              <Text style={styles.emptyTitle}>No Station Safely Reachable</Text>
              <Text style={styles.emptySub}>
                No compatible charger can be reached with at least 5% reserve battery.
              </Text>

              {report.nearestRiskyStation && (
                <View style={{ width: '100%', marginTop: 14 }}>
                  {renderCandidateCard(report.nearestRiskyStation)}
                </View>
              )}

              <View style={styles.tipsCard}>
                <Text style={styles.tipsTitle}>Emergency Range Tips</Text>
                <Text style={styles.tipItem}>• Turn off A/C, seat heaters, and high-draw accessories.</Text>
                <Text style={styles.tipItem}>• Keep steady eco speed below 35-40 km/h with gentle acceleration.</Text>
                <Text style={styles.tipItem}>• Pull over safely and call EV roadside assistance if needed.</Text>
              </View>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgPrimary },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.error + '30',
    backgroundColor: colors.error + '08',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rescuePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.error,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  rescuePillText: {
    fontFamily: fonts.sora.bold,
    fontSize: 12,
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  offlinePill: {
    backgroundColor: colors.accentOrange + '20',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  offlineText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 11,
    color: colors.accentOrange,
  },
  closeBtn: { padding: 6 },
  scrollContent: { padding: 20, paddingBottom: 40 },
  summaryBanner: {
    backgroundColor: colors.error + '12',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1.5,
    borderColor: colors.error + '40',
    marginBottom: 18,
  },
  rangeTitle: {
    fontFamily: fonts.sora.bold,
    fontSize: 22,
    color: colors.error,
    marginBottom: 6,
  },
  rangeSub: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  acToggle: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.cardSurface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  acToggleActive: {
    borderColor: colors.error,
  },
  acToggleText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 12,
    color: colors.textPrimary,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  loadingText: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  sectionTitle: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 16,
    color: colors.textPrimary,
    marginBottom: 12,
  },
  card: {
    backgroundColor: colors.cardSurface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardRisky: {
    borderColor: colors.error,
    backgroundColor: colors.error + '06',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  stationName: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 15,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  stationAddress: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  badgeSafe: { backgroundColor: colors.accentGreen + '20' },
  badgeRisky: { backgroundColor: colors.error + '20' },
  statusBadgeText: { fontFamily: fonts.dmSans.medium, fontSize: 11 },
  textSafe: { color: colors.accentGreen },
  textRisky: { color: colors.error },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.bgPrimary,
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
  },
  metricBox: { flex: 1 },
  metricLabel: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 10,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  metricValue: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 12,
    color: colors.textPrimary,
  },
  crowdLine: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 12,
  },
  actionsRow: { flexDirection: 'row', gap: 10 },
  navBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.error,
    paddingVertical: 12,
    borderRadius: 12,
  },
  navBtnText: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 14,
    color: '#FFFFFF',
  },
  bookBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.accentGreen,
    paddingVertical: 12,
    borderRadius: 12,
  },
  bookBtnText: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 14,
    color: colors.bgPrimary,
  },
  emptyRescue: { alignItems: 'center', paddingTop: 12 },
  emptyTitle: {
    fontFamily: fonts.sora.bold,
    fontSize: 18,
    color: colors.error,
    marginTop: 10,
    marginBottom: 6,
  },
  emptySub: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  tipsCard: {
    width: '100%',
    backgroundColor: colors.cardSurface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 8,
  },
  tipsTitle: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 14,
    color: colors.textPrimary,
    marginBottom: 8,
  },
  tipItem: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
