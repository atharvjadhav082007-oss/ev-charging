import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, Animated, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { useAuthStore } from '../../store/useAuthStore';
import { sendOtp } from '../../firebase/auth';

function FloatingIcon({ emoji, delay, x, y }: { emoji: string; delay: number; x: number; y: number }) {
  const translateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(translateY, { toValue: -12, duration: 2200, delay, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: 12, duration: 2200, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View style={[styles.floatingIcon, { top: y, left: x, transform: [{ translateY }] }]}>
      <Text style={{ fontSize: 28, opacity: 0.25 }}>{emoji}</Text>
    </Animated.View>
  );
}

export default function LoginScreen() {
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const setPhoneStore = useAuthStore(s => s.setPhone);
  const isValid = phone.length === 10;

  const handleSendOtp = async () => {
    if (!isValid) return;
    setLoading(true);
    const fullPhone = `+91${phone}`;
    setPhoneStore(fullPhone);
    await sendOtp(fullPhone);
    setLoading(false);
    router.push({ pathname: '/(auth)/otp', params: { phone: fullPhone } });
  };

  return (
    <SafeAreaView style={styles.container}>
      <FloatingIcon emoji="🚗" delay={0} x={30} y={80} />
      <FloatingIcon emoji="⚡" delay={600} x={290} y={150} />
      <FloatingIcon emoji="🔋" delay={1200} x={50} y={600} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.content}
      >
        <View style={styles.headerArea}>
          <Text style={styles.logo}>⚡ ChargeGo</Text>
          <Text style={styles.welcome}>Welcome Back</Text>
          <Text style={styles.subtitle}>Enter your phone number to continue</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Phone Number</Text>
          <View style={styles.inputRow}>
            <View style={styles.prefixBox}>
              <Text style={styles.prefixFlag}>🇮🇳</Text>
              <Text style={styles.prefixText}>+91</Text>
            </View>
            <TextInput
              style={styles.input}
              placeholder="98765 43210"
              placeholderTextColor={colors.textSecondary + '60'}
              keyboardType="number-pad"
              maxLength={10}
              value={phone}
              onChangeText={setPhone}
            />
          </View>

          <Pressable
            onPress={handleSendOtp}
            disabled={!isValid || loading}
            style={({ pressed }) => [
              styles.button,
              (!isValid || loading) && styles.buttonDisabled,
              pressed && isValid && styles.buttonPressed,
            ]}
          >
            <Text style={[styles.buttonText, (!isValid || loading) && styles.buttonTextDisabled]}>
              {loading ? 'Sending...' : 'Send OTP'}
            </Text>
          </Pressable>

          <Text style={styles.terms}>
            By continuing, you agree to our{' '}
            <Text style={styles.link}>Terms of Service</Text> &{' '}
            <Text style={styles.link}>Privacy Policy</Text>
          </Text>
        </View>
      </KeyboardAvoidingView>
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
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  headerArea: {
    marginBottom: 32,
  },
  logo: {
    fontFamily: fonts.sora.bold,
    fontSize: 20,
    color: colors.accentGreen,
    marginBottom: 24,
  },
  welcome: {
    fontFamily: fonts.sora.bold,
    fontSize: 28,
    color: colors.textPrimary,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 15,
    color: colors.textSecondary,
  },
  card: {
    backgroundColor: colors.cardSurface,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
  label: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 10,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  prefixBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardAlt,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
  },
  prefixFlag: {
    fontSize: 18,
  },
  prefixText: {
    fontFamily: fonts.jetBrains.medium,
    fontSize: 15,
    color: colors.textPrimary,
  },
  input: {
    flex: 1,
    backgroundColor: colors.cardAlt,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: fonts.jetBrains.medium,
    fontSize: 17,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
    letterSpacing: 1.5,
  },
  button: {
    backgroundColor: colors.accentGreen,
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonPressed: {
    transform: [{ scale: 0.96 }],
  },
  buttonText: {
    fontFamily: fonts.sora.bold,
    fontSize: 16,
    color: colors.bgPrimary,
  },
  buttonTextDisabled: {
    color: colors.bgPrimary,
  },
  terms: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  link: {
    color: colors.accentGreen,
  },
  floatingIcon: {
    position: 'absolute',
    zIndex: -1,
  },
});
