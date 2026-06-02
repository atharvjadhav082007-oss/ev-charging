import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';

interface ConnectorBadgeProps {
  type: string;
  powerKw: number;
  available: number;
  count: number;
  status: 'Available' | 'Charging' | 'Faulted';
}

export default function ConnectorBadge({ type, powerKw, available, count, status }: ConnectorBadgeProps) {
  const statusColor = status === 'Available' ? colors.accentGreen :
    status === 'Charging' ? colors.accentOrange : colors.error;

  return (
    <View style={styles.container}>
      <View style={styles.left}>
        <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
        <View>
          <Text style={styles.type}>{type}</Text>
          <Text style={styles.power}>{powerKw} kW</Text>
        </View>
      </View>
      <View style={styles.right}>
        <Text style={[styles.countText, { color: statusColor }]}>
          {available}/{count}
        </Text>
        <Text style={styles.statusLabel}>{status}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.cardAlt,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  type: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  power: {
    fontFamily: fonts.jetBrains.regular,
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  right: {
    alignItems: 'flex-end',
  },
  countText: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 16,
  },
  statusLabel: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
