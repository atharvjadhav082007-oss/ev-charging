import { auth } from './config';
import {
  signInWithPhoneNumber,
  PhoneAuthProvider,
  signInWithCredential,
  signOut as firebaseSignOut,
  ConfirmationResult,
} from 'firebase/auth';

let confirmationResult: ConfirmationResult | null = null;

export const sendOtp = async (phoneNumber: string): Promise<boolean> => {
  try {
    // In demo mode, we simulate OTP sending
    console.log(`[Demo] OTP sent to ${phoneNumber}`);
    return true;
  } catch (error) {
    console.error('Error sending OTP:', error);
    return false;
  }
};

export const verifyOtp = async (otp: string): Promise<boolean> => {
  try {
    // In demo mode, accept any 6-digit OTP
    if (otp.length === 6) {
      console.log('[Demo] OTP verified successfully');
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error verifying OTP:', error);
    return false;
  }
};

export const signOut = async (): Promise<void> => {
  try {
    await firebaseSignOut(auth);
  } catch (error) {
    console.log('[Demo] Sign out');
  }
};
