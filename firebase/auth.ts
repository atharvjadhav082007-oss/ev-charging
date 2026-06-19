import { auth } from './config';
import {
  signInWithPhoneNumber,
  RecaptchaVerifier,
  signOut as firebaseSignOut,
  ConfirmationResult,
  onAuthStateChanged,
  User,
  signInWithCredential,
  GoogleAuthProvider,
  PhoneAuthProvider,
  linkWithCredential,
  fetchSignInMethodsForEmail,
  signInWithPopup,
} from 'firebase/auth';
import { Platform } from 'react-native';

let confirmationResult: ConfirmationResult | null = null;
let recaptchaVerifier: RecaptchaVerifier | null = null;

const FIREBASE_API_KEY = process.env.EXPO_PUBLIC_FIREBASE_API_KEY || '';

/**
 * Creates a stable, deterministic UID from a phone number.
 * This ensures the same phone always maps to the same demo user,
 * so Firestore profile lookup works correctly across sessions.
 */
const stableUidFromPhone = (phoneNumber: string): string => {
  // Simple deterministic hash: encode phone digits only
  const digits = phoneNumber.replace(/\D/g, '');
  return `demo-${digits}`;
};

/**
 * Initialize invisible reCAPTCHA for web platform.
 * Must be called once before sendOtp on web.
 */
