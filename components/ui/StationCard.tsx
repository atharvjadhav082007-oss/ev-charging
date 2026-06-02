import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import type { Station } from '../../data/dummyData';

interface StationCardProps {
  station: Station;
  compact?: boolean;
}

export default function StationCard({ station, compact = false }: StationCardProps) {
  const router = useRouter();
  const totalAvailable = station.connectors.reduce((sum, c) => sum + c.available, 0);
  const totalConnectors = station.connectors.reduce((sum, c) => sum + c.count, 0);

  const handlePress = () => {
    router.push(`/station/${station.id}`);
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.container,
        compact && styles.compactContainer,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.header}>
        <View style={[styles.networkBadge, { backgroundColor: station.networkColor + '20' }]}>
          <View style={[styles.networkDot, { backgroundColor: station.networkColor }]} />
          <Text style={[styles.networkText, { color: station.networkColor }]}>
            {station.network}
          </Text>
        </View>
        <View style={[
          styles.statusPill,
          { backgroundColor: station.status === 'Available' ? colors.accentGreen + '20' : colors.accentOrange + '20' },
        ]}>
          <View style={[
            styles.statusDot,
            { backgroundColor: station.status === 'Available' ? colors.accentGreen : colors.accentOrange },
          ]} />
          <Text style={[
            styles.statusText,
            { color: station.status === 'Available' ? colors.accentGreen : colors.accentOrange },
          ]}>
            {station.status}
          </Text>
        </View>
      </View>

      <Text style={styles.name} numberOfLines={1}>{station.name}</Text>
      <Text style={styles.address} numberOfLines={1}>{station.address}</Text>

      {!compact && (
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Text style={styles.infoIcon}>⚡</Text>
            <Text style={styles.infoText}>
              {totalAvailable}/{totalConnectors} available
            </Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoIcon}>📍</Text>
            <Text style={styles.infoText}>{station.distance}</Text>
          </View>
        </View>
      )}

      <View style={styles.footer}>
        <View style={styles.priceTag}>
          <Text style={styles.priceSymbol}>₹</Text>
          <Text style={styles.priceValue}>{station.pricePerKwh}</Text>
          <Text style={styles.priceUnit}>/kWh</Text>
        </View>
        <View style={styles.ratingTag}>
          <Text style={styles.ratingStar}>★</Text>
          <Text style={styles.ratingValue}>{station.rating}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.cardAlt,
    borderRadius: 16,
    padding: 16,
    width: 260,
    marginRight: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  compactContainer: {
    width: '100%',
    marginRight: 0,
    marginBottom: 12,
  },
  pressed: {
    opacity: 0.7,
    transform: [{ scale: 0.96 }],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  networkBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
  },
  networkDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  networkText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 11,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 4,
  },
  statusText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 11,
  },
  name: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 15,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  address: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 12,
    gap: 16,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoIcon: {
    fontSize: 12,
    marginRight: 4,
  },
  infoText: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceTag: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  priceSymbol: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 14,
    color: colors.accentGreen,
  },
  priceValue: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 18,
    color: colors.accentGreen,
  },
  priceUnit: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 11,
    color: colors.textSecondary,
    marginLeft: 2,
  },
  ratingTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardSurface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  ratingStar: {
    fontSize: 12,
    color: '#FFD700',
    marginRight: 4,
  },
  ratingValue: {
    fontFamily: fonts.jetBrains.medium,
    fontSize: 13,
    color: colors.textPrimary,
  },
});
