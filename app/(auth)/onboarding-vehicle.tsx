import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { vehicleTypes } from '../../data/dummyData';
import { useVehicleStore } from '../../store/useVehicleStore';

export default function OnboardingVehicleScreen() {
  const router = useRouter();
  const [selectedType, setSelectedType] = useState('');
  const setStoreType = useVehicleStore(s => s.setSelectedType);

  const handleNext = () => {
    setStoreType(selectedType);
    router.push('/(auth)/onboarding-details');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.progressRow}>
          <View style={[styles.dot, styles.dotActive]} />
          <View style={styles.dot} />
          <View style={styles.dot} />
        </View>

        <Text style={styles.title}>What do you drive?</Text>
        <Text style={styles.subtitle}>Select your vehicle type to get started</Text>

        <View style={styles.grid}>
          {vehicleTypes.map((type) => {
            const isSelected = selectedType === type.id;
            return (
              <Pressable
                key={type.id}
                onPress={() => setSelectedType(type.id)}
                style={({ pressed }) => [
                  styles.typeCard,
                  isSelected && styles.typeCardSelected,
                  pressed && styles.cardPressed,
                ]}
              >
                <Text style={styles.typeEmoji}>{type.emoji}</Text>
                <Text style={[styles.typeLabel, isSelected && styles.typeLabelSelected]}>
                  {type.label}
                </Text>
                {isSelected && (
                  <View style={styles.checkCircle}>
                    <Text style={styles.checkMark}>✓</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <Pressable
          onPress={handleNext}
          disabled={!selectedType}
          style={({ pressed }) => [
            styles.nextBtn,
            !selectedType && styles.nextBtnDisabled,
            pressed && selectedType ? styles.btnPressed : null,
          ]}
        >
          <Text style={styles.nextBtnText}>Next: Select Brand →</Text>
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
    paddingBottom: 100,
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
    marginBottom: 32,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  typeCard: {
    width: '47%',
    backgroundColor: colors.cardAlt,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    position: 'relative',
  },
  typeCardSelected: {
    borderColor: colors.accentGreen,
    backgroundColor: colors.accentGreen + '08',
    shadowColor: colors.accentGreen,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  cardPressed: {
    transform: [{ scale: 0.96 }],
  },
  typeEmoji: {
    fontSize: 42,
    marginBottom: 12,
  },
  typeLabel: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 14,
    color: colors.textSecondary,
  },
  typeLabelSelected: {
    color: colors.accentGreen,
  },
  checkCircle: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.accentGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: {
    color: colors.bgPrimary,
    fontSize: 12,
    fontWeight: 'bold',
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
  nextBtn: {
    backgroundColor: colors.accentGreen,
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: 'center',
  },
  nextBtnDisabled: {
    opacity: 0.4,
  },
  btnPressed: {
    transform: [{ scale: 0.96 }],
  },
  nextBtnText: {
    fontFamily: fonts.sora.bold,
    fontSize: 16,
    color: colors.bgPrimary,
  },
});
