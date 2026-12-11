import React from 'react';
import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { useBookingStore } from '../../store/useBookingStore';
import { evaluateTimeSlots } from '../../lib/greenestSlot';

interface TimeSlotGridProps {
  selectedTime: string;
  onSelectTime: (time: string) => void;
  stationId?: string;
  date?: string;
  connectorCount?: number;
  estimatedKwh?: number;
}

function buildAllHalfHourSlots(): string[] {
  const result: string[] = [];
  for (let h = 6; h <= 22; h++) {
    for (let m = 0; m < 60; m += 30) {
      const hour = h % 12 === 0 ? 12 : h % 12;
      const ampm = h < 12 ? 'AM' : 'PM';
      const min = m === 0 ? '00' : '30';
      result.push(`${hour}:${min} ${ampm}`);
    }
  }
  return result;
}

const ALL_SLOT_TIMES = buildAllHalfHourSlots();

export default function TimeSlotGrid({
  selectedTime,
  onSelectTime,
  stationId,
  date,
  connectorCount = 2,
  estimatedKwh = 20,
}: TimeSlotGridProps) {
  const bookings = useBookingStore((s) => s.bookings);

  const occupiedSlots = React.useMemo(() => {
    if (!stationId || !date) return [];
    return bookings
      .filter((b) => b.stationId === stationId && b.date === date && b.status !== 'Cancelled')
      .map((b) => b.timeSlot);
  }, [stationId, date, bookings]);

  const evaluation = React.useMemo(() => {
    return evaluateTimeSlots({
      slotTimes: ALL_SLOT_TIMES,
      occupiedTimes: occupiedSlots,
      stationId: stationId || '',
      connectorCount,
      dateStr: date || '',
      bookings,
      estimatedKwh,
    });
  }, [occupiedSlots, stationId, connectorCount, date, bookings, estimatedKwh]);

  return (
    <View>
      <FlatList
        data={evaluation.slots}
        numColumns={3}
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
                (item.isGreenest || item.isFastest) && !isSelected && styles.slotHighlighted,
              ]}
            >
              <Text
                style={[
                  styles.slotText,
                  isOccupied && styles.slotTextOccupied,
                  isSelected && styles.slotTextSelected,
                ]}
              >
                {item.time}
              </Text>
              {!isOccupied && (item.isGreenest || item.isFastest) && (
                <View style={styles.badgeCol}>
                  {item.isGreenest && (
                    <Text style={[styles.badgeText, isSelected && styles.badgeTextSelected]}>
                      🌱 Greenest Slot
                    </Text>
                  )}
                  {item.isFastest && (
                    <Text style={[styles.badgeText, isSelected && styles.badgeTextSelected]}>
                      ⚡ Fastest
                    </Text>
                  )}
                </View>
              )}
            </Pressable>
          );
        }}
      />

      {evaluation.comparisonText && (
        <View style={styles.estimateBanner}>
          <Text style={styles.estimateText}>{evaluation.comparisonText}</Text>
        </View>
      )}
    </View>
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
    paddingVertical: 10,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1,
    minHeight: 46,
  },
  slotAvailable: {
    backgroundColor: colors.cardAlt,
    borderColor: colors.accentGreen + '40',
  },
  slotHighlighted: {
    borderColor: colors.accentGreen,
    borderWidth: 1.5,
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
  badgeCol: {
    marginTop: 3,
    alignItems: 'center',
    gap: 1,
  },
  badgeText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 9,
    color: colors.accentGreen,
  },
  badgeTextSelected: {
    color: colors.bgPrimary,
  },
  estimateBanner: {
    marginTop: 14,
    backgroundColor: colors.accentGreen + '12',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.accentGreen + '30',
  },
  estimateText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 12,
    color: colors.textPrimary,
    textAlign: 'center',
  },
});
