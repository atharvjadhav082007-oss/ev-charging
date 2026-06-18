import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';

interface DateStripProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
  daysCount?: number;
}

const getDates = (daysCount: number = 7) => {
  const dates = [];
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  for (let i = 0; i < daysCount; i++) {
    const date = new Date();
    date.setDate(date.getDate() + i);
    dates.push({
      key: date.toISOString().split('T')[0],
      dayName: days[date.getDay()],
      dayNum: date.getDate(),
      month: months[date.getMonth()],
      isToday: i === 0,
    });
  }
  return dates;
};

export default function DateStrip({ selectedDate, onSelectDate, daysCount = 7 }: DateStripProps) {
  const dates = getDates(daysCount);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (!selectedDate && dates.length > 0) {
      onSelectDate(dates[0].key);
    }
  }, []);

  return (
    <FlatList
      ref={flatListRef}
      data={dates}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.listContent}
      keyExtractor={(item) => item.key}
      renderItem={({ item }) => {
        const isSelected = selectedDate === item.key;
        return (
          <Pressable
            onPress={() => onSelectDate(item.key)}
            style={[styles.dateCard, isSelected && styles.dateCardSelected]}
          >
            <Text style={[styles.dayName, isSelected && styles.textSelected]}>
              {item.dayName}
            </Text>
            <Text style={[styles.dayNum, isSelected && styles.textSelected]}>
              {item.dayNum}
            </Text>
            <Text style={[styles.month, isSelected && styles.textSelected]}>
              {item.month}
            </Text>
            {item.isToday && (
              <View style={[styles.todayDot, isSelected && styles.todayDotSelected]} />
            )}
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: 4,
    gap: 10,
  },
  dateCard: {
    width: 72,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: 16,
    backgroundColor: colors.cardAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dateCardSelected: {
    backgroundColor: colors.accentGreen,
    borderColor: colors.accentGreen,
  },
  dayName: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  dayNum: {
    fontFamily: fonts.sora.bold,
    fontSize: 22,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  month: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 11,
    color: colors.textSecondary,
  },
  textSelected: {
    color: colors.bgPrimary,
  },
  todayDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.accentGreen,
    marginTop: 6,
  },
  todayDotSelected: {
    backgroundColor: colors.bgPrimary,
  },
});
