import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../constants/colors';
import { fonts } from '../constants/fonts';
import { useAuthStore } from '../store/useAuthStore';
import Svg, { Circle, Path } from 'react-native-svg';
import { Car } from 'lucide-react-native';

function LightningBolt() {
  return (
    <View style={styles.iconCircle}>
      <Svg width={36} height={36} viewBox="0 0 24 24" fill="none">
        <Path
          d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"
          fill={colors.accentGreen}
          stroke={colors.accentGreen}
          strokeWidth={1}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}

function FloatingCar({ delay, startY, startX }: { delay: number; startY: number; startX: number }) {
  const translateY = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: 0.3,
      duration: 800,
      delay,
      useNativeDriver: true,
    }).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(translateY, {
          toValue: -15,
          duration: 2000,
          delay,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 15,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View
      style={[
        styles.floatingCar,
        {
          transform: [{ translateY }],
          opacity,
          top: startY,
          left: startX,
        },
      ]}
    >
      <Car size={36} color={colors.textSecondary} opacity={0.5} />
    </Animated.View>
  );
}

export default function SplashScreenPage() {
  const router = useRouter();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.5)).current;
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hasHydrated = useAuthStore((s) => s._hasHydrated);
  const firebaseUid = useAuthStore((s) => s.firebaseUid);
  const fetchUserProfile = useAuthStore((s) => s.fetchUserProfile);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  useEffect(() => {
    if (!hasHydrated) return;

    let active = true;

    async function loadData() {
      if (isAuthenticated && firebaseUid) {
        try {
          await fetchUserProfile(firebaseUid);
        } catch (e) {
          console.error('[Splash] Failed to fetch user profile:', e);
        }
      }
      
      if (active) {
        if (isAuthenticated) {
          router.replace('/(tabs)');
        } else {
          router.replace('/(auth)/login');
        }
      }
    }

    const timer = setTimeout(() => {
      loadData();
    }, 2500);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [hasHydrated, isAuthenticated, firebaseUid]);

  return (
    <SafeAreaView style={styles.container}>
      <FloatingCar delay={0} startY={120} startX={40} />
      <FloatingCar delay={500} startY={200} startX={280} />
      <FloatingCar delay={1000} startY={500} startX={60} />

      <Animated.View
        style={[
          styles.center,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <LightningBolt />
        <Text style={styles.appName}>ChargeGo</Text>
        <Text style={styles.subtitle}>India's EV Network</Text>
      </Animated.View>

      <View style={styles.bottomGlow} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.accentGreen + '15',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.accentGreen + '30',
    marginBottom: 24,
  },
  appName: {
    fontFamily: fonts.sora.bold,
    fontSize: 32,
    color: colors.textPrimary,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 16,
    color: colors.textSecondary,
  },
  floatingCar: {
    position: 'absolute',
  },
  carEmoji: {
    // Replaced with vector icon
  },
  bottomGlow: {
    position: 'absolute',
    bottom: -100,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: colors.accentGreen,
    opacity: 0.04,
  },
});
