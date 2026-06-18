import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Pressable, ScrollView, TextInput, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { vehicleBrands, brandChips, UserProfile } from '../../data/dummyData';
import { useVehicleStore } from '../../store/useVehicleStore';
import { useAuthStore } from '../../store/useAuthStore';

export default function OnboardingDetailsScreen() {
  const router = useRouter();
  const selectedType = useVehicleStore(s => s.selectedType);
  const addVehicle = useVehicleStore(s => s.addVehicle);
  const login = useAuthStore(s => s.login);
  const phoneNumber = useAuthStore(s => s.phoneNumber);
  const storeUser = useAuthStore(s => s.user);
  const authProvider = useAuthStore(s => s.authProvider);
  const saveProfile = useAuthStore(s => s.saveProfile);

  // Pre-populate name/email from Google profile if available
  const [name, setName] = useState(storeUser?.name || '');
  const [email, setEmail] = useState(storeUser?.email || '');
  const [emailError, setEmailError] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [selectedBattery, setSelectedBattery] = useState(0);
  const [rto, setRto] = useState('');
  const [rtoError, setRtoError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const brandData = vehicleBrands.find(b => b.name === selectedBrand);
  const models = brandData?.models || [];

  const validateEmail = (text: string) => {
    setEmail(text);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (text.trim().length > 0 && !emailRegex.test(text.trim())) {
      setEmailError('Invalid email format');
    } else {
      setEmailError('');
    }
  };

  const validateRto = (text: string) => {
    const formatted = text.toUpperCase();
    setRto(formatted);
    // RTO format: 2 letters + 2 digits + 2 letters + 4 digits (e.g., MH12AB1234)
    const rtoRegex = /^[A-Z]{2}\d{2}[A-Z]{1,2}\d{4}$/;
    if (formatted.length > 0 && formatted.length >= 9) {
      if (!rtoRegex.test(formatted)) {
        setRtoError('Format: MH12AB1234');
      } else {
        setRtoError('');
      }
    } else {
      setRtoError('');
    }
  };

  const isValid = name.trim().length > 0 && email.trim().length > 0 && !emailError && selectedBrand && selectedModel && rto.length >= 9 && !rtoError;

  const handleSave = async () => {
    if (!isValid || isSaving) return;
    setIsSaving(true);
    try {
      const initials = name.trim().split(/\s+/).map(n => n[0]).join('').toUpperCase().slice(0, 2);
      const vehicleId = `veh-${Date.now()}`;
      const profile: UserProfile = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phoneNumber || '+91 98765 43210',
        verified: true,
        initials: initials || 'U',
        authProvider: authProvider as 'google' | 'phone' || 'phone',
        photoURL: storeUser?.photoURL || null,
        onboardingComplete: true,
        vehicles: [{
          id: vehicleId,
          type: selectedType || 'Car',
          brand: selectedBrand,
          model: selectedModel,
          rto,
          batteryKwh: selectedBattery,
        }],
        activeVehicleId: vehicleId,
        stats: {
          sessions: 0,
          kwhTotal: 0,
          savings: 0,
        }
      };
      
      await saveProfile(profile);
      addVehicle(profile.vehicles[0]);
      login(profile.phone, useAuthStore.getState().firebaseUid, profile.authProvider);
      router.replace('/(tabs)');
    } catch (error: any) {
      console.error(error);
      Alert.alert('Error', error.message || 'Failed to save profile. Please check your internet connection.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.progressRow}>
          <View style={styles.dot} />
          <View style={[styles.dot, styles.dotActive]} />
          <View style={styles.dot} />
        </View>

        <Text style={styles.title}>Vehicle Details</Text>
        <Text style={styles.subtitle}>Select your brand and model</Text>

        {/* Personal Details */}
        <Text style={styles.sectionLabel}>Personal Info</Text>
        <TextInput
          style={styles.textInput}
          placeholder="Full Name"
          placeholderTextColor={colors.textSecondary + '60'}
          value={name}
          onChangeText={setName}
        />
        <TextInput
          style={[styles.textInput, emailError ? styles.rtoInputError : null]}
          placeholder="Email Address"
          placeholderTextColor={colors.textSecondary + '60'}
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={validateEmail}
        />
        {emailError ? (
          <Text style={[styles.errorText, { marginTop: -4, marginBottom: 12 }]}>{emailError}</Text>
        ) : null}

        {/* Brand Chips */}
        <Text style={styles.sectionLabel}>Brand</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          <View style={styles.chipRow}>
            {brandChips.map((brand) => {
              const isSelected = selectedBrand === brand;
              return (
                <Pressable
                  key={brand}
                  onPress={() => {
                    setSelectedBrand(brand);
                    setSelectedModel('');
                  }}
                  style={[styles.chip, isSelected && styles.chipSelected]}
                >
                  <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                    {brand}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        {/* Models */}
        {models.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>Model</Text>
            <View style={styles.modelList}>
              {models.map((model) => {
                const isSelected = selectedModel === model.name;
                return (
                  <Pressable
                    key={model.name}
                    onPress={() => {
                      setSelectedModel(model.name);
                      setSelectedBattery(model.batteryKwh);
                    }}
                    style={({ pressed }) => [
                      styles.modelCard,
                      isSelected && styles.modelCardSelected,
                      pressed && styles.cardPressed,
                    ]}
                  >
                    <View style={styles.modelInfo}>
                      <Text style={[styles.modelName, isSelected && styles.modelNameSelected]}>
                        {model.name}
                      </Text>
                      <View style={styles.batteryBadge}>
                        <Text style={styles.batteryText}>🔋 {model.batteryKwh} kWh</Text>
                      </View>
                    </View>
                    {isSelected && (
                      <View style={styles.radioSelected}>
                        <View style={styles.radioInner} />
                      </View>
                    )}
                    {!isSelected && <View style={styles.radioEmpty} />}
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        {/* RTO Number */}
        <Text style={styles.sectionLabel}>Vehicle Registration No.</Text>
        <TextInput
          style={[styles.rtoInput, rtoError ? styles.rtoInputError : null]}
          placeholder="MH12AB1234"
          placeholderTextColor={colors.textSecondary + '60'}
          value={rto}
          onChangeText={validateRto}
          autoCapitalize="characters"
          maxLength={12}
        />
        {rtoError ? (
          <Text style={styles.errorText}>{rtoError}</Text>
        ) : null}
      </ScrollView>

      <View style={styles.bottomBar}>
        <Pressable
          onPress={handleSave}
          disabled={!isValid || isSaving}
          style={({ pressed }) => [
            styles.saveBtn,
            (!isValid || isSaving) && styles.saveBtnDisabled,
            pressed && isValid && !isSaving ? styles.btnPressed : null,
          ]}
        >
          <Text style={styles.saveBtnText}>
            {isSaving ? 'Saving...' : 'Save Vehicle & Enter App →'}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  content: {
    padding: 24,
    paddingBottom: 120,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 32,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.border,
  },
  dotActive: {
    backgroundColor: colors.accentGreen,
    width: 28,
    borderRadius: 5,
  },
  title: {
    fontFamily: fonts.sora.bold,
    fontSize: 24,
    color: colors.textPrimary,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 15,
    color: colors.textSecondary,
    marginBottom: 28,
  },
  sectionLabel: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 12,
    marginTop: 20,
  },
  chipScroll: {
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 10,
  },
  chip: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
    backgroundColor: colors.cardAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipSelected: {
    backgroundColor: colors.accentGreen,
    borderColor: colors.accentGreen,
  },
  chipText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 14,
    color: colors.textSecondary,
  },
  chipTextSelected: {
    color: colors.bgPrimary,
  },
  modelList: {
    gap: 10,
  },
  modelCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.cardAlt,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  modelCardSelected: {
    borderColor: colors.accentGreen,
    backgroundColor: colors.accentGreen + '08',
  },
  cardPressed: {
    transform: [{ scale: 0.97 }],
  },
  modelInfo: {
    gap: 6,
  },
  modelName: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  modelNameSelected: {
    color: colors.accentGreen,
  },
  batteryBadge: {
    backgroundColor: colors.accentGreen + '15',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  batteryText: {
    fontFamily: fonts.jetBrains.medium,
    fontSize: 12,
    color: colors.accentGreen,
  },
  radioEmpty: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.border,
  },
  radioSelected: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.accentGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.accentGreen,
  },
  rtoInput: {
    backgroundColor: colors.cardAlt,
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 16,
    fontFamily: fonts.jetBrains.medium,
    fontSize: 17,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
    letterSpacing: 2,
  },
  rtoInputError: {
    borderColor: colors.error,
  },
  errorText: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.error,
    marginTop: 6,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 24,
    backgroundColor: colors.bgPrimary,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  saveBtn: {
    backgroundColor: colors.accentGreen,
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: 'center',
  },
  saveBtnDisabled: {
    opacity: 0.4,
  },
  btnPressed: {
    transform: [{ scale: 0.96 }],
  },
  saveBtnText: {
    fontFamily: fonts.sora.bold,
    fontSize: 16,
    color: colors.bgPrimary,
  },
  textInput: {
    backgroundColor: colors.cardAlt,
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 16,
    fontFamily: fonts.dmSans.medium,
    fontSize: 16,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
});
