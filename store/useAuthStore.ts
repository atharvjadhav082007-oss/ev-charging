import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { userProfile } from '../data/dummyData';

interface AuthState {
  user: typeof userProfile | null;
  isAuthenticated: boolean;
  phoneNumber: string;
  firebaseUid: string;
  isLoading: boolean;
  confirmationResult: any;
  _hasHydrated: boolean;
  login: (phone: string, uid?: string) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
  setPhone: (phone: string) => void;
  setConfirmationResult: (result: any) => void;
  setHasHydrated: (state: boolean) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      phoneNumber: '',
      firebaseUid: '',
      isLoading: false,
      confirmationResult: null,
      _hasHydrated: false,
      login: (phone: string, uid?: string) => set({
        user: { ...userProfile, phone },
        isAuthenticated: true,
        phoneNumber: phone,
        firebaseUid: uid || '',
      }),
      logout: () => set({
        user: null,
        isAuthenticated: false,
        phoneNumber: '',
        firebaseUid: '',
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
      // Only persist the data we need — skip functions and transient state
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        phoneNumber: state.phoneNumber,
        firebaseUid: state.firebaseUid,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
