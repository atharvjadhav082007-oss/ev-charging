import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, Animated, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { makeRedirectUri } from 'expo-auth-session';
import Constants from 'expo-constants';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { useAuthStore } from '../../store/useAuthStore';
import { sendOtp, initRecaptcha, handleGoogleMobileResponse, signInWithGoogleWeb } from '../../firebase/auth';
import { upsertUserProfile, getUserProfile } from '../../firebase/db';
import { useVehicleStore } from '../../store/useVehicleStore';

// Required for expo-auth-session to complete the OAuth redirect
WebBrowser.maybeCompleteAuthSession();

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
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const setPhoneStore = useAuthStore(s => s.setPhone);
  const login = useAuthStore(s => s.login);
  const setUser = useAuthStore(s => s.setUser);
  const isValid = phone.length === 10;

  const setConfirmationResult = useAuthStore(s => s.setConfirmationResult);

  // Build the redirect URI for Expo Go (uses auth.expo.io proxy)
  const redirectUri = makeRedirectUri({
    scheme: 'chargego',
    // In Expo Go, this uses the Expo proxy: https://auth.expo.io/@atharvjadhav/chargeGo
    // In dev builds, this uses the app's scheme: chargego://
  });

  console.log('[Login] OAuth redirect URI:', redirectUri);

  // Google OAuth configuration — useIdTokenAuthRequest returns an id_token
  // which is exactly what Firebase needs for signInWithCredential
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest(
    {
      webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || undefined,
      iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || undefined,
      androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || undefined,
      scopes: ['openid', 'profile', 'email'],
    },
    {
      // Pass redirect URI options as the second argument
      scheme: 'chargego',
    }
  );

  // Handle Google OAuth response when it comes back
  useEffect(() => {
    if (!response) return;

    console.log('[Login] Google OAuth response type:', response.type);

    if (response.type === 'success') {
      handleGoogleAuthResponse(response);
    } else if (response.type === 'error') {
      setGoogleLoading(false);
      const errorMsg = (response as any)?.error?.message || 'Google sign-in failed';
      console.warn('[Login] Google OAuth error:', errorMsg);
      setError(`Google sign-in failed: ${errorMsg}`);
    } else if (response.type === 'dismiss' || response.type === 'cancel') {
      // User cancelled — silently reset, no error toast
      console.log('[Login] Google OAuth dismissed/cancelled by user');
      setGoogleLoading(false);
    }
  }, [response]);

  // Initialize invisible reCAPTCHA on mount (web only)
  useEffect(() => {
    initRecaptcha();
  }, []);

  /**
   * After successful Firebase sign-in (Google), upsert the profile
   * and navigate to the appropriate screen.
   */
  const handleGoogleSuccessWithUser = async (firebaseUser: any) => {
    // Upsert user profile in Firestore
    const displayName = firebaseUser.displayName || '';
    const email = firebaseUser.email || '';
    const photoURL = firebaseUser.photoURL || null;
    const initials = displayName
      .split(/\s+/)
      .map((n: string) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'U';

    await upsertUserProfile(firebaseUser.uid, {
      name: displayName,
      email,
      phone: firebaseUser.phoneNumber || '',
      photoURL,
      authProvider: 'google',
      verified: true,
      initials,
    });

    // Check if user has completed onboarding
    const existingProfile = await getUserProfile(firebaseUser.uid);

    // Update local store
    login(firebaseUser.phoneNumber || email, firebaseUser.uid, 'google');

    if (existingProfile) {
      setUser(existingProfile);
    }

    setGoogleLoading(false);

    if (existingProfile?.onboardingComplete && existingProfile?.vehicles?.length > 0) {
      // Existing user with completed onboarding → go to dashboard
      const addVehicle = useVehicleStore.getState().addVehicle;
      addVehicle(existingProfile.vehicles[0]);
      router.replace('/(tabs)');
    } else {
      // New Google user → skip personal details (name/email from Google), go to vehicle selection
      router.push('/(auth)/onboarding-vehicle');
    }
  };

  /**
   * Process the Google OAuth response from expo-auth-session (mobile).
   * Extracts the id_token and signs into Firebase.
   */
  const handleGoogleAuthResponse = async (oauthResponse: any) => {
    try {
      setGoogleLoading(true);
      setError('');

      // Use the centralized handler from firebase/auth.ts
      const firebaseUser = await handleGoogleMobileResponse(oauthResponse);
      await handleGoogleSuccessWithUser(firebaseUser);
    } catch (err: any) {
      setGoogleLoading(false);

      if (err?.message === 'CANCELLED') {
        // User cancelled — no error shown
        return;
      }

      const message = err?.message || 'Google sign-in failed. Please try again.';
      console.warn('[Login] Google sign-in error:', message);
      setError(message);
    }
  };

  /**
   * Main Google sign-in button handler.
   * - Web: uses Firebase popup flow directly
   * - Mobile: uses expo-auth-session → Google OAuth → Firebase credential
   */
  const handleGoogleSignIn = async () => {
    // Prevent double-tap
    if (googleLoading) return;

    setGoogleLoading(true);
    setError('');

    // ── WEB: Use Firebase popup (most reliable for web) ──
    if (Platform.OS === 'web') {
      try {
        const firebaseUser = await signInWithGoogleWeb();
        await handleGoogleSuccessWithUser(firebaseUser);
      } catch (err: any) {
        setGoogleLoading(false);
        // If the popup was closed, exit silently
        if (err?.code === 'auth/popup-closed-by-user') {
          console.log('[Auth] Google popup closed by user');
          return;
        }
        const message = err?.message || 'Google sign-in failed. Please try again.';
        setError(message);
      }
      return;
    }

    // ── MOBILE: Use expo-auth-session ──
    const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
    const isExpoGo = Constants.appOwnership === 'expo';

    if (isExpoGo) {
      Alert.alert(
        'Use Phone Sign-In in Expo Go',
        'Google blocks OAuth inside Expo Go (package host.exp.exponent / exp:// redirect).\n\n' +
          'In Expo Go, please sign in using Phone Number below (any 10-digit number + any 6-digit OTP works).\n\n' +
          'Google Sign-In works in the standalone APK built with EAS.',
        [{ text: 'OK' }]
      );
      setGoogleLoading(false);
      return;
    }

    if (!webClientId) {
      Alert.alert(
        'Setup Required',
        'Google Sign-In requires an OAuth Web Client ID.\n\n' +
        'Please add EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID to your .env file.\n\n' +
        'You can find this in Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client IDs.\n\n' +
        'For now, use Phone Number sign-in.',
        [{ text: 'OK' }]
      );
      setGoogleLoading(false);
      return;
    }

    if (!request) {
      console.warn('[Login] Google auth request is not ready yet');
      setError('Google Sign-In is still loading. Please try again in a moment.');
      setGoogleLoading(false);
      return;
    }

    try {
      console.log('[Login] Starting Google OAuth flow...');
      console.log('[Login] Redirect URI:', redirectUri);
      console.log('[Login] Web Client ID:', process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.substring(0, 20) + '...');

      // promptAsync opens the browser for Google OAuth
      // The response will be handled by the useEffect above
      const result = await promptAsync();
      console.log('[Login] promptAsync returned:', result?.type);

      // If promptAsync itself returned an immediate result (not going through useEffect)
      if (result?.type === 'dismiss' || result?.type === 'cancel') {
        setGoogleLoading(false);
      }
      // 'success' and 'error' types are handled by the useEffect watching `response`
    } catch (err: any) {
      setGoogleLoading(false);
      console.warn('[Login] promptAsync error:', err?.message || err);
      setError('Failed to open Google Sign-In. Please try again.');
    }
  };

  const handleSendOtp = async () => {
    if (!isValid) return;
    setLoading(true);
    setError('');
    try {
      const fullPhone = `+91${phone}`;
      setPhoneStore(fullPhone);
      
      const confirmationResult = await sendOtp(fullPhone);
      setConfirmationResult(confirmationResult);
      
      setLoading(false);
      router.push({ pathname: '/(auth)/otp', params: { phone: fullPhone } });
    } catch (err: any) {
      setLoading(false);
      const message = err?.message || 'Failed to send OTP. Please try again.';
      setError(message);
    }
  };

  const isAnyLoading = loading || googleLoading;

  return (
    <SafeAreaView style={styles.container}>
      <FloatingIcon emoji="🚗" delay={0} x={30} y={80} />
      <FloatingIcon emoji="⚡" delay={600} x={290} y={150} />
      <FloatingIcon emoji="🔋" delay={1200} x={50} y={600} />

      {/* Invisible reCAPTCHA container for Firebase Phone Auth (web only) */}
      {Platform.OS === 'web' && (
        <View nativeID="recaptcha-container" style={styles.recaptchaContainer} />
      )}

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.content}
      >
        <View style={styles.headerArea}>
          <Text style={styles.logo}>⚡ Evify</Text>
          <Text style={styles.welcome}>Welcome</Text>
          <Text style={styles.subtitle}>Sign in to book EV charging slots</Text>
        </View>

        <View style={styles.card}>
          {/* Google Sign-In — Primary option */}
          <Pressable
            onPress={handleGoogleSignIn}
            disabled={isAnyLoading}
            style={({ pressed }) => [
              styles.googleButton,
              pressed && styles.buttonPressed,
              isAnyLoading && styles.buttonDisabled,
            ]}
          >
            <Text style={styles.googleIcon}>G</Text>
            <Text style={styles.googleButtonText}>
              {googleLoading ? 'Signing in...' : 'Continue with Google'}
            </Text>
          </Pressable>

          <View style={styles.dividerContainer}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or sign in with phone</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Phone Number Sign-In */}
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
              onChangeText={(text) => {
                setPhone(text);
                if (error) setError('');
              }}
              editable={!isAnyLoading}
            />
          </View>

          {error ? (
            <Text style={styles.errorText}>{error}</Text>
          ) : null}

          <Pressable
            onPress={handleSendOtp}
            disabled={!isValid || isAnyLoading}
            style={({ pressed }) => [
              styles.button,
              (!isValid || isAnyLoading) && styles.buttonDisabled,
              pressed && isValid && styles.buttonPressed,
            ]}
          >
            <Text style={[styles.buttonText, (!isValid || isAnyLoading) && styles.buttonTextDisabled]}>
              {loading ? 'Sending...' : 'Send OTP'}
            </Text>
          </Pressable>

          {Platform.OS !== 'web' && (
            <Text style={styles.demoHint}>📱 Demo mode — any 6-digit OTP will work</Text>
          )}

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
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 4,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 13,
    color: colors.textSecondary,
    paddingHorizontal: 12,
  },
  googleButton: {
    flexDirection: 'row',
    backgroundColor: colors.cardAlt,
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  googleIcon: {
    fontFamily: fonts.sora.bold,
    fontSize: 18,
    color: '#DB4437',
    marginRight: 10,
  },
  googleButtonText: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 15,
    color: colors.textPrimary,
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
  errorText: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.error,
    marginBottom: 12,
    marginTop: -4,
  },
  demoHint: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 16,
  },
  recaptchaContainer: {
    position: 'absolute',
    bottom: 0,
    opacity: 0,
    height: 0,
  },
});