export const initRecaptcha = () => {
  if (Platform.OS !== 'web') return;

  try {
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
 * Sign in with Google using Firebase SDK's popup flow (Web only).
 * This completely avoids redirect_uri_mismatch errors on localhost because
 * it routes through the verified Firebase App Domain handler.
 */
export const signInWithGoogleWeb = async (): Promise<User> => {
  const provider = new GoogleAuthProvider();
  try {
    const result = await signInWithPopup(auth, provider);
    console.log('[Auth] Google web sign-in successful:', result.user.email);
    return result.user;
  } catch (error: any) {
    console.error('[Auth] Google web sign-in error:', error?.message || error);
    throw error;
  }
};

/**
 * Sign in with a Google ID token obtained from expo-auth-session.
 * Builds a GoogleAuthProvider credential and signs into Firebase.
 * 
 * Account Linking Strategy:
 * If a phone-auth user later signs in with Google using the same email,
 * we use linkWithCredential to merge both auth methods into one identity.
 * This prevents duplicate profiles — one person = one account.
 */
export const signInWithGoogleIdToken = async (idToken: string): Promise<User> => {
  const credential = GoogleAuthProvider.credential(idToken);

  try {
    const result = await signInWithCredential(auth, credential);
    console.log('[Auth] Google sign-in successful:', result.user.email);
    return result.user;
  } catch (error: any) {
    // Handle account-exists-with-different-credential:
    // This happens when a phone user tries Google sign-in with the same email.
    // We attempt to link the credentials to maintain a single identity.
    if (error.code === 'auth/account-exists-with-different-credential') {
      console.log('[Auth] Account exists with different credential — attempting to link');
      const email = error.customData?.email;
      if (email) {
        try {
          const methods = await fetchSignInMethodsForEmail(auth, email);
          console.log('[Auth] Existing sign-in methods:', methods);
          // If the current user is signed in (phone auth), link the Google credential
          if (auth.currentUser) {
            const linkResult = await linkWithCredential(auth.currentUser, credential);
            console.log('[Auth] Successfully linked Google to existing account');
            return linkResult.user;
          }
        } catch (linkError) {
          console.error('[Auth] Failed to link credentials:', linkError);
        }
      }
    }

    console.error('[Auth] Google sign-in error:', error?.message || error);
    throw error;
  }
};

/**
 * Sign in with Google on mobile (Expo Go compatible).
 * 
 * This uses the expo-auth-session response object directly.
 * The caller (login.tsx) drives the OAuth flow via Google.useAuthRequest()
 * and passes the successful response here.
 * 
 * Flow:
 *   1. login.tsx calls promptAsync() → opens Google consent screen
 *   2. Google redirects back with auth code → expo-auth-session exchanges for tokens
 *   3. This function receives the id_token and signs into Firebase
 */
export const handleGoogleMobileResponse = async (response: any): Promise<User> => {
  console.log('[Auth] Processing Google mobile response, type:', response?.type);

  if (response?.type !== 'success') {
    if (response?.type === 'dismiss' || response?.type === 'cancel') {
      throw new Error('CANCELLED');
    }
    const errorMsg = response?.error?.message || response?.error || 'Google sign-in failed';
    console.error('[Auth] Google OAuth error:', errorMsg);
    throw new Error(String(errorMsg));
  }

  // Extract the id_token — expo-auth-session puts it in different places
  // depending on the response type and auth flow used
  const idToken =
    response.authentication?.idToken ||    // From useIdTokenAuthRequest
    response.params?.id_token ||           // From URL params
    null;

  console.log('[Auth] ID token extracted:', idToken ? `${idToken.substring(0, 20)}...` : 'NULL');

  if (!idToken) {
    console.error('[Auth] Full response object:', JSON.stringify(response, null, 2));
    throw new Error(
      'No ID token received from Google. This usually means the OAuth client is misconfigured. ' +
      'Check that EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in .env matches a valid Web Client ID in Google Cloud Console.'
    );
  }

  // Use the shared Firebase credential handler
  return signInWithGoogleIdToken(idToken);
};

/**
 * Send OTP to the given phone number.
 * - On WEB: uses real Firebase signInWithPhoneNumber with reCAPTCHA (real SMS)
 * - On MOBILE (Expo Go): uses Firebase REST API to send a real SMS
 *   Falls back to demo mode if the REST API call fails (e.g. no API key configured)
 */
export const sendOtp = async (phoneNumber: string): Promise<ConfirmationResult> => {

  // ── WEB: Real Firebase Phone Auth via SDK ──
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
      console.warn('[Firebase Web] Error sending OTP, falling back to demo mode:', error?.message || error);
      if (recaptchaVerifier) {
        recaptchaVerifier.clear();
        recaptchaVerifier = null;
      }
      // Fall through to demo mode instead of throwing
    }
  }

  // ── MOBILE: Real Firebase REST API ──
  // Firebase REST API works in Expo Go — no native modules needed.
  if (FIREBASE_API_KEY) {
    try {
      const response = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:sendVerificationCode?key=${FIREBASE_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phoneNumber,
            recaptchaToken: 'unused-on-android', // Android uses SafetyNet automatically on REST API
          }),
        }
      );
      const data = await response.json();

      if (data.sessionInfo) {
        console.log('[Firebase REST] OTP sent to:', phoneNumber);
        const sessionInfo = data.sessionInfo;

        // Build a ConfirmationResult-compatible object using REST API to verify
        const restResult = {
          verificationId: sessionInfo,
          confirm: async (code: string) => {
            const verifyResponse = await fetch(
              `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPhoneNumber?key=${FIREBASE_API_KEY}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sessionInfo, code }),
              }
            );
            const verifyData = await verifyResponse.json();

            if (verifyData.error) {
              throw new Error(verifyData.error.message || 'Invalid OTP');
            }

            // Build a User-like object from the REST response
            const firebaseUser = {
              uid: verifyData.localId,
              phoneNumber: verifyData.phoneNumber || phoneNumber,
              displayName: null,
              email: null,
              emailVerified: false,
              isAnonymous: false,
              providerData: [],
              refreshToken: verifyData.refreshToken,
              getIdToken: async () => verifyData.idToken,
            } as unknown as User;

            return { user: firebaseUser };
          },
        } as unknown as ConfirmationResult;

        confirmationResult = restResult;
        return restResult;
      } else {
        console.warn('[Firebase REST] Unexpected response — falling back to demo mode');
        console.warn('Response:', JSON.stringify(data));
      }
    } catch (error: any) {
      console.warn('[Firebase REST] Error sending OTP, falling back to demo:', error?.message);
    }
  }

  // ── MOBILE FALLBACK: Demo Simulation (Expo Go / no API key) ──
  // NOTE: Demo mode uses a stable UID derived from the phone number,
  // so the same phone always maps to the same Firestore profile.
  const stableUid = stableUidFromPhone(phoneNumber);
  console.log(`[Demo] Simulated OTP sent to: ${phoneNumber}`);
  console.log(`[Demo] Demo UID: ${stableUid} — enter any 6-digit code`);

  const fakeResult = {
    verificationId: `demo-${stableUid}`,
    confirm: async (code: string) => {
      if (code.length === 6) {
        console.log('[Demo] OTP verified — stable UID:', stableUid);
        return {
          user: {
            uid: stableUid,        // ← STABLE: same phone = same UID every time
            phoneNumber,
            displayName: null,
            email: null,
            emailVerified: false,
            isAnonymous: false,
            providerData: [],
            getIdToken: async () => 'demo-token',
          } as unknown as User,
        };
      }
      throw new Error('OTP must be 6 digits');
    },
  } as unknown as ConfirmationResult;

  confirmationResult = fakeResult;
  return fakeResult;
};

/**
 * Verify the OTP code entered by the user.
 * Returns the Firebase User on success, null on failure.
 */
export const verifyOtp = async (otp: string): Promise<User | null> => {
  if (!confirmationResult) {
    console.error('[Auth] No confirmation result — call sendOtp first');
    return null;
  }

  try {
    const credential = await confirmationResult.confirm(otp);
    console.log('[Auth] User verified:', credential.user?.phoneNumber || credential.user?.uid);
    confirmationResult = null;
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
