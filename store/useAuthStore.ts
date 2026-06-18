import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { userProfile, UserProfile } from '../data/dummyData';
import { getUserProfile, saveUserProfile } from '../firebase/db';

interface AuthState {
  user: UserProfile | null;
  isAuthenticated: boolean;
  phoneNumber: string;
  firebaseUid: string;
  authProvider: 'google' | 'phone' | '';
  isLoading: boolean;
  confirmationResult: any;
  _hasHydrated: boolean;
  login: (phone: string, uid?: string, provider?: 'google' | 'phone') => void;
  setUser: (user: UserProfile | null) => void;
  fetchUserProfile: (uid: string) => Promise<UserProfile | null>;
  saveProfile: (profile: UserProfile) => Promise<void>;
  logout: () => void;
  setLoading: (loading: boolean) => void;
  setPhone: (phone: string) => void;
  setConfirmationResult: (result: any) => void;
  setHasHydrated: (state: boolean) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      phoneNumber: '',
      firebaseUid: '',
      authProvider: '',
      isLoading: false,
      confirmationResult: null,
      _hasHydrated: false,
      login: (phone: string, uid?: string, provider?: 'google' | 'phone') => set({
        isAuthenticated: true,
        phoneNumber: phone,
        firebaseUid: uid || '',
        authProvider: provider || 'phone',
      }),
      setUser: (user: UserProfile | null) => set({ user }),
      fetchUserProfile: async (uid: string) => {
        set({ isLoading: true });
        try {
          const profile = await getUserProfile(uid);
          if (profile) {
            set({ user: profile });
          }
          return profile;
        } catch (error) {
          console.error('[AuthStore] Error fetching profile:', error);
          return null;
        } finally {
          set({ isLoading: false });
        }
      },
      saveProfile: async (profile: UserProfile) => {
        const uid = get().firebaseUid;
        if (!uid) throw new Error('No firebaseUid found in auth store');
        set({ isLoading: true });
        try {
          await saveUserProfile(uid, profile);
          set({ user: profile });
        } catch (error) {
          console.error('[AuthStore] Error saving profile:', error);
          throw error;
        } finally {
          set({ isLoading: false });
        }
      },
      logout: () => set({
        user: null,
        isAuthenticated: false,
        phoneNumber: '',
        firebaseUid: '',
        authProvider: '',
        confirmationResult: null,
      }),
      setLoading: (loading: boolean) => set({ isLoading: loading }),
      setPhone: (phone: string) => set({ phoneNumber: phone }),
      setConfirmationResult: (result: any) => set({ confirmationResult: result }),
      setHasHydrated: (state: boolean) => set({ _hasHydrated: state }),
    }),
    {
      name: 'chargego-auth',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        phoneNumber: state.phoneNumber,
        firebaseUid: state.firebaseUid,
        authProvider: state.authProvider,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
