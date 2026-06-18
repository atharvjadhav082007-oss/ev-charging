import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, FlatList, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { stations } from '../../data/dummyData';
import { useBookingStore } from '../../store/useBookingStore';
import { useAuthStore } from '../../store/useAuthStore';
import { cancelBooking } from '../../firebase/bookings';
import { Zap, Calendar, Clock, PlugZap, BatteryCharging, IndianRupee, BarChart3, XCircle } from 'lucide-react-native';

export default function TripsScreen() {
  const [activeTab, setActiveTab] = useState<'Upcoming' | 'Past'>('Upcoming');
  const globalBookings = useBookingStore(s => s.bookings);
  const user = useAuthStore(s => s.user);
  const firebaseUid = useAuthStore(s => s.firebaseUid);

  // Filter global bookings to only show the logged-in user's bookings (or anonymous if not logged in)
  const currentUserId = firebaseUid || 'anonymous';
  const myBookings = globalBookings.filter(b => b.userId === currentUserId);

  const upcomingBookings = myBookings.filter(b => b.status === 'Upcoming');
  const pastBookings = myBookings.filter(b => b.status === 'Completed' || b.status === 'Cancelled');

  const tabs: Array<'Upcoming' | 'Past'> = ['Upcoming', 'Past'];

  const handleCancel = (bookingId: string) => {
    Alert.alert(
      "Cancel Booking",
      "Are you sure you want to cancel this booking? Your refund will be credited in 3 working days.",
      [
        { text: "No", style: "cancel" },
        { 
          text: "Yes, Cancel", 
          style: "destructive",
          onPress: async () => {
            const success = await cancelBooking(bookingId);
            if (!success) {
              Alert.alert("Error", "Could not cancel booking at this time.");
            }
          }
        }
      ]
    );
  };

  const renderBookingCard = (booking: any) => {
    const isPast = booking.status === 'Completed' || booking.status === 'Cancelled';
    const statusColor = booking.status === 'Cancelled' ? colors.error : (isPast ? colors.accentGreen : colors.blue);

    return (
      <View key={booking.id} style={styles.bookingCard}>
        <View style={styles.cardHeader}>
          <View style={styles.networkDot}>
            <Zap size={20} color={statusColor} />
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
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Calendar size={14} color={colors.textSecondary} style={{ marginRight: 6 }} />
              <Text style={styles.detailLabel}>Date</Text>
            </View>
            <Text style={styles.detailValue}>{booking.date}</Text>
          </View>
          <View style={styles.detailRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Clock size={14} color={colors.textSecondary} style={{ marginRight: 6 }} />
              <Text style={styles.detailLabel}>Time</Text>
            </View>
            <Text style={styles.detailValue}>{booking.timeSlot}</Text>
          </View>
          <View style={styles.detailRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <PlugZap size={14} color={colors.textSecondary} style={{ marginRight: 6 }} />
              <Text style={styles.detailLabel}>Connector</Text>
            </View>
            <Text style={styles.detailValue}>{booking.connector} · {booking.powerKw}kW</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.detailRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <BatteryCharging size={14} color={colors.textSecondary} style={{ marginRight: 6 }} />
              <Text style={styles.detailLabel}>Energy</Text>
            </View>
            <Text style={styles.kwhValue}>
              {isPast ? `${booking.kwhUsed} kWh` : `~${booking.estimatedKwh} kWh`}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <IndianRupee size={14} color={colors.textSecondary} style={{ marginRight: 6 }} />
              <Text style={styles.detailLabel}>Cost</Text>
            </View>
            <Text style={styles.costValue}>₹{booking.cost}</Text>
          </View>
        </View>

        {!isPast && (
          <Pressable 
            style={styles.cancelButton}
            onPress={() => handleCancel(booking.id)}
          >
            <XCircle size={16} color={colors.error} style={{ marginRight: 8 }} />
            <Text style={styles.cancelButtonText}>Cancel Booking</Text>
          </Pressable>
        )}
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
              <Calendar size={48} color={colors.textSecondary} style={{ marginBottom: 16 }} />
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
              <BarChart3 size={48} color={colors.textSecondary} style={{ marginBottom: 16 }} />
              <Text style={styles.emptyTitle}>No Past Sessions</Text>
              <Text style={styles.emptySubtitle}>Your charging history will appear here</Text>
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
    // Replaced with vector icon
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
  cancelButton: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  cancelButtonText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 14,
    color: colors.error,
  },
});
