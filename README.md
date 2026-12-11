# ChargeGo

ChargeGo is an EV Charging Slot Booking and Smart Range Assistant mobile application built for the Indian market with React Native, Expo SDK 56, TypeScript, Firebase Firestore, and 100% free OpenStreetMap APIs.

---

## 📱 Key Features

### 🔐 1. Authentication & Onboarding
- **Google Sign-In:** Firebase Auth + `expo-auth-session` on mobile and `signInWithPopup` on web.
- **Phone OTP Sign-In:** Firebase Phone Auth with Demo Mode fallback on mobile.
- **Vehicle Onboarding:** Select vehicle category (`Car`, `Bike`, `Scooty`, `E-Rickshaw`), brand/model, and Indian RTO registration number.

### 🧠 2. On-Device Smart Features (Zero Paid APIs)
- **Best Match Card:** Recommends the top compatible station on Home using weighted distance, charger-speed fit, and live/baseline queue risk (`Low crowd until X PM`), with `"Why this?"` chips and one-tap pre-selected slot booking.
- **Range Rescue Mode (`<= 20%` Battery):** Calculates reachable range with traffic (`0.85`) and Car A/C (`-0.07`) factors, fetches road distance via public OSRM (`3s` timeout + `1.3×` Haversine fallback), enforces a `5%` arrival reserve, and provides eco-driving speed, ETA, and one-tap Google/Apple Maps directions.
- **Persisted Battery % Stepper:** Adjust battery % directly on Home (`AsyncStorage` persisted) with 22kW/50kW time and cost estimates.

### 🗺️ 3. Free OpenStreetMap Discovery & Maps
- **Cross-Platform Maps:** Leaflet inside `react-native-webview` (works in Expo Go without native builds) and `react-leaflet` on web.
- **Zero-Key Station & POI Search:** Uses OpenStreetMap **Photon** + **Nominatim** for EV charging stations, city search, and nearby cafés/restaurants/parks (`While You Charge`).

### 🔌 4. Real-Time Slot Booking & Greenest Slot
- **Live Slot Locking:** Global Firestore `onSnapshot` listener locks booked 30-minute slots across users.
- **Greenest & Fastest Badges:** `TimeSlotGrid` highlights **`🌱 Greenest Slot`** (10:00–16:00 solar window + low crowd) and **`⚡ Fastest`** (lowest expected wait), with a 7 PM peak comparison estimate.
- **QR Confirmation & Trips:** Animated confirmation with QR code, plus Upcoming/Past trips and real Firestore cancellation.

### 📊 5. Real Analytics & Offline Support
- **Real User Stats:** Computes total sessions, total kWh, CO₂ saved vs petrol, ₹ saved vs petrol, monthly/network charts, charging-hour histogram, and natural-language insights from your Firestore bookings.
- **Offline Cache:** Caches stations and bookings in `AsyncStorage` and displays an **`Offline`** badge when disconnected.

---

## 🛠️ Tech Stack

- **Framework:** React Native (`0.85.3`) + Expo SDK 56 (`expo-router` v56) + TypeScript
- **State & Storage:** Zustand + `@react-native-async-storage/async-storage`
- **Backend:** Firebase Authentication + Cloud Firestore
- **Maps & Routing (Free):** OpenStreetMap (Leaflet, Photon, Nominatim, OSRM)
- **Charts & Icons:** `react-native-svg`, `lucide-react-native`, `react-native-qrcode-svg`

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+; tested on v25)
- Expo Go (SDK 56) on Android/iOS, or an Android emulator / web browser

### Installation
```powershell
cd "d:\LAST  ASEP\asep _progress\chargeGo"
npm install --legacy-peer-deps
```

### Environment Variables (`.env`)
Configure your Firebase and Google OAuth keys in `.env`:
```env
EXPO_PUBLIC_FIREBASE_API_KEY=...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=...
EXPO_PUBLIC_FIREBASE_PROJECT_ID=...
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=...
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
EXPO_PUBLIC_FIREBASE_APP_ID=...
EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID=...

EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=...
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=...
```
*(No Google Maps or OpenStreetMap API key is required for map tiles, station search, or routing.)*

---

## 🏃 Running & Testing

```powershell
# Start Metro dev server (Expo Go)
npx expo start -c

# Start with tunnel (if phone and PC are on different networks)
npx expo start --tunnel -c

# Run on Android / Web
npm run android
npm run web

# TypeScript check & Unit tests
npx tsc --noEmit
npm test

# Optional: Seed or clear 4 weeks of demo bookings (isDemo: true)
npm run seed:demo
npm run seed:clear
```

### Building an Android APK (EAS)
```powershell
eas login
eas env:push --environment preview
eas build -p android --profile preview
```

---

## 📁 Directory Structure

```text
chargeGo/
├── app/                    # Expo Router screens ((auth), (tabs), profile, station)
├── components/             # Map, booking, charts, rescue modal, and UI components
├── constants/              # Light theme color tokens and font definitions
├── data/                   # Station fallbacks and Indian EV vehicle database
├── firebase/               # Firebase initialization, auth, user profile, and bookings
├── hooks/                  # Persisted battery state, cached bookings, nearby stations
├── lib/                    # Pure typed logic (config, rangeRescue, queueRisk, stationScoring, greenestSlot, impact)
├── scripts/                # Demo Firestore seeding CLI (seedDemo.mjs)
├── services/               # Free OpenStreetMap (Photon + Nominatim) service
├── store/                  # Zustand stores (Auth, Booking, Vehicle)
├── firestore.indexes.json  # Composite Firestore indexes for bookings queries
└── FEATURE_STATUS.md       # Detailed feature & implementation audit
```

---

## 📜 License

Distributed under the MIT License. See [LICENSE](LICENSE) for more details.
