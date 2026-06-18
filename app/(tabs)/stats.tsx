import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { savingsData, heatmapData, heatmapDays, heatmapTimes } from '../../data/dummyData';
import { Heart, TreePine } from 'lucide-react-native';
import BarChart from '../../components/charts/BarChart';
import AreaChart from '../../components/charts/AreaChart';
import PieChart from '../../components/charts/PieChart';

export default function StatsScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <Text style={styles.pageTitle}>Your EV Journey</Text>
        <Text style={styles.pageSubtitle}>Track your charging patterns & savings</Text>

        {/* Monthly Sessions */}
        <BarChart />

        {/* kWh Trend */}
        <AreaChart />

        {/* Network Usage */}
        <PieChart />

        {/* Savings Card */}
        <View style={styles.savingsCard}>
          <View style={styles.savingsHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Heart size={16} color={colors.accentGreen} style={{ marginRight: 6 }} />
              <Text style={styles.savingsTitle}>Your Impact</Text>
            </View>
          </View>
          <View style={styles.savingsRow}>
            <View style={styles.savingsItem}>
              <Text style={styles.savingsValue}>₹{savingsData.rupeesSaved.toLocaleString()}</Text>
              <Text style={styles.savingsLabel}>Saved vs Petrol</Text>
            </View>
            <View style={styles.savingsDivider} />
            <View style={styles.savingsItem}>
              <Text style={styles.savingsValue}>{savingsData.co2Saved} kg</Text>
              <Text style={styles.savingsLabel}>CO₂ Saved</Text>
            </View>
            <View style={styles.savingsDivider} />
            <View style={styles.savingsItem}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                <TreePine size={20} color={colors.accentGreen} style={{ marginRight: 6 }} />
                <Text style={styles.savingsValue}>{savingsData.treesEquivalent}</Text>
              </View>
              <Text style={styles.savingsLabel}>Trees Equiv.</Text>
            </View>
          </View>
        </View>

        {/* Heatmap */}
        <View style={styles.heatmapCard}>
          <Text style={styles.heatmapTitle}>Charging Pattern</Text>
          <Text style={styles.heatmapSubtitle}>When do you charge most?</Text>

          <View style={styles.heatmapGrid}>
            {/* Day labels */}
            <View style={styles.heatmapDayRow}>
              <View style={styles.heatmapCorner} />
              {heatmapDays.map(day => (
                <View key={day} style={styles.heatmapDayCell}>
                  <Text style={styles.heatmapDayText}>{day}</Text>
                </View>
              ))}
            </View>

            {/* Heatmap rows */}
            {heatmapData.map((row, rowIdx) => (
              <View key={rowIdx} style={styles.heatmapRow}>
                <View style={styles.heatmapTimeLabel}>
                  <Text style={styles.heatmapTimeText}>{heatmapTimes[rowIdx]}</Text>
                </View>
                {row.map((value, colIdx) => (
                  <View
                    key={colIdx}
                    style={[
                      styles.heatmapCell,
                      { opacity: Math.max(0.15, value) },
                      { backgroundColor: colors.accentGreen },
                    ]}
                  />
                ))}
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 30,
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
    marginBottom: 24,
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
  savingsHeader: {
    marginBottom: 16,
  },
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
  savingsItem: {
    flex: 1,
    alignItems: 'center',
  },
  savingsValue: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 18,
    color: colors.accentGreen,
    marginBottom: 4,
  },
  savingsLabel: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  savingsDivider: {
    width: 1,
    height: 40,
    backgroundColor: colors.border,
  },
  heatmapCard: {
    backgroundColor: colors.cardAlt,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  heatmapTitle: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 16,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  heatmapSubtitle: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  heatmapGrid: {
    gap: 4,
  },
  heatmapDayRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  heatmapCorner: {
    width: 56,
  },
  heatmapDayCell: {
    flex: 1,
    alignItems: 'center',
  },
  heatmapDayText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 10,
    color: colors.textSecondary,
  },
  heatmapRow: {
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
  },
  heatmapTimeLabel: {
    width: 52,
  },
  heatmapTimeText: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 9,
    color: colors.textSecondary,
  },
  heatmapCell: {
    flex: 1,
    height: 28,
    borderRadius: 4,
  },
});
