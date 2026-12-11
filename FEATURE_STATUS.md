# ChargeGo — App Status & Run Guide

## 1. How to Run the App

The app lives inside the `chargeGo` folder (not the parent workspace folder). Dependencies (`node_modules`) and environment keys (`.env`) are already set up.

### Step 1: Open terminal in `chargeGo`
```powershell
cd "d:\LAST  ASEP\asep _progress\chargeGo"
```

### Step 2: Start the app
- **On your phone using Expo Go (Recommended):**
  ```powershell
  npm start
  ```
  Scan the QR code with **Expo Go** (Android) or Camera (iOS). Both devices must be on the same Wi-Fi.
- **If phone and PC are on different networks (Tunnel mode):**
  ```powershell
  npx expo start --tunnel
  ```
- **On Android Emulator / USB device:**
  ```powershell
  npm run android
  ```
- **In Web Browser:**
  ```powershell
  npm run web
  ```

### Step 3: Useful Testing Tips
- **Login:** Use **Continue with Google**, or enter a 10-digit **Phone Number** (on mobile, if SMS fails, Demo Mode lets any 6-digit OTP work).
- **Database Permissions:** If you see a `"Database Error"` popup, check Firebase Console → Firestore Database → Rules and ensure read/write is enabled for testing (`allow read, write: if true;`).
- **Quick Firestore Check:** Run `node testFirebase.js` inside `chargeGo` to verify bookings can be read from Firestore.

---

## 2. Quick Status Overview

| Feature | Status | What Happens Right Now |
| :--- | :--- | :--- |
| **Splash & Auto-Login** | Partial | Remembers login and loads profile, but skips onboarding check if setup wasn't finished. |
| **Google Sign-In** | Working | Works on Web and Mobile; saves user profile in Firestore. |
| **Phone OTP Login** | Partial | Works via Demo Mode (any 6-digit OTP), but **Resend OTP button does nothing**. |
| **Onboarding** | Partial | Saves user & vehicle to Firestore, but **battery size (`batteryKwh`) always saves as `0`**. |
| **Home Dashboard** | Working | Shows vehicle carousel, charge time/cost estimate, and live nearby EV stations via GPS + Google Places. |
| **Map (Android / iOS)** | Working | Interactive Leaflet map works in Expo Go with GPS, Google Places pins, and city search. |
| **Map (Web Browser)** | Not Working | Map loads, but **station pins do not show up** on Web. |
| **Map Filters** | Not Working | Filter bottom sheet exists in code, but **no filter button is connected** on the map. |
| **Station Details** | Partial | Local stations show dummy data; Google Places stations fetch live nearby cafes/parks and open Google Maps. |
| **Slot Booking** | Partial | Real-time slot locking and booking creation in Firestore work, but **payment is fake** and **8 demo slots are always blocked**. |
| **Trips Tab** | Working | Shows Upcoming & Past bookings from Firestore; **Cancel Booking** updates Firestore. |
| **Live Charging Screen** | Not Working | Screen is **unreachable** from the app, shows dummy data, and has a TypeScript error. |
| **Stats / Analytics Tab** | Demo Only | Charts look complete, but all numbers come from **hardcoded dummy data**. |
| **Manage / Add Vehicles** | Partial | Add, delete, and switch active vehicle save to Firestore, but added vehicles save `0 kWh`. |
| **Payment Methods & Add Card** | Not Working | UPI/Wallet buttons do nothing; **Add Card form discards card info** on save. |
| **Profile Settings** | Partial | Logout works; Notifications toggle doesn't save; **Help & Support button does nothing**. |
| **TypeScript Check** | Failing | `npx tsc --noEmit` reports **3 errors**. |

---

## 3. What Is Working

### Sign-In & Profile Sync
- **Google Sign-In:** Works on Web (`signInWithPopup`) and Mobile (`expo-auth-session`), creates/updates the user in Firestore (`users/{uid}`), and routes to onboarding or dashboard ([login.tsx](app/(auth)/login.tsx), [auth.ts](firebase/auth.ts)).
- **Session Persistence:** Keeps the user logged in across app restarts using `AsyncStorage` ([useAuthStore.ts](store/useAuthStore.ts)).
- **Logout:** Signs out of Firebase and clears saved local auth state on both Mobile and Web ([profile.tsx](app/(tabs)/profile.tsx)).

### Dashboard & Discovery
- **Nearby EV Stations (Home):** Uses real GPS (`expo-location`) + Google Places API to show nearby charging stations sorted by distance, with automatic fallback to sample Pune stations ([index.tsx](app/(tabs)/index.tsx)).
- **Charging Estimator:** Interactive battery % editor calculates estimated 22kW time, 50kW time, and charging cost in ₹ ([index.tsx](app/(tabs)/index.tsx)).
- **Native Map & City Search:** Displays interactive Leaflet map inside `WebView` (works in Expo Go without native builds), searches any city via OpenStreetMap Nominatim, shows pins, and opens a bottom preview sheet ([Map.tsx](components/Map.tsx), [map.tsx](app/(tabs)/map.tsx)).
- **External Station POIs:** Finds restaurants, cafés, parks, and malls within 1 km of a Google Places station and opens directions in Google Maps ([external.tsx](app/station/external.tsx)).

