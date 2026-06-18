import { db } from './config';
import { collection, doc, addDoc, getDocs, query, where, updateDoc, onSnapshot } from 'firebase/firestore';
import type { Booking, ActiveSession } from '../data/dummyData';

export const listenToBookings = (
  onUpdate: (bookings: Booking[]) => void,
  onError?: (error: Error) => void
) => {
  const bookingsRef = collection(db, 'bookings');
  
  // Listen to ALL bookings so TimeSlotGrid can globally lock slots across users
  return onSnapshot(bookingsRef, (snapshot) => {
    const bookings = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
    onUpdate(bookings);
  }, (error) => {
    console.error('[Firebase] Bookings listener error:', error);
    if (onError) onError(error as Error);
  });
};

export const createBooking = async (booking: Omit<Booking, 'id'>): Promise<string> => {
  try {
    const bookingsRef = collection(db, 'bookings');
    const docRef = await addDoc(bookingsRef, booking);
    return docRef.id;
  } catch (error) {
    console.error('[Firebase] Create booking failed:', error);
    throw error;
  }
};

export const stopSession = async (bookingId: string): Promise<boolean> => {
  try {
    const bookingRef = doc(db, 'bookings', bookingId);
    await updateDoc(bookingRef, { status: 'Completed' });
    return true;
  } catch (error) {
    console.error('[Firebase] Stop session failed:', error);
    return false;
  }
};

export const cancelBooking = async (bookingId: string): Promise<boolean> => {
  try {
    const bookingRef = doc(db, 'bookings', bookingId);
    await updateDoc(bookingRef, { status: 'Cancelled' });
    return true;
  } catch (error) {
    console.error('[Firebase] Cancel booking failed:', error);
    return false;
  }
};
