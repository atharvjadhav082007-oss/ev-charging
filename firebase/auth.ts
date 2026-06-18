import { auth } from './config';
import {
  signInWithPhoneNumber,
  RecaptchaVerifier,
  signOut as firebaseSignOut,
  ConfirmationResult,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { Platform } from 'react-native';

let confirmationResult: ConfirmationResult | null = null;
let recaptchaVerifier: RecaptchaVerifier | null = null;

/**
 * Initialize invisible reCAPTCHA for web platform.
 * Must be called once before sendOtp on web.
 * On mobile (Expo Go), phone auth is simulated — real native
 * phone auth requires a dev build with @react-native-firebase/auth.
 */
export const initRecaptcha = () => {
  if (Platform.OS !== 'web') return;

  try {
    // Clean up any existing verifier
    if (recaptchaVerifier) {
      recaptchaVerifier.clear();
      recaptchaVerifier = null;
    }

    recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
      size: 'invisible',
      callback: () => {
        console.log('[Firebase] reCAPTCHA solved');
      },
      'expired-callback': () => {
        console.log('[Firebase] reCAPTCHA expired, reinitializing...');
        initRecaptcha();
      },
    });
  } catch (error) {
    console.error('[Firebase] reCAPTCHA init error:', error);
  }
};

/**
 * Send OTP to the given phone number.
 * - On web: uses real Firebase signInWithPhoneNumber with reCAPTCHA
 * - On mobile (Expo Go): uses a demo simulation (any 6-digit code works)
 *
 * Returns a confirmation result object that can verify the OTP code.
 */
export const sendOtp = async (phoneNumber: string): Promise<ConfirmationResult> => {
  // ── WEB: Real Firebase Phone Auth ──
  if (Platform.OS === 'web') {
    try {
      if (!recaptchaVerifier) {
        initRecaptcha();
      }

      const result = await signInWithPhoneNumber(auth, phoneNumber, recaptchaVerifier!);
      confirmationResult = result;
      console.log('[Firebase] OTP sent successfully to:', phoneNumber);
      return result;
    } catch (error: any) {
      console.error('[Firebase] Error sending OTP:', error?.message || error);
      // Clean up verifier on error so it can be re-initialized
      if (recaptchaVerifier) {
        recaptchaVerifier.clear();
        recaptchaVerifier = null;
      }
      throw error;
    }
  }

  // ── MOBILE (Expo Go): Demo Simulation ──
  // Real phone auth on mobile requires a dev build with @react-native-firebase/auth.
  // This mock lets you test the full UI flow.
  console.log(`[Demo] Simulated sending OTP to: ${phoneNumber}`);
  console.log(`[Demo] Use any 6-digit code to proceed (e.g. 123456)`);

  const fakeResult = {
    verificationId: `demo-${Date.now()}`,
    confirm: async (code: string) => {
      if (code.length === 6) {
        console.log('[Demo] OTP verified successfully');
        return { user: { phoneNumber, uid: `demo-user-${Date.now()}` } as unknown as User };
      }
      throw new Error('OTP must be 6 digits');
    },
  } as unknown as ConfirmationResult;

  confirmationResult = fakeResult;
  return fakeResult;
};

/**
 * Verify the OTP code entered by the user.
 * - On web: uses real Firebase confirmation
 * - On mobile: accepts any 6-digit code in demo mode
 *
 * Returns the Firebase User on success, null on failure.
 */
export const verifyOtp = async (otp: string): Promise<User | null> => {
  if (!confirmationResult) {
    console.error('[Auth] No confirmation result — call sendOtp first');
    return null;
  }

  try {
    const credential = await confirmationResult.confirm(otp);
    console.log('[Auth] User verified:', credential.user?.phoneNumber || 'demo');
    confirmationResult = null; // Clean up after successful verification
    return credential.user;
  } catch (error: any) {
    console.error('[Auth] OTP verification failed:', error?.message || error);
    return null;
  }
};

/**
 * Sign out the current user from Firebase Auth.
 */
export const signOut = async (): Promise<void> => {
  try {
    await firebaseSignOut(auth);
    confirmationResult = null;
    console.log('[Auth] User signed out');
  } catch (error) {
    console.log('[Auth] Sign out (local only)');
  }
};

/**
 * Listen for Firebase auth state changes.
 * Returns an unsubscribe function.
 */
export const onAuthChanged = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, callback);
};
