import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { stations } from '../../data/dummyData';

const { width, height } = Dimensions.get('window');

export default function MapScreen() {
  const router = useRouter();
  const [selectedStation, setSelectedStation] = useState<typeof stations[0] | null>(null);

  // Since react-native-maps requires native builds, we show a mock map UI for Expo Go
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Search overlay */}
      <View style={styles.searchOverlay}>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <Text style={styles.searchPlaceholder}>Search charging stations...</Text>
        </View>
      </View>

      {/* Mock Map Area */}
      <View style={styles.mapArea}>
        <View style={styles.mapGrid}>
          {/* Simulated dark map with grid lines */}
          {Array.from({ length: 8 }).map((_, i) => (
            <View key={`h-${i}`} style={[styles.gridLine, { top: i * (height / 8) }]} />
          ))}
          {Array.from({ length: 6 }).map((_, i) => (
            <View key={`v-${i}`} style={[styles.gridLineV, { left: i * (width / 6) }]} />
          ))}
        </View>

        {/* Station Markers */}
        {stations.map((station, index) => {
          const positions = [
            { top: '20%', left: '70%' },
            { top: '35%', left: '25%' },
            { top: '45%', left: '60%' },
            { top: '55%', left: '40%' },
            { top: '65%', left: '20%' },
          ];
          const pos = positions[index] || positions[0];
          const isSelected = selectedStation?.id === station.id;
          const markerColor = station.status === 'Available' ? colors.accentGreen : colors.accentOrange;

          return (
            <Pressable
              key={station.id}
              onPress={() => setSelectedStation(station)}
              style={[styles.marker, { top: pos.top, left: pos.left }]}
            >
              <View style={[
                styles.markerDot,
                { backgroundColor: markerColor },
                isSelected && styles.markerDotSelected,
              ]}>
                <Text style={styles.markerIcon}>⚡</Text>
              </View>
              {isSelected && (
                <View style={styles.markerLabel}>
                  <Text style={styles.markerLabelText} numberOfLines={1}>
                    {station.name.split('—')[0]}
                  </Text>
                </View>
              )}
            </Pressable>
          );
        })}

        {/* Map label */}
        <View style={styles.mapLabel}>
          <Text style={styles.mapLabelText}>📍 Pune, Maharashtra</Text>
        </View>
      </View>

      {/* Bottom Sheet */}
      {selectedStation && (
        <View style={styles.bottomSheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetContent}>
            <View style={styles.sheetHeader}>
              <View style={styles.sheetHeaderLeft}>
                <Text style={styles.sheetName}>{selectedStation.name}</Text>
                <Text style={styles.sheetAddress}>{selectedStation.address}</Text>
              </View>
              <View style={styles.ratingBadge}>
                <Text style={styles.ratingStar}>★</Text>
                <Text style={styles.ratingValue}>{selectedStation.rating}</Text>
              </View>
            </View>

            <View style={styles.sheetMeta}>
              <View style={styles.metaItem}>
                <Text style={styles.metaIcon}>📍</Text>
                <Text style={styles.metaText}>{selectedStation.distance}</Text>
              </View>
              <View style={styles.metaItem}>
                <Text style={styles.metaIcon}>⚡</Text>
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
              onPress={() => router.push(`/station/${selectedStation.id}`)}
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
    backgroundColor: '#0D1117',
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
    fontSize: 16,
    marginRight: 10,
  },
  searchPlaceholder: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 14,
    color: colors.textSecondary,
  },
  mapArea: {
    flex: 1,
    backgroundColor: '#0D1117',
    position: 'relative',
  },
  mapGrid: {
    ...StyleSheet.absoluteFillObject,
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: colors.border + '20',
  },
  gridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: colors.border + '20',
  },
  marker: {
    position: 'absolute',
    alignItems: 'center',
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
  markerLabel: {
    backgroundColor: colors.cardSurface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 4,
    maxWidth: 120,
  },
  markerLabelText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 10,
    color: colors.textPrimary,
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
