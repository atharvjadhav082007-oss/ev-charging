import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { Heart, Zap, Sparkles, MapPin, WifiOff } from 'lucide-react-native';
import BarChart from '../../components/charts/BarChart';
import AreaChart from '../../components/charts/AreaChart';
import PieChart from '../../components/charts/PieChart';
import { useCachedBookings } from '../../hooks/useCachedBookings';
import { useAuthStore } from '../../store/useAuthStore';
import { computeUserImpactStats } from '../../lib/impact';

export default function StatsScreen() {
  const router = useRouter();
  const { bookings, loading, isOffline, error } = useCachedBookings();
  const firebaseUid = useAuthStore((s) => s.firebaseUid);
  const user = useAuthStore((s) => s.user);

  const vehicles = user?.vehicles || [];
  const activeVehicle =
    vehicles.find((v) => v.id === user?.activeVehicleId) || vehicles[0];

  const currentUserId = firebaseUid || 'anonymous';
  const myBookings = React.useMemo(
    () => bookings.filter((b) => b.userId === currentUserId),
    [bookings, currentUserId]
  );

  const report = React.useMemo(
    () => computeUserImpactStats(myBookings, activeVehicle?.type),
    [myBookings, activeVehicle?.type]
  );

  const maxHistSessions = Math.max(
    1,
    ...report.hourlyHistogram.map((h) => h.sessions)
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.pageTitle}>Your EV Journey</Text>
            <Text style={styles.pageSubtitle}>Real charging impact & patterns</Text>
          </View>
          {isOffline && (
            <View style={styles.offlineBadge}>
              <WifiOff size={12} color={colors.accentOrange} />
              <Text style={styles.offlineText}>Offline</Text>
            </View>
          )}
        </View>

        {loading && myBookings.length === 0 ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={colors.accentGreen} />
            <Text style={styles.centerSub}>Loading your charging history...</Text>
          </View>
        ) : error && myBookings.length === 0 ? (
          <View style={styles.centerBox}>
            <Text style={styles.emptyTitle}>Could Not Load Stats</Text>
            <Text style={styles.centerSub}>{error}</Text>
          </View>
        ) : report.totalSessions === 0 ? (
          <View style={styles.emptyCard}>
            <Zap size={42} color={colors.accentGreen} />
            <Text style={styles.emptyTitle}>No Charging Sessions Yet</Text>
            <Text style={styles.emptySub}>
              Book your first EV charging slot to unlock real CO2 savings, cost comparisons, and peak-hour insights.
            </Text>
            <Pressable
              onPress={() => router.push('/(tabs)/map')}
              style={({ pressed }) => [styles.findBtn, pressed && { opacity: 0.85 }]}
            >
              <MapPin size={16} color={colors.bgPrimary} />
              <Text style={styles.findBtnText}>Find a Station</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Totals Row */}
            <View style={styles.totalsRow}>
              <View style={styles.totalCard}>
                <Text style={styles.totalValue}>{report.totalSessions}</Text>
                <Text style={styles.totalLabel}>Sessions</Text>
              </View>
              <View style={styles.totalCard}>
                <Text style={styles.totalValue}>{report.totalKwh}</Text>
                <Text style={styles.totalLabel}>
                  kWh{report.hasEstimatedKwh ? '*' : ''}
                </Text>
              </View>
            </View>

            {/* Savings Card */}
            <View style={styles.savingsCard}>
              <View style={styles.savingsHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Heart size={16} color={colors.accentGreen} style={{ marginRight: 6 }} />
                  <Text style={styles.savingsTitle}>Your Real Impact</Text>
                </View>
              </View>
              <View style={styles.savingsRow}>
                <View style={styles.savingsItem}>
                  <Text style={styles.savingsValue}>₹{report.rupeesSavedInr.toLocaleString()}</Text>
                  <Text style={styles.savingsLabel}>Saved vs Petrol</Text>
                </View>
                <View style={styles.savingsDivider} />
                <View style={styles.savingsItem}>
                  <Text style={styles.savingsValue}>{report.co2SavedKg} kg</Text>
                  <Text style={styles.savingsLabel}>CO2 Saved</Text>
                </View>
              </View>
              {report.hasEstimatedKwh && (
                <Text style={styles.assumptionNote}>
                  *Estimated using charger power × 0.5h where actual kWh was not logged.
                </Text>
              )}
            </View>

            {/* Smart Insights */}
            {report.insights.length > 0 && (
              <View style={styles.insightsCard}>
                <View style={styles.insightsHeader}>
                  <Sparkles size={16} color={colors.accentGreen} />
                  <Text style={styles.insightsTitle}>Smart Insights</Text>
                </View>
                {report.insights.map((line, i) => (
                  <Text key={i} style={styles.insightItem}>
                    • {line}
                  </Text>
                ))}
              </View>
            )}

            {/* Charts */}
            <BarChart data={report.monthlyData} />
            <AreaChart data={report.monthlyData} />
            <PieChart data={report.networkData} />

            {/* Charging Hour Histogram */}
            <View style={styles.histCard}>
              <Text style={styles.histTitle}>Charging Hours</Text>
              <Text style={styles.histSubtitle}>Distribution by time of day</Text>
              {report.hourlyHistogram.map((bucket) => {
                const widthPct = Math.round((bucket.sessions / maxHistSessions) * 100);
                return (
                  <View key={bucket.label} style={styles.histRow}>
                    <Text style={styles.histLabel}>{bucket.label}</Text>
                    <View style={styles.histBarBg}>
                      <View
                        style={[
                          styles.histBarFill,
                          { width: `${Math.max(bucket.sessions > 0 ? 8 : 0, widthPct)}%` },
                        ]}
                      />
                    </View>
                    <Text style={styles.histCount}>{bucket.sessions}</Text>
                  </View>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgPrimary },
  scrollContent: { padding: 20, paddingBottom: 30 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  pageTitle: {
    fontFamily: fonts.sora.bold,
    fontSize: 24,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  pageSubtitle: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 14,
    color: colors.textSecondary,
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
  centerBox: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  centerSub: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  emptyCard: {
    backgroundColor: colors.cardAlt,
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 12,
  },
  emptyTitle: {
    fontFamily: fonts.sora.bold,
    fontSize: 18,
    color: colors.textPrimary,
    marginTop: 14,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySub: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  findBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.accentGreen,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 14,
  },
  findBtnText: {
    fontFamily: fonts.sora.bold,
    fontSize: 14,
    color: colors.bgPrimary,
  },
  totalsRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  totalCard: {
    flex: 1,
    backgroundColor: colors.cardAlt,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  totalValue: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 24,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  totalLabel: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  savingsCard: {
    backgroundColor: colors.cardAlt,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 4,
    borderLeftColor: colors.accentGreen,
    marginBottom: 16,
  },
  savingsHeader: { marginBottom: 14 },
  savingsTitle: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 16,
    color: colors.textPrimary,
  },
  savingsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  savingsItem: { flex: 1, alignItems: 'center' },
  savingsValue: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 20,
    color: colors.accentGreen,
    marginBottom: 4,
  },
  savingsLabel: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  savingsDivider: { width: 1, height: 40, backgroundColor: colors.border },
  assumptionNote: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 12,
  },
  insightsCard: {
    backgroundColor: colors.cardAlt,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  insightsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  insightsTitle: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  insightItem: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: 6,
  },
  histCard: {
    backgroundColor: colors.cardAlt,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  histTitle: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 16,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  histSubtitle: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 14,
  },
  histRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  histLabel: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 11,
    color: colors.textSecondary,
    width: 60,
  },
  histBarBg: {
    flex: 1,
    height: 10,
    backgroundColor: colors.border,
    borderRadius: 5,
    overflow: 'hidden',
  },
  histBarFill: {
    height: 10,
    backgroundColor: colors.accentGreen,
    borderRadius: 5,
  },
  histCount: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 12,
    color: colors.textPrimary,
    width: 22,
    textAlign: 'right',
  },
});
