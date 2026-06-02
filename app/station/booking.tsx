import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { stations } from '../../data/dummyData';
import { useBookingStore } from '../../store/useBookingStore';
import DateStrip from '../../components/booking/DateStrip';
import TimeSlotGrid from '../../components/booking/TimeSlotGrid';
import BookingSummary from '../../components/booking/BookingSummary';

export default function BookingScreen() {
  const router = useRouter();
  const { stationId } = useLocalSearchParams<{ stationId: string }>();
  const addBooking = useBookingStore(s => s.addBooking);

  const station = stations.find(s => s.id === stationId) || stations[0];

  const [step, setStep] = useState(0);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [selectedConnector, setSelectedConnector] = useState('');
  const [selectedPayment, setSelectedPayment] = useState('UPI');

  const connectorOptions = station.connectors.map(c => ({
    label: `${c.type} ${c.powerKw}kW`,
    value: `${c.type}`,
    powerKw: c.powerKw,
  }));

  const selectedConnectorData = station.connectors.find(c => c.type === selectedConnector);
  const estimatedKwh = selectedConnectorData ? Math.round(selectedConnectorData.powerKw * 1) : 50;
  const estimatedCost = estimatedKwh * station.pricePerKwh;

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  };

  const stepTitles = ['Select Date', 'Select Time', 'Confirm Booking'];

  const canProceed = () => {
    if (step === 0) return !!selectedDate;
    if (step === 1) return !!selectedTime;
    if (step === 2) return !!selectedConnector;
    return false;
  };

  const handleNext = () => {
    if (step < 2) {
      setStep(step + 1);
    } else {
      // Confirm booking
      const newBooking = {
        id: `bk-${Date.now()}`,
        userId: 'user-1',
        stationId: station.id,
        stationName: station.name,
        network: station.network,
        date: formatDate(selectedDate),
        timeSlot: selectedTime,
        connector: selectedConnector,
        powerKw: selectedConnectorData?.powerKw || 50,
        kwhUsed: 0,
        estimatedKwh,
        cost: estimatedCost,
        status: 'Upcoming' as const,
      };
      addBooking(newBooking);
      router.push({
        pathname: '/station/success',
        params: {
          stationName: station.name,
          date: formatDate(selectedDate),
          time: selectedTime,
          connector: selectedConnector,
          cost: String(estimatedCost),
          bookingId: newBooking.id,
        },
      });
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => step > 0 ? setStep(step - 1) : router.back()}>
          <Text style={styles.backText}>← {step > 0 ? 'Back' : 'Cancel'}</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Book a Slot</Text>
        <View style={{ width: 60 }} />
      </View>

      {/* Step Indicator */}
      <View style={styles.stepRow}>
        {[0, 1, 2].map(i => (
          <View key={i} style={styles.stepItem}>
            <View style={[
              styles.stepDot,
              i === step && styles.stepDotActive,
              i < step && styles.stepDotCompleted,
            ]}>
              {i < step ? (
                <Text style={styles.stepCheck}>✓</Text>
              ) : (
                <Text style={[styles.stepNum, i === step && styles.stepNumActive]}>
                  {i + 1}
                </Text>
              )}
            </View>
            <Text style={[styles.stepLabel, i === step && styles.stepLabelActive]}>
              {stepTitles[i]}
            </Text>
            {i < 2 && <View style={[styles.stepLine, i < step && styles.stepLineActive]} />}
          </View>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Step 0: Date */}
        {step === 0 && (
          <View>
            <Text style={styles.sectionTitle}>Select Date</Text>
            <Text style={styles.sectionSubtitle}>Choose your preferred charging date</Text>
            <DateStrip selectedDate={selectedDate} onSelectDate={setSelectedDate} />
          </View>
        )}

        {/* Step 1: Time */}
        {step === 1 && (
          <View>
            <Text style={styles.sectionTitle}>Select Time Slot</Text>
            <Text style={styles.sectionSubtitle}>
              {formatDate(selectedDate)} · 30-minute slots
            </Text>
            <View style={styles.legendRow}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.accentGreen + '40' }]} />
                <Text style={styles.legendText}>Available</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.border }]} />
                <Text style={styles.legendText}>Occupied</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.accentGreen }]} />
                <Text style={styles.legendText}>Selected</Text>
              </View>
            </View>
            <TimeSlotGrid selectedTime={selectedTime} onSelectTime={setSelectedTime} />
          </View>
        )}

        {/* Step 2: Connector + Summary */}
        {step === 2 && (
          <View>
            <Text style={styles.sectionTitle}>Select Connector</Text>
            <View style={styles.connectorList}>
              {connectorOptions.map(opt => {
                const isSelected = selectedConnector === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => setSelectedConnector(opt.value)}
                    style={[styles.connectorCard, isSelected && styles.connectorCardSelected]}
                  >
                    <View style={styles.connectorLeft}>
                      <View style={[styles.radio, isSelected && styles.radioSelected]}>
                        {isSelected && <View style={styles.radioInner} />}
                      </View>
                      <Text style={[styles.connectorLabel, isSelected && styles.connectorLabelSelected]}>
                        {opt.label}
                      </Text>
                    </View>
                    <Text style={styles.connectorPower}>⚡ {opt.powerKw}kW</Text>
                  </Pressable>
                );
              })}
            </View>

            {selectedConnector && (
              <>
                <View style={{ height: 20 }} />
                <BookingSummary
                  stationName={station.name}
                  date={formatDate(selectedDate)}
                  time={selectedTime}
                  connector={selectedConnector}
                  duration="1 hr"
                  estimatedKwh={estimatedKwh}
                  estimatedCost={estimatedCost}
                />

                {/* Payment Method */}
                <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Payment Method</Text>
                <View style={styles.paymentRow}>
                  {['UPI', 'Card', 'Wallet'].map(method => (
                    <Pressable
                      key={method}
                      onPress={() => setSelectedPayment(method)}
                      style={[
                        styles.paymentPill,
                        selectedPayment === method && styles.paymentPillSelected,
                      ]}
                    >
                      <Text style={[
                        styles.paymentText,
                        selectedPayment === method && styles.paymentTextSelected,
                      ]}>
                        {method}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </>
            )}
          </View>
        )}
      </ScrollView>

      {/* Bottom Button */}
      <View style={styles.bottomBar}>
        <Pressable
          onPress={handleNext}
          disabled={!canProceed()}
          style={({ pressed }) => [
            styles.nextBtn,
            !canProceed() && styles.nextBtnDisabled,
            pressed && canProceed() ? styles.nextBtnPressed : null,
          ]}
        >
          <Text style={styles.nextBtnText}>
            {step === 2 ? `Pay ₹${estimatedCost} & Confirm` : 'Continue →'}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  backText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 15,
    color: colors.textSecondary,
  },
  headerTitle: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 17,
    color: colors.textPrimary,
  },
  stepRow: {
    flexDirection: 'row',
    paddingHorizontal: 30,
    paddingVertical: 16,
    alignItems: 'flex-start',
  },
  stepItem: {
    flex: 1,
    alignItems: 'center',
    position: 'relative',
  },
  stepDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.cardAlt,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  stepDotActive: {
    borderColor: colors.accentGreen,
    backgroundColor: colors.accentGreen + '15',
  },
  stepDotCompleted: {
    backgroundColor: colors.accentGreen,
    borderColor: colors.accentGreen,
  },
  stepNum: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 13,
    color: colors.textSecondary,
  },
  stepNumActive: {
    color: colors.accentGreen,
  },
  stepCheck: {
    fontFamily: fonts.sora.bold,
    fontSize: 14,
    color: colors.bgPrimary,
  },
  stepLabel: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 10,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  stepLabelActive: {
    color: colors.accentGreen,
    fontFamily: fonts.dmSans.medium,
  },
  stepLine: {
    position: 'absolute',
    top: 15,
    left: '60%',
    right: '-40%',
    height: 2,
    backgroundColor: colors.border,
  },
  stepLineActive: {
    backgroundColor: colors.accentGreen,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  sectionTitle: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 18,
    color: colors.textPrimary,
    marginBottom: 6,
  },
  sectionSubtitle: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 18,
  },
  legendRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 11,
    color: colors.textSecondary,
  },
  connectorList: {
    gap: 10,
    marginTop: 8,
  },
  connectorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.cardAlt,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  connectorCardSelected: {
    borderColor: colors.accentGreen,
    backgroundColor: colors.accentGreen + '08',
  },
  connectorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: colors.accentGreen,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.accentGreen,
  },
  connectorLabel: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  connectorLabelSelected: {
    color: colors.accentGreen,
  },
  connectorPower: {
    fontFamily: fonts.jetBrains.medium,
    fontSize: 13,
    color: colors.textSecondary,
  },
  paymentRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  paymentPill: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.cardAlt,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  paymentPillSelected: {
    backgroundColor: colors.accentGreen + '15',
    borderColor: colors.accentGreen,
  },
  paymentText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 14,
    color: colors.textSecondary,
  },
  paymentTextSelected: {
    color: colors.accentGreen,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    paddingBottom: 30,
    backgroundColor: colors.bgPrimary,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  nextBtn: {
    backgroundColor: colors.accentGreen,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
  },
  nextBtnDisabled: {
    opacity: 0.4,
  },
  nextBtnPressed: {
    transform: [{ scale: 0.96 }],
  },
  nextBtnText: {
    fontFamily: fonts.sora.bold,
    fontSize: 16,
    color: colors.bgPrimary,
  },
});
