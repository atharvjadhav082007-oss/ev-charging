import { create } from 'zustand';
import {
  bookings as dummyBookings,
  activeSession as dummySession,
  bookmarkedStationIds,
} from '../data/dummyData';
import type { Booking, ActiveSession } from '../data/dummyData';

interface BookingState {
  activeBooking: Booking | null;
  bookings: Booking[];
  activeSession: ActiveSession | null;
  bookmarkedIds: string[];
  selectedDate: string;
  selectedTime: string;
  selectedConnector: string;
  bookingStep: number;
  setActiveBooking: (booking: Booking | null) => void;
  addBooking: (booking: Booking) => void;
  setActiveSession: (session: ActiveSession | null) => void;
  toggleBookmark: (stationId: string) => void;
  setSelectedDate: (date: string) => void;
  setSelectedTime: (time: string) => void;
  setSelectedConnector: (connector: string) => void;
  setBookingStep: (step: number) => void;
  loadDummyData: () => void;
}

export const useBookingStore = create<BookingState>((set) => ({
  activeBooking: null,
  bookings: dummyBookings,
  activeSession: dummySession,
  bookmarkedIds: bookmarkedStationIds,
  selectedDate: '',
  selectedTime: '',
  selectedConnector: '',
  bookingStep: 0,
  setActiveBooking: (booking) => set({ activeBooking: booking }),
  addBooking: (booking) => set((state) => ({
    bookings: [...state.bookings, booking],
  })),
  setActiveSession: (session) => set({ activeSession: session }),
  toggleBookmark: (stationId) => set((state) => ({
    bookmarkedIds: state.bookmarkedIds.includes(stationId)
      ? state.bookmarkedIds.filter((id) => id !== stationId)
      : [...state.bookmarkedIds, stationId],
  })),
  setSelectedDate: (date) => set({ selectedDate: date }),
  setSelectedTime: (time) => set({ selectedTime: time }),
  setSelectedConnector: (connector) => set({ selectedConnector: connector }),
  setBookingStep: (step) => set({ bookingStep: step }),
  loadDummyData: () => set({
    bookings: dummyBookings,
    activeSession: dummySession,
    bookmarkedIds: bookmarkedStationIds,
  }),
}));
