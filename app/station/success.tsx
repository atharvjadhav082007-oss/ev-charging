import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Animated } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Audio } from 'expo-av';
import { SafeAreaView } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { Check } from 'lucide-react-native';

export default function BookingSuccessScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    stationName: string;
    date: string;
    time: string;
    connector: string;
    cost: string;
    bookingId: string;
  }>();

  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;

  useEffect(() => {
    let sound: Audio.Sound;

    async function playSound() {
      try {
        const { sound: soundObj } = await Audio.Sound.createAsync(
          require('../../assets/payment-notification.mp4')
        );
        sound = soundObj;
        await sound.playAsync();
      } catch (error) {
        console.error('Error playing sound:', error);
      }
    }
    
    playSound();

    Animated.sequence([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 4,
        tension: 60,
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    return () => {
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Animated Checkmark */}
        <Animated.View style={[styles.checkCircle, { transform: [{ scale: scaleAnim }] }]}>
          <Check size={44} color={colors.bgPrimary} strokeWidth={3} />
        </Animated.View>

        <Animated.View style={[styles.textArea, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <Text style={styles.title}>Booking Confirmed!</Text>
          <Text style={styles.subtitle}>Your charging slot has been reserved</Text>

          {/* Real QR Code */}
          <View style={styles.qrContainer}>
            <View style={styles.qrWrapper}>
              <QRCode
                value={`https://google.com/search?q=${encodeURIComponent(params.stationName + ' charging ' + params.time)}`}
                size={120}
                color={colors.textPrimary}
                backgroundColor={colors.cardSurface}
              />
            </View>
            <Text style={styles.qrLabel}>Scan to view station details</Text>
          </View>

          {/* Booking Details Card */}
          <View style={styles.detailsCard}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Station</Text>
              <Text style={styles.detailValue} numberOfLines={1}>{params.stationName}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Date & Time</Text>
              <Text style={styles.detailValue}>{params.date} · {params.time}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Connector</Text>
              <Text style={styles.detailValue}>{params.connector}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Advance Paid</Text>
              <Text style={styles.costValue}>₹{params.cost}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Booking ID</Text>
              <Text style={styles.bookingId}>{params.bookingId}</Text>
            </View>
          </View>

          {/* Actions */}
          <Pressable
            onPress={() => router.replace('/(tabs)')}
            style={({ pressed }) => [styles.dashboardBtn, pressed && { transform: [{ scale: 0.96 }] }]}
          >
            <Text style={styles.dashboardBtnText}>Go to Dashboard</Text>
          </Pressable>

          <Pressable
            onPress={() => router.replace('/(tabs)')}
            style={styles.exploreLink}
          >
            <Text style={styles.exploreLinkText}>Explore Nearby Places →</Text>
          </Pressable>
        </Animated.View>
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
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  checkCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: colors.accentGreen,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowColor: colors.accentGreen,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  checkMark: {
    // Replaced with vector icon
  },
  textArea: {
    width: '100%',
    alignItems: 'center',
  },
  title: {
    fontFamily: fonts.sora.bold,
    fontSize: 28,
    color: colors.textPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 15,
    color: colors.textSecondary,
    marginBottom: 24,
  },
  qrContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  qrWrapper: {
    width: 140,
    height: 140,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.cardSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrLabel: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 8,
  },
  detailsCard: {
    backgroundColor: colors.cardAlt,
    borderRadius: 16,
    padding: 18,
    width: '100%',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 24,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  detailLabel: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 13,
    color: colors.textSecondary,
  },
  detailValue: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 13,
    color: colors.textPrimary,
    maxWidth: '55%',
    textAlign: 'right',
  },
  costValue: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 18,
    color: colors.accentGreen,
  },
  bookingId: {
    fontFamily: fonts.jetBrains.regular,
    fontSize: 11,
    color: colors.textSecondary,
  },
  dashboardBtn: {
    backgroundColor: colors.accentGreen,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    width: '100%',
    marginBottom: 14,
  },
  dashboardBtnText: {
    fontFamily: fonts.sora.bold,
    fontSize: 16,
    color: colors.bgPrimary,
  },
  exploreLink: {
    paddingVertical: 8,
  },
  exploreLinkText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 14,
    color: colors.accentGreen,
  },
});
