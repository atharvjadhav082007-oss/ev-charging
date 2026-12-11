/**
 * Firestore bookings hook with AsyncStorage offline cache fallback.
 */
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { listenToBookings } from '../firebase/bookings';
import { useBookingStore } from '../store/useBookingStore';
import { STORAGE_KEYS } from '../lib/config';
import type { Booking } from '../data/dummyData';

export function useCachedBookings() {
  const bookings = useBookingStore((s) => s.bookings);
  const setBookings = useBookingStore((s) => s.setBookings);
  const [loading, setLoading] = useState<boolean>(bookings.length === 0);
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    // Load cached bookings immediately for fast startup & offline fallback
    AsyncStorage.getItem(STORAGE_KEYS.cachedBookings)
      .then((raw) => {
        if (!mounted || !raw) return;
        const parsed = JSON.parse(raw) as Booking[];
        if (Array.isArray(parsed) && useBookingStore.getState().bookings.length === 0) {
          setBookings(parsed);
          setLoading(false);
        }
      })
      .catch(() => {});

    const unsubscribe = listenToBookings(
      (liveBookings) => {
        if (!mounted) return;
        setBookings(liveBookings);
        setIsOffline(false);
        setError(null);
        setLoading(false);
        AsyncStorage.setItem(STORAGE_KEYS.cachedBookings, JSON.stringify(liveBookings)).catch(() => {});
      },
      (err) => {
        if (!mounted) return;
        setIsOffline(true);
        setError(err.message || 'Unable to sync bookings');
        setLoading(false);
      }
    );

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [setBookings]);

  return { bookings, loading, isOffline, error };
}
