/**
 * Persisted battery % and A/C state backed by AsyncStorage.
 */
import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../lib/config';

export function useBatteryState(initialPct = 80) {
  const [batteryPct, setBatteryPctState] = useState<number>(initialPct);
  const [acOn, setAcOnState] = useState<boolean>(false);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [savedPct, savedAc] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.batteryPct),
          AsyncStorage.getItem(STORAGE_KEYS.acOn),
        ]);
        if (!mounted) return;
        if (savedPct !== null) {
          const parsed = parseInt(savedPct, 10);
          if (Number.isFinite(parsed)) {
            setBatteryPctState(Math.max(0, Math.min(100, parsed)));
          }
        }
        if (savedAc !== null) {
          setAcOnState(savedAc === 'true');
        }
      } catch {
        // Ignore storage read errors and use defaults
      } finally {
        if (mounted) setIsLoaded(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const setBatteryPct = useCallback((next: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(next)));
    setBatteryPctState(clamped);
    AsyncStorage.setItem(STORAGE_KEYS.batteryPct, String(clamped)).catch(() => {});
  }, []);

  const setAcOn = useCallback((next: boolean) => {
    setAcOnState(next);
    AsyncStorage.setItem(STORAGE_KEYS.acOn, String(next)).catch(() => {});
  }, []);

  return { batteryPct, setBatteryPct, acOn, setAcOn, isLoaded };
}
