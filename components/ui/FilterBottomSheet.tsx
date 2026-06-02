import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Modal } from 'react-native';
import Animated, { SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';

interface FilterBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  onApply: (filters: FilterState) => void;
}

interface FilterState {
  connectorTypes: string[];
  minSpeed: number;
  amenities: string[];
  maxPrice: number;
  onlyAvailable: boolean;
}

const connectorOptions = ['CCS2', 'Type2', 'CHAdeMO'];
const speedOptions = [
  { label: 'Any', value: 0 },
  { label: '7+ kW', value: 7 },
  { label: '22+ kW', value: 22 },
  { label: '50+ kW', value: 50 },
  { label: '100+ kW', value: 100 },
];
const amenityOptions = ['Café', 'Restroom', 'WiFi', 'Parking', 'Food Court', 'Mall'];

export default function FilterBottomSheet({ visible, onClose, onApply }: FilterBottomSheetProps) {
  const [selectedConnectors, setSelectedConnectors] = useState<string[]>([]);
  const [selectedSpeed, setSelectedSpeed] = useState(0);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const toggleConnector = (type: string) => {
    setSelectedConnectors(prev =>
      prev.includes(type) ? prev.filter(c => c !== type) : [...prev, type]
    );
  };

  const toggleAmenity = (amenity: string) => {
    setSelectedAmenities(prev =>
      prev.includes(amenity) ? prev.filter(a => a !== amenity) : [...prev, amenity]
    );
  };

  const handleReset = () => {
    setSelectedConnectors([]);
    setSelectedSpeed(0);
    setSelectedAmenities([]);
    setOnlyAvailable(false);
  };

  const handleApply = () => {
    onApply({
      connectorTypes: selectedConnectors,
      minSpeed: selectedSpeed,
      amenities: selectedAmenities,
      maxPrice: 100,
      onlyAvailable,
    });
    onClose();
  };

  if (!visible) return null;

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Animated.View
          entering={SlideInDown.springify().damping(15)}
          exiting={SlideOutDown}
          style={styles.sheet}
        >
          <Pressable onPress={e => e.stopPropagation()}>
            <View style={styles.handle} />
            <Text style={styles.title}>Filter Stations</Text>

            <Text style={styles.sectionTitle}>Connector Type</Text>
            <View style={styles.chipRow}>
              {connectorOptions.map(type => (
                <Pressable
                  key={type}
                  onPress={() => toggleConnector(type)}
                  style={[
                    styles.chip,
                    selectedConnectors.includes(type) && styles.chipSelected,
                  ]}
                >
                  <Text style={[
                    styles.chipText,
                    selectedConnectors.includes(type) && styles.chipTextSelected,
                  ]}>
                    {type}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.sectionTitle}>Minimum Speed</Text>
            <View style={styles.chipRow}>
              {speedOptions.map(opt => (
                <Pressable
                  key={opt.value}
                  onPress={() => setSelectedSpeed(opt.value)}
                  style={[
                    styles.chip,
                    selectedSpeed === opt.value && styles.chipSelected,
                  ]}
                >
                  <Text style={[
                    styles.chipText,
                    selectedSpeed === opt.value && styles.chipTextSelected,
                  ]}>
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.sectionTitle}>Amenities</Text>
            <View style={styles.chipRow}>
              {amenityOptions.map(amenity => (
                <Pressable
                  key={amenity}
                  onPress={() => toggleAmenity(amenity)}
                  style={[
                    styles.chip,
                    selectedAmenities.includes(amenity) && styles.chipSelected,
                  ]}
                >
                  <Text style={[
                    styles.chipText,
                    selectedAmenities.includes(amenity) && styles.chipTextSelected,
                  ]}>
                    {amenity}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              onPress={() => setOnlyAvailable(!onlyAvailable)}
              style={styles.toggleRow}
            >
              <Text style={styles.toggleLabel}>Show Only Available</Text>
              <View style={[styles.toggle, onlyAvailable && styles.toggleActive]}>
                <View style={[styles.toggleKnob, onlyAvailable && styles.toggleKnobActive]} />
              </View>
            </Pressable>

            <View style={styles.buttonRow}>
              <Pressable onPress={handleReset} style={styles.resetBtn}>
                <Text style={styles.resetText}>Reset</Text>
              </Pressable>
              <Pressable onPress={handleApply} style={styles.applyBtn}>
                <Text style={styles.applyText}>Apply Filters</Text>
              </Pressable>
            </View>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.cardSurface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  title: {
    fontFamily: fonts.sora.bold,
    fontSize: 20,
    color: colors.textPrimary,
    marginBottom: 20,
  },
  sectionTitle: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 10,
    marginTop: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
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
    fontSize: 13,
    color: colors.textSecondary,
  },
  chipTextSelected: {
    color: colors.bgPrimary,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 24,
  },
  toggleLabel: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 14,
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
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  resetBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  resetText: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 15,
    color: colors.textSecondary,
  },
  applyBtn: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: colors.accentGreen,
    alignItems: 'center',
  },
  applyText: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 15,
    color: colors.bgPrimary,
  },
});
