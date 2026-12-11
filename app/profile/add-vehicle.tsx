import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Pressable, ScrollView, TextInput, Alert, Image
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { vehicleBrands, brandChips, Vehicle } from '../../data/dummyData';
import { vehicleDatabase, getVehicleSpecs } from '../../data/vehicleDatabase';
import { useVehicleStore } from '../../store/useVehicleStore';
import { useAuthStore } from '../../store/useAuthStore';
import { ArrowLeft } from 'lucide-react-native';
import Dropdown from '../../components/ui/Dropdown';

export default function AddVehicleScreen() {
  const router = useRouter();
  const selectedType = useVehicleStore(s => s.selectedType);
  const addVehicle = useVehicleStore(s => s.addVehicle);
  const saveProfile = useAuthStore(s => s.saveProfile);
  const user = useAuthStore(s => s.user);

  const [selectedBrand, setSelectedBrand] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [selectedBattery, setSelectedBattery] = useState(0);
  const [rto, setRto] = useState('');
  const [rtoError, setRtoError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [step, setStep] = useState(1);

  const vehicleTypesData = [
    { id: 'Bike', label: 'Bike', image: require('../../assets/images/bike.png') },
    { id: 'Scooty', label: 'Scooty', image: require('../../assets/images/scooty.png') },
    { id: 'Car', label: 'Car', image: require('../../assets/images/car.png') },
    { id: 'E-Rickshaw', label: 'E-Rickshaw', image: require('../../assets/images/erickshaw.png') },
  ];
  const [localType, setLocalType] = useState('Car');

  const typeData = vehicleDatabase[localType] || {};
  const brands = Object.keys(typeData);
  const models = selectedBrand && typeData[selectedBrand] ? typeData[selectedBrand] : [];

  const validateRto = (text: string) => {
    const formatted = text.toUpperCase();
    setRto(formatted);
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

  const isValid = selectedBrand && selectedModel && rto.length >= 9 && !rtoError;

  const handleSave = async () => {
    if (!isValid || isSaving || !user) return;
    setIsSaving(true);
    try {
      const newVehicle: Vehicle = {
        id: `veh-${Date.now()}`,
        type: localType,
        brand: selectedBrand,
        model: selectedModel,
        rto,
        batteryKwh: selectedBattery,
      };
      
      const updatedProfile = {
        ...user,
        vehicles: [...(user.vehicles || []), newVehicle]
      };
      
      await saveProfile(updatedProfile);
      addVehicle(newVehicle);
      
      Alert.alert('Success', 'Vehicle added successfully!', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error: any) {
      console.error(error);
      Alert.alert('Error', error.message || 'Failed to save vehicle.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable 
          onPress={() => {
            if (step === 2) setStep(1);
            else router.back();
          }} 
          style={styles.backBtn}
        >
          <ArrowLeft size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Add New Vehicle</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        {step === 1 ? (
          <>
            <Text style={styles.sectionLabel}>Vehicle Type</Text>
            <View style={styles.typeGrid}>
          {vehicleTypesData.map((item) => {
            const isSelected = localType === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setLocalType(item.id)}
                style={({ pressed }) => [
                  styles.typeTile,
                  isSelected && styles.typeTileSelected,
                  pressed && styles.cardPressed,
                ]}
              >
                <Image source={item.image} style={styles.typeImage} resizeMode="contain" />
                <Text style={[styles.typeLabel, isSelected && styles.typeLabelSelected]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
          </View>
        </>
        ) : (
          <>
            <Dropdown
              label="Brand"
              value={selectedBrand}
              options={brands}
              placeholder="Select Brand"
              onSelect={(val) => {
                setSelectedBrand(val);
                setSelectedModel('');
              }}
            />

            <Dropdown
              label="Model"
              value={selectedModel}
              options={models}
              placeholder="Select Model"
              onSelect={(val) => {
                setSelectedModel(val);
                const specs = getVehicleSpecs(localType, selectedBrand, val);
                setSelectedBattery(specs.batteryKwh);
              }}
            />

        {/* RTO Number */}
        <Text style={styles.sectionLabel}>Registration No.</Text>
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
        </>
        )}
      </ScrollView>

      <View style={styles.bottomBar}>
        {step === 1 ? (
          <Pressable
            onPress={() => setStep(2)}
            style={({ pressed }) => [
              styles.saveBtn,
              pressed && styles.btnPressed,
            ]}
          >
            <Text style={styles.saveBtnText}>Next</Text>
          </Pressable>
        ) : (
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
              {isSaving ? 'Saving...' : 'Save Vehicle'}
            </Text>
          </Pressable>
        )}
      </View>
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
  headerTitle: {
    fontFamily: fonts.sora.bold,
    fontSize: 18,
    color: colors.textPrimary,
  },
  content: {
    padding: 24,
    paddingBottom: 120,
  },
  sectionLabel: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 12,
    marginTop: 20,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  typeTile: {
    width: '47%',
    aspectRatio: 1,
    backgroundColor: colors.cardAlt,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  typeTileSelected: {
    borderColor: colors.textPrimary,
  },
  typeImage: {
    width: '100%',
    height: '60%',
    marginBottom: 12,
  },
  typeLabel: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 15,
    color: colors.textSecondary,
  },
  typeLabelSelected: {
    color: colors.textPrimary,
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
});
