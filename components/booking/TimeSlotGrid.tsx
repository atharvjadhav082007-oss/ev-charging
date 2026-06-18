import React from 'react';
import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { timeSlots } from '../../data/dummyData';
import { useBookingStore } from '../../store/useBookingStore';

interface TimeSlotGridProps {
  selectedTime: string;
  onSelectTime: (time: string) => void;
  stationId?: string;
  date?: string;
}

export default function TimeSlotGrid({ selectedTime, onSelectTime, stationId, date }: TimeSlotGridProps) {
  const bookings = useBookingStore(s => s.bookings);

  const occupiedSlots = React.useMemo(() => {
    if (!stationId || !date) return [];
    return bookings
      .filter(b => b.stationId === stationId && b.date === date && b.status !== 'Cancelled')
      .map(b => b.timeSlot);
  }, [stationId, date, bookings]);

  const processedSlots = React.useMemo(() => {
    return timeSlots.map(slot => ({
      ...slot,
      available: !occupiedSlots.includes(slot.time)
    }));
  }, [occupiedSlots]);

  return (
    <FlatList
      data={processedSlots}
      numColumns={4}
      scrollEnabled={false}
      contentContainerStyle={styles.grid}
      columnWrapperStyle={styles.row}
      keyExtractor={(item) => item.time}
      renderItem={({ item }) => {
        const isSelected = selectedTime === item.time;
        const isOccupied = !item.available;

        return (
          <Pressable
            onPress={() => {
              if (!isOccupied) onSelectTime(item.time);
            }}
            disabled={isOccupied}
            style={[
              styles.slot,
              isOccupied && styles.slotOccupied,
              isSelected && styles.slotSelected,
              !isOccupied && !isSelected && styles.slotAvailable,
            ]}
          >
            <Text style={[
              styles.slotText,
              isOccupied && styles.slotTextOccupied,
              isSelected && styles.slotTextSelected,
            ]}>
              {item.time}
            </Text>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: 8,
  },
  row: {
    gap: 8,
  },
  slot: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
  },
  slotAvailable: {
    backgroundColor: colors.cardAlt,
    borderColor: colors.accentGreen + '40',
  },
  slotOccupied: {
    backgroundColor: colors.cardSurface,
    borderColor: colors.border,
    opacity: 0.5,
  },
  slotSelected: {
    backgroundColor: colors.accentGreen,
    borderColor: colors.accentGreen,
  },
  slotText: {
    fontFamily: fonts.jetBrains.medium,
    fontSize: 11,
    color: colors.textPrimary,
  },
  slotTextOccupied: {
    color: colors.textSecondary,
    textDecorationLine: 'line-through',
  },
  slotTextSelected: {
    color: colors.bgPrimary,
  },
});
