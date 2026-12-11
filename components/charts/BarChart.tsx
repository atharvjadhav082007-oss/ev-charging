import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import type { MonthlyBucket } from '../../lib/impact';

interface BarChartProps {
  data: MonthlyBucket[];
}

export default function BarChart({ data }: BarChartProps) {
  if (!data || data.length === 0) return null;
  const maxValue = Math.max(1, ...data.map((d) => d.sessions));

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Monthly Sessions</Text>
      <View style={styles.chartArea}>
        {data.map((item, index) => {
          const height = Math.max(8, (item.sessions / maxValue) * 140);
          return (
            <View key={index} style={styles.barWrapper}>
              <Text style={styles.barValue}>{item.sessions}</Text>
              <View style={[styles.bar, { height }]} />
              <Text style={styles.barLabel}>{item.month}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.cardAlt,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  title: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 16,
    color: colors.textPrimary,
    marginBottom: 20,
  },
  chartArea: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 180,
    paddingTop: 20,
  },
  barWrapper: {
    alignItems: 'center',
    flex: 1,
  },
  bar: {
    width: 28,
    backgroundColor: colors.accentGreen,
    borderRadius: 6,
    marginBottom: 8,
  },
  barValue: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 12,
    color: colors.accentGreen,
    marginBottom: 6,
  },
  barLabel: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 11,
    color: colors.textSecondary,
  },
});
