import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, Pressable, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { stations, userProfile, activeSession as dummySession } from '../../data/dummyData';
import { useBookingStore } from '../../store/useBookingStore';
import StationCard from '../../components/ui/StationCard';
import FilterBottomSheet from '../../components/ui/FilterBottomSheet';

export default function DashboardScreen() {
  const router = useRouter();
  const session = useBookingStore(s => s.activeSession);
  const [filterVisible, setFilterVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('Location');

  const searchTabs = ['Location', 'Station', 'Charger'];

  const nearbyPlaces = stations.flatMap(s =>
    s.nearbyPlaces.map(p => ({ ...p, stationId: s.id }))
  ).slice(0, 8);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Top Section */}
        <View style={styles.topRow}>
          <View style={styles.vehicleCard}>
            <Text style={styles.vehicleIcon}>🚗</Text>
            <Text style={styles.vehicleName}>{userProfile.vehicle.model}</Text>
            <View style={styles.rtoPill}>
              <Text style={styles.rtoText}>{userProfile.vehicle.rto}</Text>
            </View>
            <View style={styles.batteryRow}>
              <Text style={styles.batteryIcon}>🔋</Text>
              <Text style={styles.batteryText}>{userProfile.vehicle.batteryKwh} kWh</Text>
            </View>
          </View>

          <View style={styles.profileCard}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>{userProfile.initials}</Text>
            </View>
            <Text style={styles.profileName}>{userProfile.name}</Text>
            <Text style={styles.verifiedText}>✓ Verified</Text>
          </View>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Search stations, locations..."
              placeholderTextColor={colors.textSecondary + '80'}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
          <View style={styles.searchTabRow}>
            {searchTabs.map(tab => (
              <Pressable
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={[styles.searchTab, activeTab === tab && styles.searchTabActive]}
              >
                <Text style={[styles.searchTabText, activeTab === tab && styles.searchTabTextActive]}>
                  {tab}
                </Text>
              </Pressable>
            ))}
            <Pressable
              onPress={() => setFilterVisible(true)}
              style={styles.filterBtn}
            >
              <Text style={styles.filterIcon}>⚙️</Text>
            </Pressable>
          </View>
        </View>

        {/* Quick Stats */}
        <View style={styles.quickStats}>
          <View style={styles.statCard}>
            <Text style={styles.statIcon}>⚡</Text>
            <Text style={styles.statValue}>8</Text>
            <Text style={styles.statLabel}>Nearby</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statIcon}>🔖</Text>
            <Text style={styles.statValue}>3</Text>
            <Text style={styles.statLabel}>Saved</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statIcon}>📊</Text>
            <Text style={styles.statValue}>12</Text>
            <Text style={styles.statLabel}>Sessions</Text>
          </View>
        </View>

        {/* Active Session Banner */}
        {session && (
          <Pressable
            onPress={() => router.push('/station/session')}
            style={({ pressed }) => [styles.activeBanner, pressed && { opacity: 0.8 }]}
          >
            <View style={styles.bannerLeft}>
              <View style={styles.pulsingDot} />
              <View>
                <Text style={styles.bannerTitle}>⚡ Charging Active</Text>
                <Text style={styles.bannerSubtitle}>
                  {session.stationName} · {session.estimatedMinRemaining} min left
                </Text>
              </View>
            </View>
            <View style={styles.bannerProgress}>
              <View style={[styles.bannerProgressFill, { width: `${session.soc}%` }]} />
            </View>
          </Pressable>
        )}

        {/* Nearby Stations */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Nearby Stations</Text>
          <Pressable onPress={() => router.push('/(tabs)/map')}>
            <Text style={styles.seeAll}>See All →</Text>
          </Pressable>
        </View>
        <FlatList
          data={stations}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.stationList}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <StationCard station={item} />}
        />

        {/* Explore Nearby */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Explore Nearby</Text>
        </View>
        <FlatList
          data={nearbyPlaces}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.placeList}
          keyExtractor={(item, i) => `${item.name}-${i}`}
          renderItem={({ item }) => (
            <View style={styles.placeCard}>
              <Text style={styles.placeEmoji}>{item.emoji}</Text>
              <Text style={styles.placeName} numberOfLines={1}>{item.name}</Text>
              <Text style={styles.placeDistance}>{item.distance}</Text>
              <View style={styles.placeCategoryPill}>
                <Text style={styles.placeCategoryText}>{item.category}</Text>
              </View>
            </View>
          )}
        />

        {/* Demo Mode Badge */}
        <View style={styles.demoBadge}>
          <Text style={styles.demoText}>🧪 Demo Mode</Text>
        </View>
      </ScrollView>

      <FilterBottomSheet
        visible={filterVisible}
        onClose={() => setFilterVisible(false)}
        onApply={(filters) => console.log('Filters:', filters)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  topRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 12,
  },
  vehicleCard: {
    flex: 1.2,
    backgroundColor: colors.cardAlt,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  vehicleIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  vehicleName: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 15,
    color: colors.textPrimary,
    marginBottom: 6,
  },
  rtoPill: {
    backgroundColor: colors.accentGreen + '15',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  rtoText: {
    fontFamily: fonts.jetBrains.medium,
    fontSize: 11,
    color: colors.accentGreen,
  },
  batteryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  batteryIcon: {
    fontSize: 12,
  },
  batteryText: {
    fontFamily: fonts.jetBrains.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  profileCard: {
    flex: 0.8,
    backgroundColor: colors.cardAlt,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.accentGreen + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    borderWidth: 2,
    borderColor: colors.accentGreen,
  },
  avatarText: {
    fontFamily: fonts.sora.bold,
    fontSize: 16,
    color: colors.accentGreen,
  },
  profileName: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 13,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  verifiedText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 11,
    color: colors.accentGreen,
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginTop: 20,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardAlt,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.dmSans.regular,
    fontSize: 14,
    color: colors.textPrimary,
  },
  searchTabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.cardAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchTabActive: {
    backgroundColor: colors.accentGreen + '15',
    borderColor: colors.accentGreen,
  },
  searchTabText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  searchTabTextActive: {
    color: colors.accentGreen,
  },
  filterBtn: {
    marginLeft: 'auto',
    backgroundColor: colors.accentOrange + '20',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.accentOrange + '40',
  },
  filterIcon: {
    fontSize: 16,
  },
  quickStats: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginTop: 20,
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.cardAlt,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statIcon: {
    fontSize: 18,
    marginBottom: 6,
  },
  statValue: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 20,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  statLabel: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 11,
    color: colors.textSecondary,
  },
  activeBanner: {
    marginHorizontal: 20,
    marginTop: 20,
    backgroundColor: colors.cardAlt,
    borderRadius: 14,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: colors.accentOrange,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  pulsingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.accentGreen,
  },
  bannerTitle: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  bannerSubtitle: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  bannerProgress: {
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
  },
  bannerProgressFill: {
    height: 4,
    backgroundColor: colors.accentGreen,
    borderRadius: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginTop: 28,
    marginBottom: 14,
  },
  sectionTitle: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 18,
    color: colors.textPrimary,
  },
  seeAll: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 13,
    color: colors.accentGreen,
  },
  stationList: {
    paddingLeft: 20,
    paddingRight: 8,
  },
  placeList: {
    paddingLeft: 20,
    paddingRight: 8,
  },
  placeCard: {
    backgroundColor: colors.cardAlt,
    borderRadius: 14,
    padding: 16,
    width: 140,
    marginRight: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  placeEmoji: {
    fontSize: 28,
    marginBottom: 8,
  },
  placeName: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 13,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: 4,
  },
  placeDistance: {
    fontFamily: fonts.jetBrains.regular,
    fontSize: 11,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  placeCategoryPill: {
    backgroundColor: colors.accentGreen + '12',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  placeCategoryText: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 10,
    color: colors.accentGreen,
  },
  demoBadge: {
    position: 'absolute',
    bottom: 10,
    right: 20,
    backgroundColor: colors.accentOrange,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  demoText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 11,
    color: colors.textPrimary,
  },
});
