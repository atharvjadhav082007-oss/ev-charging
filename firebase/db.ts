import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './config';
import { UserProfile } from '../data/dummyData';

/**
 * Upserts a user profile in Firestore.
 * - On first creation: sets `createdAt` timestamp
 * - On every call: updates `lastLoginAt` timestamp
 * - Uses merge: true so partial updates don't wipe existing fields
 */
export const upsertUserProfile = async (
  uid: string,
  data: Partial<UserProfile> & { authProvider?: string; photoURL?: string | null }
): Promise<void> => {
  try {
    const docRef = doc(db, 'users', uid);
    const docSnap = await getDoc(docRef);

    const payload: any = {
      ...data,
      lastLoginAt: serverTimestamp(),
    };

    // Only set createdAt on first creation
    if (!docSnap.exists()) {
      payload.createdAt = serverTimestamp();
    }

    await setDoc(docRef, payload, { merge: true });
    console.log('[Firestore] User profile upserted:', uid);
  } catch (error) {
    console.error('[Firestore] Error upserting user profile:', error);
    // Don't throw — upsert failures shouldn't block login flow
  }
};

/**
 * Saves or updates a user profile in Firestore (legacy — kept for backward compat)
 */
export const saveUserProfile = async (uid: string, profile: UserProfile): Promise<void> => {
  try {
    await setDoc(doc(db, 'users', uid), {
      ...profile,
      onboardingComplete: true,
      lastLoginAt: serverTimestamp(),
    }, { merge: true });
    console.log('[Firestore] User profile saved successfully:', uid);
  } catch (error) {
    console.error('[Firestore] Error saving user profile:', error);
    throw error;
  }
};

/**
 * Fetches a user profile from Firestore by UID
 */
export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  try {
    const docRef = doc(db, 'users', uid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return docSnap.data() as UserProfile;
    }
    return null;
  } catch (error) {
    console.error('[Firestore] Error fetching user profile:', error);
    return null;
  }
};
