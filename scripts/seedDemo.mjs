/**
 * Optional CLI tooling to seed or clear ~4 weeks of realistic demo bookings
 * flagged with `isDemo: true` for queue-risk and stats demonstrations.
 *
 * Usage:
 *   npm run seed:demo
 *   npm run seed:clear
 */
import fs from 'node:fs';
import path from 'node:path';
import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  query,
  where,
} from 'firebase/firestore';

function loadEnv() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnv();

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function formatDate(d) {
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

const DEMO_STATIONS = [
  { id: 'station-1', name: 'Tata Power — Phoenix Mall', network: 'Tata Power', connector: 'CCS2', powerKw: 50 },
  { id: 'station-2', name: 'EESL Charging Hub — Hinjewadi', network: 'EESL', connector: 'CCS2', powerKw: 60 },
  { id: 'station-3', name: 'Ather Grid — Koregaon Park', network: 'Ather', connector: 'Type2', powerKw: 7.4 },
  { id: 'station-4', name: 'ChargeZone — Baner Road', network: 'ChargeZone', connector: 'CCS2', powerKw: 50 },
  { id: 'station-5', name: 'Reliance BP Pulse — Wakad', network: 'Jio-bp', connector: 'CCS2', powerKw: 120 },
];

const PEAK_SLOTS = ['9:00 AM', '9:30 AM', '5:30 PM', '6:00 PM', '6:30 PM', '7:00 PM', '7:30 PM', '8:00 PM'];
const OFFPEAK_SLOTS = ['11:00 AM', '12:30 PM', '2:00 PM', '3:00 PM'];

async function seedDemo() {
  const targetUserId = process.env.SEED_USER_ID || 'anonymous';
  const bookingsRef = collection(db, 'bookings');
  const now = new Date();
  let created = 0;

  for (let daysAgo = 27; daysAgo >= 0; daysAgo--) {
    const date = new Date(now);
    date.setDate(now.getDate() - daysAgo);
    const dateStr = formatDate(date);

    // 2-3 bookings per day across stations to form realistic weekday/hour queue patterns
    for (let i = 0; i < 2; i++) {
      const station = DEMO_STATIONS[(daysAgo + i) % DEMO_STATIONS.length];
      const usePeak = (daysAgo + i) % 3 !== 0;
      const slotList = usePeak ? PEAK_SLOTS : OFFPEAK_SLOTS;
      const timeSlot = slotList[(daysAgo + i) % slotList.length];
      const kwhUsed = Math.round(station.powerKw * 0.45);
      const cost = kwhUsed * 18;

      await addDoc(bookingsRef, {
        userId: daysAgo % 4 === 0 ? targetUserId : `demo-driver-${(daysAgo + i) % 3}`,
        stationId: station.id,
        stationName: station.name,
        network: station.network,
        date: dateStr,
        timeSlot,
        connector: station.connector,
        powerKw: station.powerKw,
        kwhUsed,
        estimatedKwh: kwhUsed,
        cost,
        status: daysAgo === 0 ? 'Upcoming' : 'Completed',
        isDemo: true,
      });
      created++;
    }
  }

  console.log(`Seeded ${created} demo bookings (isDemo: true).`);
  process.exit(0);
}

async function clearDemo() {
  const bookingsRef = collection(db, 'bookings');
  const q = query(bookingsRef, where('isDemo', '==', true));
  const snap = await getDocs(q);
  let deleted = 0;
  for (const item of snap.docs) {
    await deleteDoc(doc(db, 'bookings', item.id));
    deleted++;
  }
  console.log(`Cleared ${deleted} demo bookings.`);
  process.exit(0);
}

const mode = process.argv[2];
if (mode === 'clear') {
  clearDemo().catch((err) => {
    console.error(err);
    process.exit(1);
  });
} else {
  seedDemo().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
