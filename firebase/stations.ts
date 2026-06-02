import { db } from './config';
import { collection, doc, getDocs, getDoc, query, where } from 'firebase/firestore';
import { stations as dummyStations } from '../data/dummyData';
import type { Station } from '../data/dummyData';

export const fetchStations = async (): Promise<Station[]> => {
  try {
    const stationsRef = collection(db, 'stations');
    const snapshot = await getDocs(stationsRef);
    if (snapshot.empty) {
      return dummyStations;
    }
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Station));
  } catch (error) {
    console.log('[Demo] Using dummy stations data');
    return dummyStations;
  }
};

export const fetchStationById = async (id: string): Promise<Station | null> => {
  try {
    const stationRef = doc(db, 'stations', id);
    const snapshot = await getDoc(stationRef);
    if (snapshot.exists()) {
      return { id: snapshot.id, ...snapshot.data() } as Station;
    }
    return dummyStations.find(s => s.id === id) || null;
  } catch (error) {
    return dummyStations.find(s => s.id === id) || null;
  }
};

export const fetchNearbyStations = async (lat: number, lng: number): Promise<Station[]> => {
  // In demo mode, return all stations sorted by mock distance
  return dummyStations;
};
