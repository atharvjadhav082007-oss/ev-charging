import { db } from './config';
import { collection, doc, addDoc, getDocs, query, where, updateDoc } from 'firebase/firestore';
import { bookings as dummyBookings, activeSession as dummySession } from '../data/dummyData';
import type { Booking, ActiveSession } from '../data/dummyData';

export const fetchBookings = async (userId: string): Promise<Booking[]> => {
  try {
    const bookingsRef = collection(db, 'bookings');
    const q = query(bookingsRef, where('userId', '==', userId));
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
      return dummyBookings;
    }
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
  } catch (error) {
    return dummyBookings;
  }
};

export const createBooking = async (booking: Omit<Booking, 'id'>): Promise<string> => {
  try {
    const bookingsRef = collection(db, 'bookings');
    const docRef = await addDoc(bookingsRef, booking);
    return docRef.id;
  } catch (error) {
    const demoId = `bk-${Date.now()}`;
    console.log('[Demo] Booking created:', demoId);
    return demoId;
  }
};

export const fetchActiveSession = async (userId: string): Promise<ActiveSession | null> => {
  try {
    return dummySession;
  } catch (error) {
    return dummySession;
  }
};

export const stopSession = async (sessionId: string): Promise<boolean> => {
  try {
    console.log('[Demo] Session stopped:', sessionId);
    return true;
  } catch (error) {
    return false;
  }
};
