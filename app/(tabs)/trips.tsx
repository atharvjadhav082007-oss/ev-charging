import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { bookings, stations, bookmarkedStationIds } from '../../data/dummyData';
import { useBookingStore } from '../../store/useBookingStore';
import StationCard from '../../components/ui/StationCard';

export default function TripsScreen() {
  const [activeTab, setActiveTab] = useState<'Upcoming' | 'Past' | 'Bookmarks'>('Upcoming');
  const bookmarkedIds = useBookingStore(s => s.bookmarkedIds);

  const upcomingBookings = bookings.filter(b => b.status === 'Upcoming');
  const pastBookings = bookings.filter(b => b.status === 'Completed');
  const bookmarkedStations = stations.filter(s => bookmarkedIds.includes(s.id));

  const tabs: Array<'Upcoming' | 'Past' | 'Bookmarks'> = ['Upcoming', 'Past', 'Bookmarks'];

  const renderBookingCard = (booking: typeof bookings[0]) => {
    const isPast = booking.status === 'Completed';
    const statusColor = isPast ? colors.accentGreen : colors.blue;

    return (
      <View key={booking.id} style={styles.bookingCard}>
        <View style={styles.cardHeader}>
          <View style={styles.networkDot}>
            <Text style={{ fontSize: 16 }}>⚡</Text>
          </View>
          <View style={styles.cardHeaderText}>
            <Text style={styles.stationName}>{booking.stationName}</Text>
            <Text style={styles.networkName}>{booking.network}</Text>
          </View>
          <View style={[styles.statusPill, { backgroundColor: statusColor + '20' }]}>
            <Text style={[styles.statusText, { color: statusColor }]}>{booking.status}</Text>
          </View>
        </View>

        <View style={styles.cardDetails}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>📅 Date</Text>
            <Text style={styles.detailValue}>{booking.date}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>🕐 Time</Text>
            <Text style={styles.detailValue}>{booking.timeSlot}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>🔌 Connector</Text>
            <Text style={styles.detailValue}>{booking.connector} · {booking.powerKw}kW</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>⚡ Energy</Text>
            <Text style={styles.kwhValue}>
              {isPast ? `${booking.kwhUsed} kWh` : `~${booking.estimatedKwh} kWh`}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>💰 Cost</Text>
            <Text style={styles.costValue}>₹{booking.cost}</Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.pageTitle}>My Trips</Text>

      {/* Tab Pills */}
      <View style={styles.tabRow}>
        {tabs.map(tab => (
          <Pressable
            key={tab}
            onPress={() => setActiveTab(tab)}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.listContent}>
        {activeTab === 'Upcoming' && (
          upcomingBookings.length > 0 ? (
            upcomingBookings.map(renderBookingCard)
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>📅</Text>
              <Text style={styles.emptyTitle}>No Upcoming Bookings</Text>
              <Text style={styles.emptySubtitle}>Book a charging slot to get started</Text>
            </View>
          )
        )}

        {activeTab === 'Past' && (
          pastBookings.length > 0 ? (
            pastBookings.map(renderBookingCard)
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>📊</Text>
              <Text style={styles.emptyTitle}>No Past Sessions</Text>
              <Text style={styles.emptySubtitle}>Your charging history will appear here</Text>
            </View>
          )
        )}

        {activeTab === 'Bookmarks' && (
          bookmarkedStations.length > 0 ? (
            bookmarkedStations.map(station => (
              <StationCard key={station.id} station={station} compact />
            ))
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>🔖</Text>
              <Text style={styles.emptyTitle}>No Bookmarks Yet</Text>
              <Text style={styles.emptySubtitle}>Save your favorite stations for quick access</Text>
              <View style={styles.emptyIllustration}>
                <View style={styles.emptyCard1} />
                <View style={styles.emptyCard2} />
                <View style={styles.emptyCard3} />
              </View>
            </View>
          )
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  pageTitle: {
    fontFamily: fonts.sora.bold,
    fontSize: 24,
    color: colors.textPrimary,
    paddingHorizontal: 20,
    paddingTop: 16,
    marginBottom: 16,
  },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 20,
  },
  tab: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
    backgroundColor: colors.cardAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabActive: {
    backgroundColor: colors.accentGreen,
    borderColor: colors.accentGreen,
  },
  tabText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 14,
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.bgPrimary,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  bookingCard: {
    backgroundColor: colors.cardAlt,
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  networkDot: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.accentGreen + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cardHeaderText: {
    flex: 1,
  },
  stationName: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  networkName: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  statusText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 11,
  },
  cardDetails: {
    backgroundColor: colors.cardSurface,
    borderRadius: 12,
    padding: 14,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  detailLabel: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 13,
    color: colors.textSecondary,
  },
  detailValue: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 13,
    color: colors.textPrimary,
  },
  kwhValue: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 14,
    color: colors.accentGreen,
  },
  costValue: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 16,
    color: colors.accentGreen,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 4,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 18,
    color: colors.textPrimary,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  emptyIllustration: {
    marginTop: 30,
    alignItems: 'center',
  },
  emptyCard1: {
    width: 200,
    height: 60,
    backgroundColor: colors.cardAlt,
    borderRadius: 12,
    opacity: 0.3,
    marginBottom: 8,
  },
  emptyCard2: {
    width: 180,
    height: 60,
    backgroundColor: colors.cardAlt,
    borderRadius: 12,
    opacity: 0.2,
    marginBottom: 8,
  },
  emptyCard3: {
    width: 160,
    height: 60,
    backgroundColor: colors.cardAlt,
    borderRadius: 12,
    opacity: 0.1,
  },
});
