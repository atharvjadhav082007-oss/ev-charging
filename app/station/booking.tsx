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
import { Zap } from 'lucide-react-native';
import { createBooking } from '../../firebase/bookings';
import { useAuthStore } from '../../store/useAuthStore';
import { Alert } from 'react-native';

export default function BookingScreen() {
  const router = useRouter();
  const user = useAuthStore(s => s.user);
  const firebaseUid = useAuthStore(s => s.firebaseUid);
  const { stationId, isExternal, externalName, preselectedTime } = useLocalSearchParams<{
    stationId: string;
    isExternal: string;
    externalName: string;
    preselectedTime?: string;
  }>();
  const addBooking = useBookingStore(s => s.addBooking);

  const baseStation = stations.find(s => s.id === stationId) || stations[0];
  const station = isExternal === 'true' 
    ? { 
        ...baseStation, 
        id: externalName ? `ext-${externalName.replace(/\s+/g, '-').toLowerCase()}` : `ext-${stationId}`, 
        name: externalName || baseStation.name, 
        network: 'Public Network' 
      }
    : baseStation;

  const [step, setStep] = useState(0);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState(preselectedTime || '');
  const [selectedConnector, setSelectedConnector] = useState('');
  const [selectedPayment, setSelectedPayment] = useState('UPI');

  const connectorOptions = station.connectors.map(c => ({
    label: `${c.type} ${c.powerKw}kW`,
    value: `${c.type}`,
    powerKw: c.powerKw,
  }));

  const selectedConnectorData = station.connectors.find(c => c.type === selectedConnector);
  const estimatedKwh = selectedConnectorData ? Math.round(selectedConnectorData.powerKw * 0.5) : 25; // 30 min = 0.5 hours
  const estimatedCost = estimatedKwh * station.pricePerKwh;
  const advanceAmount = 50; // Fixed advance amount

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

  const handleNext = async () => {
    if (step < 2) {
      setStep(step + 1);
    } else {
      // Confirm booking and send to Firebase
      const bookingData = {
        userId: firebaseUid || 'anonymous',
        stationId: station.id,
        stationName: station.name,
        network: station.network,
        date: formatDate(selectedDate),
        timeSlot: selectedTime,
        connector: selectedConnector,
        powerKw: selectedConnectorData?.powerKw || 50,
        kwhUsed: 0,
        estimatedKwh,
        cost: advanceAmount,
        status: 'Upcoming' as const,
      };
      
      try {
        const newBookingId = await createBooking(bookingData);
        // Note: Firebase onSnapshot will automatically catch this and update global state

        router.push({
          pathname: '/station/success',
          params: {
            stationName: station.name,
            date: formatDate(selectedDate),
            time: selectedTime,
            connector: selectedConnector,
            cost: String(advanceAmount),
            bookingId: newBookingId,
          },
        });
      } catch (error: any) {
        console.error('Failed to create booking', error);
        Alert.alert(
          "Database Error", 
          "Failed to save booking to Firebase. This is usually because your Firestore Security Rules are set to deny reads/writes.\n\nPlease go to Firebase Console -> Firestore Database -> Rules, and set them to:\nallow read, write: if true;"
        );
      }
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
            <DateStrip selectedDate={selectedDate} onSelectDate={setSelectedDate} daysCount={isExternal === 'true' ? 2 : 7} />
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
            <TimeSlotGrid 
              selectedTime={selectedTime} 
              onSelectTime={setSelectedTime} 
              stationId={station.id}
              date={formatDate(selectedDate)}
              connectorCount={station.connectors.reduce((sum, c) => sum + c.count, 0) || 1}
              estimatedKwh={estimatedKwh}
            />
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
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Zap size={14} color={colors.textSecondary} style={{ marginRight: 2 }} />
                      <Text style={styles.connectorPower}>{opt.powerKw}kW</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            {!!selectedConnector && (
              <>
                <View style={{ height: 20 }} />
                <BookingSummary
                  stationName={station.name}
                  date={formatDate(selectedDate)}
                  time={selectedTime}
                  connector={selectedConnector}
                  duration="30 min"
                  estimatedKwh={estimatedKwh}
                  estimatedCost={estimatedCost}
                />
                
                <View style={styles.advanceBox}>
                  <Text style={styles.advanceText}>Advance Amount to Reserve</Text>
                  <Text style={styles.advanceValue}>₹{advanceAmount}</Text>
                </View>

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
            {step === 2 ? `Pay Advance ₹${advanceAmount} & Confirm` : 'Continue →'}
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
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
    shadowColor: colors.accentGreen,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
    marginBottom: 4,
  },
  connectorCardSelected: {
    backgroundColor: colors.accentGreen + '08',
    borderColor: colors.accentGreen,
    borderWidth: 1.5,
    elevation: 0,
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
  advanceBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.accentGreen + '15',
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
    marginBottom: 8,
  },
  advanceText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 14,
    color: colors.textPrimary,
  },
  advanceValue: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 18,
    color: colors.accentGreen,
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
    alignItems: 'center',
  },
  paymentPillSelected: {
    backgroundColor: colors.accentGreen + '15',
    borderColor: colors.accentGreen,
    borderWidth: 1,
    elevation: 0,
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
