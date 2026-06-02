import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';

interface BookingSummaryProps {
  stationName: string;
  date: string;
  time: string;
  connector: string;
  duration: string;
  estimatedKwh: number;
  estimatedCost: number;
}

export default function BookingSummary({
  stationName,
  date,
  time,
  connector,
  duration,
  estimatedKwh,
  estimatedCost,
}: BookingSummaryProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Booking Summary</Text>

      <View style={styles.row}>
        <Text style={styles.label}>Station</Text>
        <Text style={styles.value} numberOfLines={1}>{stationName}</Text>
      </View>

      <View style={styles.divider} />

      <View style={styles.row}>
        <Text style={styles.label}>Date & Time</Text>
        <Text style={styles.value}>{date} · {time}</Text>
      </View>

      <View style={styles.divider} />

      <View style={styles.row}>
        <Text style={styles.label}>Connector</Text>
        <Text style={styles.value}>{connector}</Text>
      </View>

      <View style={styles.divider} />

      <View style={styles.row}>
        <Text style={styles.label}>Duration</Text>
        <Text style={styles.value}>{duration}</Text>
      </View>

      <View style={styles.divider} />

      <View style={styles.row}>
        <Text style={styles.label}>Est. Energy</Text>
        <Text style={styles.valueGreen}>{estimatedKwh} kWh</Text>
      </View>

      <View style={styles.divider} />

      <View style={styles.row}>
        <Text style={styles.label}>Est. Cost</Text>
        <Text style={styles.costValue}>₹{estimatedCost}</Text>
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
  },
  title: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 16,
    color: colors.textPrimary,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  label: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 13,
    color: colors.textSecondary,
  },
  value: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 13,
    color: colors.textPrimary,
    maxWidth: '60%',
    textAlign: 'right',
  },
  valueGreen: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 14,
    color: colors.accentGreen,
  },
  costValue: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 18,
    color: colors.accentGreen,
  },
});
