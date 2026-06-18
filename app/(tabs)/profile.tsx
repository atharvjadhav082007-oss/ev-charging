import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { userProfile as fallbackUserProfile } from '../../data/dummyData';
import { useAuthStore } from '../../store/useAuthStore';
import { signOut } from '../../firebase/auth';
import { Bell, CreditCard, Car, HelpCircle, LogOut, ChevronRight } from 'lucide-react-native';

export default function ProfileScreen() {
  const router = useRouter();
  const logout = useAuthStore(s => s.logout);
  const storeUser = useAuthStore(s => s.user);
  const userProfile = storeUser || fallbackUserProfile;
  const vehicles = userProfile.vehicles || [];
  const activeVehicleId = userProfile.activeVehicleId || (vehicles.length > 0 ? vehicles[0].id : null);
  const activeVehicle = vehicles.find(v => v.id === activeVehicleId) || vehicles[0];

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const handleLogout = async () => {
    if (Platform.OS === 'web') {
      const confirmLogout = window.confirm('Are you sure you want to logout?');
      if (confirmLogout) {
        await signOut();
        logout();
        router.replace('/(auth)/login');
      }
      return;
    }

    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          logout();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  const settingsItems = [
    { icon: <Bell size={20} color={colors.textPrimary} />, label: 'Notifications', isToggle: true },
    { icon: <CreditCard size={20} color={colors.textPrimary} />, label: 'Payment Methods', isToggle: false },
    { icon: <Car size={20} color={colors.textPrimary} />, label: 'Manage Vehicles', isToggle: false },
    { icon: <HelpCircle size={20} color={colors.textPrimary} />, label: 'Help & Support', isToggle: false },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{userProfile.initials}</Text>
          </View>
          <Text style={styles.profileName}>{userProfile.name}</Text>
          <Text style={styles.profileEmail}>{userProfile.email}</Text>
          <View style={styles.badgeRow}>
            <View style={styles.verifiedBadge}>
              <Text style={styles.verifiedText}>✓ Verified</Text>
            </View>
            {userProfile.authProvider && (
              <View style={[styles.providerBadge, {
                backgroundColor: userProfile.authProvider === 'google' ? '#4285F4' + '20' : colors.accentOrange + '20',
              }]}>
                <Text style={[styles.providerText, {
                  color: userProfile.authProvider === 'google' ? '#4285F4' : colors.accentOrange,
                }]}>
                  {userProfile.authProvider === 'google' ? 'G Google' : '📱 Phone'}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Vehicle Card */}
        {activeVehicle && (
          <View style={styles.vehicleCard}>
            <View style={styles.vehicleHeader}>
              <Car size={24} color={colors.textPrimary} style={{ marginRight: 12 }} />
              <View style={styles.vehicleInfo}>
                <Text style={styles.vehicleModel}>{activeVehicle.brand} {activeVehicle.model}</Text>
                <Text style={styles.vehicleRto}>{activeVehicle.rto}</Text>
              </View>
              <View style={styles.activePill}>
                <Text style={styles.activeText}>Active</Text>
              </View>
            </View>
            <View style={styles.vehicleMeta}>
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>Battery</Text>
                <Text style={styles.metaValue}>{activeVehicle.batteryKwh} kWh</Text>
              </View>
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>Type</Text>
                <Text style={styles.metaValue}>{activeVehicle.type}</Text>
              </View>
            </View>
          </View>
        )}

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{userProfile.stats.sessions}</Text>
            <Text style={styles.statLabel}>Sessions</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{userProfile.stats.kwhTotal}</Text>
            <Text style={styles.statLabel}>kWh</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValueGreen}>₹{userProfile.stats.savings.toLocaleString()}</Text>
            <Text style={styles.statLabel}>Saved</Text>
          </View>
        </View>

        {/* Settings */}
        <View style={styles.settingsSection}>
          {settingsItems.map((item, index) => (
            <Pressable
              key={item.label}
              style={({ pressed }) => [
                styles.settingsItem,
                pressed && styles.settingsItemPressed,
                index === settingsItems.length - 1 && styles.settingsItemLast,
              ]}
              onPress={() => {
                if (item.isToggle) {
                  setNotificationsEnabled(!notificationsEnabled);
                } else if (item.label === 'Manage Vehicles') {
                  router.push('/profile/manage-vehicles');
                } else if (item.label === 'Payment Methods') {
                  router.push('/profile/payment-methods');
                }
              }}
            >
              <View style={styles.settingsLeft}>
                <View style={styles.settingsIconWrapper}>{item.icon}</View>
                <Text style={styles.settingsLabel}>{item.label}</Text>
              </View>
              {item.isToggle ? (
                <View style={[styles.toggle, notificationsEnabled && styles.toggleActive]}>
                  <View style={[styles.toggleKnob, notificationsEnabled && styles.toggleKnobActive]} />
                </View>
              ) : (
                <ChevronRight size={20} color={colors.textSecondary} />
              )}
            </Pressable>
          ))}

          {/* Logout */}
          <Pressable
            style={({ pressed }) => [styles.logoutItem, pressed && styles.settingsItemPressed]}
            onPress={handleLogout}
          >
            <View style={styles.settingsLeft}>
              <View style={styles.settingsIconWrapper}><LogOut size={20} color={colors.error} /></View>
              <Text style={styles.logoutText}>Logout</Text>
            </View>
            <ChevronRight size={20} color={colors.error} />
          </Pressable>
        </View>

        <Text style={styles.version}>ChargeGo v1.0.0 · Demo Mode</Text>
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
  profileHeader: {
    alignItems: 'center',
    marginBottom: 24,
    paddingTop: 8,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.accentGreen + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    borderWidth: 3,
    borderColor: colors.accentGreen,
  },
  avatarText: {
    fontFamily: fonts.sora.bold,
    fontSize: 28,
    color: colors.accentGreen,
  },
  profileName: {
    fontFamily: fonts.sora.bold,
    fontSize: 22,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  profileEmail: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 10,
  },
  verifiedBadge: {
    backgroundColor: colors.accentGreen + '15',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  verifiedText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 13,
    color: colors.accentGreen,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  providerBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  providerText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 13,
  },
  vehicleCard: {
    backgroundColor: colors.cardAlt,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  vehicleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  vehicleIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  vehicleInfo: {
    flex: 1,
  },
  vehicleModel: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  vehicleRto: {
    fontFamily: fonts.jetBrains.medium,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  activePill: {
    backgroundColor: colors.accentGreen + '20',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
  },
  activeText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 12,
    color: colors.accentGreen,
  },
  vehicleMeta: {
    flexDirection: 'row',
    gap: 20,
    backgroundColor: colors.cardSurface,
    borderRadius: 12,
    padding: 12,
  },
  metaItem: {
    flex: 1,
  },
  metaLabel: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 11,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  metaValue: {
    fontFamily: fonts.jetBrains.medium,
    fontSize: 13,
    color: colors.textPrimary,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.cardAlt,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statValue: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 22,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  statValueGreen: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 20,
    color: colors.accentGreen,
    marginBottom: 4,
  },
  statLabel: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 11,
    color: colors.textSecondary,
  },
  settingsSection: {
    backgroundColor: colors.cardAlt,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 20,
  },
  settingsItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  settingsItemLast: {
    borderBottomWidth: 0,
  },
  settingsItemPressed: {
    backgroundColor: colors.cardSurface,
  },
  settingsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  settingsIconWrapper: {
    width: 24,
    alignItems: 'center',
  },
  settingsLabel: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 15,
    color: colors.textPrimary,
  },
  toggle: {
    width: 48,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.border,
    justifyContent: 'center',
    padding: 3,
  },
  toggleActive: {
    backgroundColor: colors.accentGreen,
  },
  toggleKnob: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.textPrimary,
  },
  toggleKnobActive: {
    alignSelf: 'flex-end',
  },
  logoutItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  logoutText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 15,
    color: colors.error,
  },
  version: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary + '60',
    textAlign: 'center',
  },
});
