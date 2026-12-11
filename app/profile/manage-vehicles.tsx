import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { useAuthStore } from '../../store/useAuthStore';
import { useVehicleStore } from '../../store/useVehicleStore';
import { ArrowLeft, Car, Trash2, Plus, CheckCircle } from 'lucide-react-native';

export default function ManageVehiclesScreen() {
  const router = useRouter();
  const user = useAuthStore(s => s.user);
  const saveProfile = useAuthStore(s => s.saveProfile);
  const removeVehicleStore = useVehicleStore(s => s.removeVehicle);

  const vehicles = user?.vehicles || [];
  const activeVehicleId = user?.activeVehicleId || (vehicles.length > 0 ? vehicles[0].id : undefined);

  const handleDelete = (id: string) => {
    Alert.alert('Remove Vehicle', 'Are you sure you want to remove this vehicle?', [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Remove', 
        style: 'destructive',
        onPress: async () => {
          if (!user) return;
          const newVehicles = vehicles.filter(v => v.id !== id);
          const newActiveId = activeVehicleId === id ? (newVehicles.length > 0 ? newVehicles[0].id : undefined) : activeVehicleId;
          
          const updatedProfile = {
            ...user,
            vehicles: newVehicles,
            activeVehicleId: newActiveId
          };

          try {
            await saveProfile(updatedProfile);
            removeVehicleStore(id);
          } catch (e) {
            console.error('Failed to remove vehicle:', e);
          }
        }
      }
    ]);
  };

  const handleSetActive = async (id: string) => {
    if (!user || activeVehicleId === id) return;
    const updatedProfile = { ...user, activeVehicleId: id };
    try {
      await saveProfile(updatedProfile);
    } catch (e) {
      console.error('Failed to set active vehicle:', e);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Manage Vehicles</Text>
        <Pressable onPress={() => router.push('/profile/add-vehicle')} style={styles.addBtn}>
          <Plus size={24} color={colors.accentGreen} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {vehicles.length === 0 ? (
          <View style={styles.emptyState}>
            <Car size={48} color={colors.textSecondary} style={{ marginBottom: 16 }} />
            <Text style={styles.emptyTitle}>No Vehicles Added</Text>
            <Text style={styles.emptySubtitle}>Add a vehicle to manage your charging sessions</Text>
            <Pressable 
              style={styles.addPrimaryBtn}
              onPress={() => router.push('/profile/add-vehicle')}
            >
              <Text style={styles.addPrimaryText}>Add Vehicle</Text>
            </Pressable>
          </View>
        ) : (
          vehicles.map((vehicle) => {
            const isActive = activeVehicleId === vehicle.id;
            return (
              <Pressable 
                key={vehicle.id} 
                style={[styles.vehicleCard, isActive && styles.vehicleCardActive]}
                onPress={() => handleSetActive(vehicle.id)}
              >
                <View style={styles.vehicleHeader}>
                  <View style={styles.vehicleInfo}>
                    <Text style={styles.vehicleName}>{vehicle.brand} {vehicle.model}</Text>
                    <Text style={styles.vehicleType}>{vehicle.type} • {vehicle.batteryKwh} kWh</Text>
                  </View>
                  {isActive && (
                    <View style={styles.activePill}>
                      <CheckCircle size={14} color={colors.accentGreen} style={{ marginRight: 4 }} />
                      <Text style={styles.activeText}>Active</Text>
                    </View>
                  )}
                </View>

                <View style={styles.vehicleFooter}>
                  <View style={styles.rtoBadge}>
                    <Text style={styles.rtoText}>{vehicle.rto}</Text>
                  </View>
                  <Pressable 
                    style={styles.deleteBtn}
                    onPress={() => handleDelete(vehicle.id)}
                  >
                    <Trash2 size={18} color={colors.error} />
                  </Pressable>
                </View>
              </Pressable>
            );
          })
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    padding: 4,
  },
  addBtn: {
    padding: 4,
  },
  headerTitle: {
    fontFamily: fonts.sora.bold,
    fontSize: 18,
    color: colors.textPrimary,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
    gap: 16,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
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
    marginBottom: 24,
  },
  addPrimaryBtn: {
    backgroundColor: colors.accentGreen,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 20,
  },
  addPrimaryText: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 14,
    color: colors.bgPrimary,
  },
  vehicleCard: {
    backgroundColor: colors.cardAlt,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  vehicleCardActive: {
    borderColor: colors.accentGreen,
    backgroundColor: colors.accentGreen + '05',
  },
  vehicleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  vehicleInfo: {
    flex: 1,
  },
  vehicleName: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 16,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  vehicleType: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 13,
    color: colors.textSecondary,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.accentGreen + '15',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  activeText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 12,
    color: colors.accentGreen,
  },
  vehicleFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rtoBadge: {
    backgroundColor: colors.cardSurface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rtoText: {
    fontFamily: fonts.jetBrains.medium,
    fontSize: 13,
    color: colors.textPrimary,
    letterSpacing: 1,
  },
  deleteBtn: {
    padding: 8,
    backgroundColor: colors.error + '10',
    borderRadius: 8,
  },
});
