import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { verifyOtp } from '../../firebase/auth';
import { upsertUserProfile } from '../../firebase/db';
import { useAuthStore } from '../../store/useAuthStore';
import { useVehicleStore } from '../../store/useVehicleStore';

export default function OtpScreen() {
  const router = useRouter();
  const { phone } = useLocalSearchParams<{ phone: string }>();
  const login = useAuthStore(s => s.login);
  const vehicles = useVehicleStore(s => s.vehicles);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [countdown, setCountdown] = useState(45);
  const [canResend, setCanResend] = useState(false);
  const inputRefs = useRef<(TextInput | null)[]>([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [countdown]);

  const handleOtpChange = (text: string, index: number) => {
    const newOtp = [...otp];
    newOtp[index] = text;
    setOtp(newOtp);

    if (text && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
      const newOtp = [...otp];
      newOtp[index - 1] = '';
      setOtp(newOtp);
    }
  };

  const handleVerify = async () => {
    const otpString = otp.join('');
    if (otpString.length !== 6) return;
    setLoading(true);
    setError('');
    const user = await verifyOtp(otpString);
    if (user) {
      // Upsert user profile in Firestore on every login
      await upsertUserProfile(user.uid, {
        phone: phone || '+91 98765 43210',
        authProvider: 'phone',
        verified: true,
      });

      // Fetch user profile from Firestore
      const fetchUserProfile = useAuthStore.getState().fetchUserProfile;
      const profile = await fetchUserProfile(user.uid);
      
      login(phone || '+91 98765 43210', user.uid, 'phone');
      setLoading(false);

      if (profile && profile.onboardingComplete && profile.vehicles?.length > 0) {
        const addVehicle = useVehicleStore.getState().addVehicle;
        addVehicle(profile.vehicles[0]);
        router.replace('/(tabs)');
      } else {
        router.push('/(auth)/onboarding-vehicle');
      }
    } else {
      setLoading(false);
      setError('Invalid OTP. Please try again.');
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    }
  };

  const handleResend = () => {
    setCountdown(45);
    setCanResend(false);
    setError('');
    setOtp(['', '', '', '', '', '']);
    inputRefs.current[0]?.focus();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const isComplete = otp.every(d => d.length === 1);

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.content}
      >
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>

        <Text style={styles.title}>Verify OTP</Text>
        <Text style={styles.subtitle}>
          We sent a 6-digit code to{'\n'}
          <Text style={styles.phone}>{phone || '+91 98765 43210'}</Text>
        </Text>

        <View style={styles.otpRow}>
          {otp.map((digit, index) => (
            <TextInput
              key={index}
              ref={ref => { inputRefs.current[index] = ref; }}
              style={[
                styles.otpInput,
                digit ? styles.otpInputFilled : null,
              ]}
              value={digit}
              onChangeText={(text) => handleOtpChange(text, index)}
              onKeyPress={(e) => handleKeyPress(e, index)}
              keyboardType="number-pad"
              maxLength={1}
              selectTextOnFocus
            />
          ))}
        </View>

        {error ? (
          <Text style={styles.errorText}>{error}</Text>
        ) : null}

        <View style={styles.resendRow}>
          {canResend ? (
            <Pressable onPress={handleResend}>
              <Text style={styles.resendActive}>Resend OTP</Text>
            </Pressable>
          ) : (
            <Text style={styles.resendTimer}>
              Resend in <Text style={styles.timerValue}>{formatTime(countdown)}</Text>
            </Text>
          )}
        </View>

        <Pressable
          onPress={handleVerify}
          disabled={!isComplete || loading}
          style={({ pressed }) => [
            styles.button,
            (!isComplete || loading) && styles.buttonDisabled,
            pressed && isComplete && styles.buttonPressed,
          ]}
        >
          <Text style={styles.buttonText}>
            {loading ? 'Verifying...' : 'Verify & Continue'}
          </Text>
        </Pressable>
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
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  backBtn: {
    marginBottom: 32,
  },
  backText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 15,
    color: colors.textSecondary,
  },
  title: {
    fontFamily: fonts.sora.bold,
    fontSize: 28,
    color: colors.textPrimary,
    marginBottom: 12,
  },
  subtitle: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 15,
    color: colors.textSecondary,
    lineHeight: 22,
    marginBottom: 36,
  },
  phone: {
    fontFamily: fonts.jetBrains.medium,
    color: colors.accentGreen,
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 24,
  },
  otpInput: {
    width: 48,
    height: 56,
    borderRadius: 12,
    backgroundColor: colors.cardSurface,
    borderWidth: 1.5,
    borderColor: colors.border,
    textAlign: 'center',
    fontFamily: fonts.jetBrains.bold,
    fontSize: 22,
    color: colors.textPrimary,
  },
  otpInputFilled: {
    borderColor: colors.accentGreen,
    backgroundColor: colors.cardAlt,
  },
  resendRow: {
    alignItems: 'center',
    marginBottom: 36,
  },
  errorText: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 13,
    color: colors.error,
    textAlign: 'center',
    marginBottom: 16,
  },
  resendTimer: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 14,
    color: colors.textSecondary,
  },
  timerValue: {
    fontFamily: fonts.jetBrains.medium,
    color: colors.accentOrange,
  },
  resendActive: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 14,
    color: colors.accentGreen,
  },
  button: {
    backgroundColor: colors.accentGreen,
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: 'center',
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
});