### Bookings & Trips
- **Live Slot Locking:** Reads all bookings in real time from Firestore (`onSnapshot`) and blocks already-booked slots on that station and date ([_layout.tsx](app/_layout.tsx), [TimeSlotGrid.tsx](components/booking/TimeSlotGrid.tsx)).
- **Create & Cancel Bookings:** Saves new bookings to Firestore ([booking.tsx](app/station/booking.tsx)), displays an animated confirmation + QR code ([success.tsx](app/station/success.tsx)), lists them under Upcoming/Past, and lets users cancel bookings in Firestore ([trips.tsx](app/(tabs)/trips.tsx)).
- **Vehicle CRUD:** Users can add vehicles, switch their active vehicle, and delete vehicles with changes saved to Firestore ([manage-vehicles.tsx](app/profile/manage-vehicles.tsx), [add-vehicle.tsx](app/profile/add-vehicle.tsx)).

---

## 4. What Is Partially Working / Demo-Backed

- **Phone OTP Login:** Falls back to Demo Mode where any 6-digit OTP works (`demo-<phone>`), and phone-authenticated users do not get a real Firebase Auth SDK session—so Firestore currently relies on open security rules ([auth.ts](firebase/auth.ts)).
- **Vehicle Battery Capacity:** Onboarding and Add Vehicle save `batteryKwh: 0` because [vehicleDatabase.ts](data/vehicleDatabase.ts) only lists model names without battery kWh. Dashboard masks this by defaulting to `30 kWh`, while Profile displays `0 kWh` ([onboarding-details.tsx](app/(auth)/onboarding-details.tsx), [add-vehicle.tsx](app/profile/add-vehicle.tsx)).
- **Dashboard Battery %:** Editing your current battery % works visually, but resets to `80%` on reload because it is not saved ([index.tsx](app/(tabs)/index.tsx)).
- **Bookmarks:** Bookmarking a station works during the session, but resets when the app restarts ([useBookingStore.ts](store/useBookingStore.ts)).
- **Booking Payment & Slots:**
  - Selecting UPI/Card/Wallet does not open any real payment gateway; tapping Pay immediately confirms the booking ([booking.tsx](app/station/booking.tsx)).
  - 8 fixed time slots (`9:00 AM`, `9:30 AM`, `2:00 PM`, `2:30 PM`, `5:00 PM`, `7:00 PM`, `7:30 PM`, `10:00 PM`) are hardcoded as always occupied ([dummyData.ts](data/dummyData.ts)).
  - Past times for today are still selectable, and one booking locks the entire station regardless of connector count.
- **External Station Booking:** Info banner says the station cannot be booked directly, yet the `"Book a Slot"` button is active and books using `stations[0]`'s connectors/pricing ([external.tsx](app/station/external.tsx)).
- **Stats Tab:** Monthly sessions bar chart, kWh area chart, network pie chart, CO₂/rupees saved, and heatmap all display hardcoded sample data ([stats.tsx](app/(tabs)/stats.tsx)).

---

## 5. What Is Not Working / Broken

1. **Web Map Pins (`components/Map.web.tsx`):** `map.tsx` passes a `markers` array and `onMarkerPress` callback, but `Map.web.tsx` ignores them and expects `<Marker>` children—so no station pins or user dot appear on Web.
2. **Resend OTP Button (`app/(auth)/otp.tsx`):** Only resets the 45-second timer and clears the boxes; it never calls `sendOtp` again.
3. **Map Filter Sheet (`components/ui/FilterBottomSheet.tsx`):** Built as a component, but never imported or connected to the Map screen.
4. **Live Charging Session Screen (`app/station/session.tsx`):**
   - No button or route in the app opens it.
   - Uses static dummy telemetry and never calls `stopSession()` in `firebase/bookings.ts`.
   - Because sessions never complete, Upcoming bookings never move to `Completed`.
5. **Payment Methods & Add Card (`app/profile/payment-methods.tsx`, `add-card.tsx`):** UPI and Wallet rows do nothing; Add Card simply navigates back without saving anything.
6. **Help & Support Button (`app/(tabs)/profile.tsx`):** Has no `onPress` handler.
7. **Notifications Toggle (`app/(tabs)/profile.tsx`):** Toggles local UI state only; does not persist or configure notifications.
8. **3 TypeScript Errors (`npx tsc --noEmit`):**
   - `firebase/config.ts`: `getReactNativePersistence` is not exported by `firebase/auth` TypeScript definitions in Firebase v11.
   - `app/profile/manage-vehicles.tsx`: `activeVehicleId` can be `null`, which conflicts with `UserProfile` (`string | undefined`).
   - `app/station/session.tsx`: References `styles.metricIconBox`, which does not exist in `StyleSheet` (`metricIcon` is defined instead).
