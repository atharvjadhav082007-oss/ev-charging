# ChargeGo

ChargeGo is a premium, feature-rich EV Charging Slot Booking mobile application built specifically for the Indian market. Built using React Native and Expo, ChargeGo offers electric vehicle owners a seamless way to locate charging stations, check connector availability, reserve slots, track real-time charging sessions, and analyze consumption metrics.

---

## 📱 Key Features

### 🔐 1. Authentication & Onboarding
- **Phone Auth Simulation:** Smooth mobile number input with interactive OTP verification.
- **Tailored Onboarding:** User registration with name, email, and location.
- **Vehicle Profile Creation:** Select vehicle brand and model from a comprehensive, built-in Indian EV database (e.g., Tata Nexon EV, MG ZS EV, Ola S1 Pro) to automatically populate battery capacities and matching connector configurations.

### 📊 2. Dashboard
- **Quick Statistics:** Quick access to total power consumed, wallet balance, and active session statuses.
- **Active Session Card:** Real-time visibility into ongoing charges with a progress indicator.
- **Quick Actions:** Easy links to book a slot, locate stations, and view history.

### 🗺️ 3. Interactive Map
- **Custom Map Pins:** Powered by `react-native-maps`, showing charging stations across major Indian cities (Mumbai, Bangalore, Pune, Delhi).
- **Search & Filters:** Search for specific locations and filter by charger type (AC/DC), speed (Fast/Slow), and availability.
- **Station Preview:** Quick-glance sheet showing key station info directly from the map pins.

### 🔌 4. Station Details & Slot Booking
- **Connector Status:** View connector types (CCS2, Type 2, CHAdeMO) with real-time status (Available, In Use, Offline).
- **Interactive Booking:** Choose dates and browse available time slots in an intuitive, grid-based format.
- **Animated Success:** Polished Lottie-style checkout transition indicating successful reservations.

### ⚡ 5. Real-Time Session Tracker
- **Dynamic SOC Ring:** SVG-based state of charge (SOC) ring animation visualizing active charging progress.
- **Charging Telemetry:** Displays current power output (kW), voltage, current, and estimated time remaining.
- **Live Power Graph:** Renders real-time power draw variations using smooth vector lines.

### 📉 6. Analytics & Statistics
- **Victory Native Visualizations:**
  - **Area Chart:** Weekly and monthly energy consumption trends (kWh).
  - **Bar Chart:** Cost distributions per charging session.
  - **Pie Chart:** Breakdown of charging sessions by connector type used.

### 👤 7. Profile & Wallet Management
- **Vehicle Garage:** Add, manage, and switch between multiple electric vehicles in your profile.
- **Payment Methods:** Securely add and manage credit/debit cards and other payment methods for seamless charging payments.

---

## 🛠️ Tech Stack

- **Framework:** [React Native](https://reactnative.dev/) with [Expo SDK 56](https://docs.expo.dev/) (utilizing **Expo Router** for nested file-based navigation).
- **State Management:** [Zustand](https://github.com/pmndrs/zustand) for fast, lightweight local and global application states.
- **Backend Integrations:** Firebase (Authentication, Firestore Database, and Realtime Database structure).
- **Data Visualization:** [Victory Native](https://formidable.com/open-source/victory-native/) for charts and statistical representations.
- **Styling:** Custom Vanilla React Native StyleSheet system with a dark-mode theme utilizing neon accents (`#10B981` / Emerald Green).
- **Animations:** `react-native-reanimated` and SVG paths for highly responsive UI transitions and progress displays.
- **Typography:**
  - **Sora:** Bold, geometric headings.
  - **DM Sans:** Clean, highly readable body copy.
  - **JetBrains Mono:** High-contrast monospaced font for telemetry numbers and metrics.

---

## 🚀 Getting Started

### Prerequisites

Make sure you have Node.js (v18+) and npm installed on your machine.

### Installation

1. **Clone the Repository:**
   ```bash
   git clone https://github.com/atharvjadhav082007-oss/ev-charging.git
   cd ev-charging
   ```

2. **Install Dependencies:**
   Install using legacy peer dependency resolution due to strict Expo version alignments:
   ```bash
   npm install --legacy-peer-deps
   ```

3. **Configure Firebase:**
   Create a standard Firebase project and specify your credentials inside `firebase/config.ts`:
   ```typescript
   const firebaseConfig = {
     apiKey: "YOUR_API_KEY",
     authDomain: "YOUR_AUTH_DOMAIN",
     projectId: "YOUR_PROJECT_ID",
     storageBucket: "YOUR_STORAGE_BUCKET",
     messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
     appId: "YOUR_APP_ID"
   };
   ```

---

## 🏃 Running the Application

To run the application locally and preview it on your mobile device (using the Expo Go app):

1. **Start the Development Server:**
   ```bash
   npm run dev
   ```
   *or*
   ```bash
   npx expo start
   ```

2. **Run with Tunneling (for remote loading/physical devices outside local network):**
   ```bash
   npx expo start --tunnel
   ```

3. **Open on Devices:**
   - Scan the QR code with your iOS Camera or Android Expo Go application to load the live bundle.

---

## 📁 Directory Structure

```text
chargeGo/
├── app/                  # Expo Router paths and tab configurations
│   ├── (auth)/           # Onboarding, Login, OTP, and Vehicle selection screens
│   ├── (tabs)/           # Dashboard, Map, Trips, Statistics, and Profile tabs
│   ├── profile/          # Vehicle management, payment methods, and profile settings
│   └── station/          # Details, Slot Booking, Session Tracker, and Success states
├── components/           # Reusable UI components
│   ├── booking/          # Time grids, date strips, and summary components
│   ├── charts/           # Area, Bar, and Pie components powered by Victory Native
│   └── ui/               # Core design tokens, SOC rings, buttons, and badges
├── data/                 # Dummy data structures and assets
├── firebase/             # Authentication wrappers and database actions
└── store/                # Zustand stores for Auth, Bookings, and Vehicle states
```

---

## 📜 License

Distributed under the MIT License. See `LICENSE` for more details.
