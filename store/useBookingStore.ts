import { create } from 'zustand';
import {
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
  setBookings: (bookings: Booking[]) => void;
  addBooking: (booking: Booking) => void;
  setActiveSession: (session: ActiveSession | null) => void;
  toggleBookmark: (stationId: string) => void;
  setSelectedDate: (date: string) => void;
  setSelectedTime: (time: string) => void;
  setSelectedConnector: (connector: string) => void;
  setBookingStep: (step: number) => void;
}

export const useBookingStore = create<BookingState>((set) => ({
  activeBooking: null,
  bookings: [], // Now starts empty, fetched via Firebase
  activeSession: dummySession,
  bookmarkedIds: bookmarkedStationIds,
  selectedDate: '',
  selectedTime: '',
  selectedConnector: '',
  bookingStep: 0,
  setActiveBooking: (booking) => set({ activeBooking: booking }),
  setBookings: (bookings) => set({ bookings }),
  addBooking: (booking) => set((state) => ({
    // Optimistic update, Firebase listener will overwrite this anyway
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
}));
