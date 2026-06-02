import { create } from 'zustand';
import { userProfile } from '../data/dummyData';

interface AuthState {
  user: typeof userProfile | null;
  isAuthenticated: boolean;
  phoneNumber: string;
  isLoading: boolean;
  login: (phone: string) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
  setPhone: (phone: string) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  phoneNumber: '',
  isLoading: false,
  login: (phone: string) => set({
    user: { ...userProfile, phone },
    isAuthenticated: true,
    phoneNumber: phone,
  }),
  logout: () => set({
    user: null,
    isAuthenticated: false,
    phoneNumber: '',
  }),
  setLoading: (loading: boolean) => set({ isLoading: loading }),
  setPhone: (phone: string) => set({ phoneNumber: phone }),
}));
