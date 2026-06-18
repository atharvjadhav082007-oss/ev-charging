export interface Connector {
  type: 'CCS2' | 'Type2' | 'CHAdeMO';
  powerKw: number;
  count: number;
  available: number;
  status: 'Available' | 'Charging' | 'Faulted';
}

export interface NearbyPlace {
  name: string;
  emoji: string;
  distance: string;
  category: string;
  rating?: number;
}

export interface Review {
  id: string;
  initials: string;
  name: string;
  date: string;
  stars: number;
  text: string;
  tags: string[];
}

export interface Station {
  id: string;
  name: string;
  network: string;
  networkColor: string;
  address: string;
  lat: number;
  lng: number;
  connectors: Connector[];
  pricePerKwh: number;
  rating: number;
  ratingBreakdown: {
    speed: number;
    cleanliness: number;
    amenities: number;
  };
  hours: string;
  is24x7: boolean;
  amenities: string[];
  amenityEmojis: string[];
  nearbyPlaces: NearbyPlace[];
  reviews: Review[];
  distance: string;
  status: 'Available' | 'Busy';
}

export interface Booking {
  id: string;
  userId: string;
  stationId: string;
  stationName: string;
  network: string;
  date: string;
  timeSlot: string;
  connector: string;
  powerKw: number;
  kwhUsed: number;
  estimatedKwh?: number;
  cost: number;
  status: 'Completed' | 'Upcoming' | 'Cancelled';
}

export interface ActiveSession {
  id: string;
  userId: string;
  stationId: string;
  stationName: string;
  network: string;
  soc: number;
  powerKw: number;
  costAccrued: number;
  kwhDelivered: number;
  startTime: string;
  estimatedMinRemaining: number;
}

export interface VehicleModel {
  name: string;
  batteryKwh: number;
}

export interface VehicleBrand {
  name: string;
  models: VehicleModel[];
}

export interface Vehicle {
  id: string;
  type: string;
  brand: string;
  model: string;
  rto: string;
  batteryKwh: number;
}

export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  verified: boolean;
  initials: string;
  authProvider?: 'google' | 'phone';
  photoURL?: string | null;
  onboardingComplete?: boolean;
  vehicles: Vehicle[];
  activeVehicleId?: string;
  stats: {
    sessions: number;
    kwhTotal: number;
    savings: number;
  };
}

// ─── STATIONS ────────────────────────────────────────────────

export const stations: Station[] = [
  {
    id: 'station-1',
    name: 'Tata Power — Phoenix Mall',
    network: 'Tata Power',
    networkColor: '#0066FF',
    address: 'Nagar Road, Viman Nagar, Pune',
    lat: 18.5562,
    lng: 73.9012,
    connectors: [
      { type: 'CCS2', powerKw: 50, count: 2, available: 1, status: 'Available' },
      { type: 'Type2', powerKw: 22, count: 2, available: 2, status: 'Available' },
    ],
    pricePerKwh: 18,
    rating: 4.5,
    ratingBreakdown: { speed: 4.3, cleanliness: 4.6, amenities: 4.4 },
    hours: '24×7',
    is24x7: true,
    amenities: ['Mall', 'Food Court', 'Parking'],
    amenityEmojis: ['🏬', '🍔', '🅿️'],
    nearbyPlaces: [
      { name: 'Phoenix Mall', emoji: '🏬', distance: '200m', category: 'Shopping', rating: 4.5 },
      { name: "McDonald's", emoji: '🍔', distance: '150m', category: 'Food', rating: 4.1 },
      { name: 'Starbucks', emoji: '☕', distance: '300m', category: 'Café', rating: 4.4 },
    ],
    reviews: [
      {
        id: 'r1',
        initials: 'AK',
        name: 'Amit Kumar',
        date: '22 May 2025',
        stars: 5,
        text: 'Great charging speed. Mall is right next to it so you can grab a coffee while waiting.',
        tags: ['Fast Charging', 'Good Location'],
      },
      {
        id: 'r2',
        initials: 'PD',
        name: 'Priya Desai',
        date: '18 May 2025',
        stars: 4,
        text: 'Convenient location. Parking is covered so no worries during monsoon. One charger was under maintenance though.',
        tags: ['Covered Parking', 'Well Maintained'],
      },
    ],
    distance: '2.3 km',
    status: 'Available',
  },
  {
    id: 'station-2',
    name: 'EESL Charging Hub — Hinjewadi',
    network: 'EESL',
    networkColor: '#FF9900',
    address: 'Hinjewadi IT Park, Phase 1, Pune',
    lat: 18.5912,
    lng: 73.7389,
    connectors: [
      { type: 'CCS2', powerKw: 60, count: 3, available: 2, status: 'Available' },
    ],
    pricePerKwh: 16,
    rating: 4.2,
    ratingBreakdown: { speed: 4.4, cleanliness: 4.0, amenities: 4.1 },
    hours: '8 AM – 10 PM',
    is24x7: false,
    amenities: ['Café', 'Restroom', 'WiFi'],
    amenityEmojis: ['☕', '🚻', '📶'],
    nearbyPlaces: [
      { name: 'Café Coffee Day', emoji: '☕', distance: '100m', category: 'Café', rating: 4.0 },
      { name: 'Subway', emoji: '🥪', distance: '250m', category: 'Food', rating: 4.2 },
      { name: 'Tech Park Food Court', emoji: '🍽️', distance: '50m', category: 'Food', rating: 4.3 },
    ],
    reviews: [
      {
        id: 'r3',
        initials: 'RS',
        name: 'Rohit Sharma',
        date: '25 May 2025',
        stars: 4,
        text: 'Perfect for charging during office hours. The food court nearby is a plus.',
        tags: ['Office Area', 'Affordable'],
      },
      {
        id: 'r4',
        initials: 'NM',
        name: 'Neha Menon',
        date: '20 May 2025',
        stars: 4,
        text: 'Reliable charging. WiFi is available which makes waiting easier.',
        tags: ['WiFi Available', 'Reliable'],
      },
    ],
    distance: '8.5 km',
    status: 'Available',
  },
  {
    id: 'station-3',
    name: 'Ather Grid — Koregaon Park',
    network: 'Ather',
    networkColor: '#00C853',
    address: 'Lane 7, Koregaon Park, Pune',
    lat: 18.5362,
    lng: 73.8944,
    connectors: [
      { type: 'Type2', powerKw: 7.4, count: 4, available: 3, status: 'Available' },
    ],
    pricePerKwh: 12,
    rating: 4.7,
    ratingBreakdown: { speed: 3.8, cleanliness: 4.9, amenities: 4.8 },
    hours: '24×7',
    is24x7: true,
    amenities: ['Café', 'Park nearby'],
    amenityEmojis: ['☕', '🌳'],
    nearbyPlaces: [
      { name: "Dario's Restaurant", emoji: '🍕', distance: '180m', category: 'Restaurant', rating: 4.6 },
      { name: 'Blue Tokai Coffee', emoji: '☕', distance: '120m', category: 'Café', rating: 4.7 },
      { name: 'Osho Garden', emoji: '🌳', distance: '400m', category: 'Park', rating: 4.5 },
    ],
    reviews: [
      {
        id: 'r5',
        initials: 'VK',
        name: 'Vikram Khanna',
        date: '28 May 2025',
        stars: 5,
        text: 'Best location in Pune for Ather owners. Blue Tokai next door makes the wait enjoyable!',
        tags: ['Best Location', 'Clean'],
      },
    ],
    distance: '3.1 km',
    status: 'Available',
  },
  {
    id: 'station-4',
    name: 'ChargeZone — Baner Road',
    network: 'ChargeZone',
    networkColor: '#8B5CF6',
    address: 'Near Orchid School, Baner, Pune',
    lat: 18.559,
    lng: 73.7868,
    connectors: [
      { type: 'CCS2', powerKw: 50, count: 1, available: 0, status: 'Charging' },
      { type: 'CHAdeMO', powerKw: 50, count: 1, available: 1, status: 'Available' },
    ],
    pricePerKwh: 17,
    rating: 4.0,
    ratingBreakdown: { speed: 4.2, cleanliness: 3.8, amenities: 3.9 },
    hours: '6 AM – 11 PM',
    is24x7: false,
    amenities: ['Restroom', 'Parking'],
    amenityEmojis: ['🚻', '🅿️'],
    nearbyPlaces: [
      { name: 'Starbucks Baner', emoji: '☕', distance: '300m', category: 'Café', rating: 4.3 },
      { name: 'DMart Baner', emoji: '🛒', distance: '200m', category: 'Shopping', rating: 4.1 },
      { name: 'Baner Hills Garden', emoji: '🌳', distance: '500m', category: 'Park', rating: 4.0 },
    ],
    reviews: [
      {
        id: 'r6',
        initials: 'SK',
        name: 'Suresh Kulkarni',
        date: '15 May 2025',
        stars: 4,
        text: 'Good station. CCS2 was busy but CHAdeMO worked perfectly fine.',
        tags: ['Decent', 'Parking Available'],
      },
    ],
    distance: '5.2 km',
    status: 'Busy',
  },
  {
    id: 'station-5',
    name: 'Reliance BP Pulse — Wakad',
    network: 'Jio-bp',
    networkColor: '#FF0066',
    address: 'Mumbai-Pune Expressway, Wakad, Pune',
    lat: 18.5989,
    lng: 73.7611,
    connectors: [
      { type: 'CCS2', powerKw: 120, count: 2, available: 1, status: 'Available' },
    ],
    pricePerKwh: 22,
    rating: 4.8,
    ratingBreakdown: { speed: 4.9, cleanliness: 4.7, amenities: 4.6 },
    hours: '24×7',
    is24x7: true,
    amenities: ['Petrol Pump', 'Café', 'Restroom'],
    amenityEmojis: ['⛽', '☕', '🚻'],
    nearbyPlaces: [
      { name: 'Jio-bp Café', emoji: '☕', distance: '10m', category: 'Café', rating: 4.2 },
      { name: 'A2B Restaurant', emoji: '🍛', distance: '150m', category: 'Restaurant', rating: 4.3 },
      { name: 'Wakad Bridge Garden', emoji: '🌳', distance: '350m', category: 'Park', rating: 4.1 },
    ],
    reviews: [
      {
        id: 'r7',
        initials: 'DG',
        name: 'Deepak Gupta',
        date: '30 May 2025',
        stars: 5,
        text: 'Fastest charger in Pune! 120kW is insane. My Nexon EV got 80% in under 30 minutes.',
        tags: ['Ultra Fast', 'Highway Location'],
      },
      {
        id: 'r8',
        initials: 'AS',
        name: 'Ananya Singh',
        date: '26 May 2025',
        stars: 5,
        text: 'Premium experience. The café is nice and restroom is clean. Worth the higher price.',
        tags: ['Premium', 'Clean Restroom'],
      },
    ],
    distance: '9.8 km',
    status: 'Available',
  },
];

// ─── BOOKINGS ────────────────────────────────────────────────

export const bookings: Booking[] = [
  {
    id: 'bk-001',
    userId: 'user-1',
    stationId: 'station-1',
    stationName: 'Tata Power — Phoenix Mall',
    network: 'Tata Power',
    date: '28 May 2025',
    timeSlot: '2:00 PM – 3:00 PM',
    connector: 'CCS2',
    powerKw: 50,
    kwhUsed: 22,
    cost: 396,
    status: 'Completed',
  },
  {
    id: 'bk-002',
    userId: 'user-1',
    stationId: 'station-2',
    stationName: 'EESL Charging Hub — Hinjewadi',
    network: 'EESL',
    date: '3 Jun 2025',
    timeSlot: '6:00 PM – 7:00 PM',
    connector: 'CCS2',
    powerKw: 60,
    kwhUsed: 0,
    estimatedKwh: 36,
    cost: 576,
    status: 'Upcoming',
  },
  {
    id: 'bk-003',
    userId: 'user-1',
    stationId: 'station-4',
    stationName: 'ChargeZone — Baner Road',
    network: 'ChargeZone',
    date: '15 May 2025',
    timeSlot: '11:00 AM – 12:00 PM',
    connector: 'CHAdeMO',
    powerKw: 50,
    kwhUsed: 18,
    cost: 306,
    status: 'Completed',
  },
];

// ─── ACTIVE SESSION ──────────────────────────────────────────

export const activeSession: ActiveSession = {
  id: 'session-001',
  userId: 'user-1',
  stationId: 'station-5',
  stationName: 'Reliance BP Pulse — Wakad',
  network: 'Jio-bp',
  soc: 62,
  powerKw: 118,
  costAccrued: 89,
  kwhDelivered: 4.1,
  startTime: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
  estimatedMinRemaining: 18,
};

// ─── VEHICLE DATA ────────────────────────────────────────────

export const vehicleTypes = [
  { id: 'bike', label: 'Bike', emoji: '🏍️' },
  { id: 'scooty', label: 'Scooty', emoji: '🛵' },
  { id: 'car', label: 'Car', emoji: '🚗' },
  { id: 'e-rickshaw', label: 'E-Rickshaw', emoji: '🛺' },
];

export const vehicleBrands: VehicleBrand[] = [
  // ── TATA ──
  {
    name: 'Tata',
    models: [
      { name: 'Nexon EV Max', batteryKwh: 40.5 },
      { name: 'Nexon EV', batteryKwh: 30.2 },
      { name: 'Tigor EV', batteryKwh: 26 },
      { name: 'Punch EV', batteryKwh: 35 },
      { name: 'Tiago EV', batteryKwh: 24 },
      { name: 'Tiago EV Facelift', batteryKwh: 24 },
      { name: 'Sierra EV', batteryKwh: 69 },
      { name: 'Avinya', batteryKwh: 60 },
      { name: 'Altroz EV', batteryKwh: 30 },
    ],
  },
  // ── OLA ──
  {
    name: 'Ola',
    models: [
      { name: 'S1 Pro', batteryKwh: 3.97 },
      { name: 'S1 Air', batteryKwh: 2.5 },
      { name: 'S1 X', batteryKwh: 3.0 },
    ],
  },
  // ── ATHER ──
  {
    name: 'Ather',
    models: [
      { name: '450X', batteryKwh: 2.9 },
      { name: '450S', batteryKwh: 2.9 },
      { name: 'Rizta', batteryKwh: 3.7 },
    ],
  },
  // ── MG ──
  {
    name: 'MG',
    models: [
      { name: 'ZS EV', batteryKwh: 50.3 },
      { name: 'Comet EV', batteryKwh: 17.3 },
      { name: 'Cyberster', batteryKwh: 77 },
      { name: 'IM6', batteryKwh: 100 },
    ],
  },
  // ── HYUNDAI ──
  {
    name: 'Hyundai',
    models: [
      { name: 'Ioniq 5', batteryKwh: 72.6 },
      { name: 'Kona Electric', batteryKwh: 39.2 },
      { name: 'Ioniq 6', batteryKwh: 77.4 },
      { name: 'Ioniq 9', batteryKwh: 110 },
    ],
  },
  // ── MAHINDRA ──
  {
    name: 'Mahindra',
    models: [
      { name: 'XUV400 EV', batteryKwh: 39.4 },
      { name: 'XUV 3XO EV', batteryKwh: 35 },
      { name: 'BE 6', batteryKwh: 79 },
    ],
  },
  // ── KIA ──
  {
    name: 'Kia',
    models: [
      { name: 'EV6', batteryKwh: 77.4 },
      { name: 'EV9', batteryKwh: 99.8 },
      { name: 'Carens Clavis EV', batteryKwh: 51.4 },
    ],
  },
  // ── BMW ──
  {
    name: 'BMW',
    models: [
      { name: 'iX', batteryKwh: 111.5 },
      { name: 'i5', batteryKwh: 81.2 },
      { name: 'i4', batteryKwh: 83.9 },
      { name: 'iX1', batteryKwh: 64.7 },
      { name: 'iX1 LWB', batteryKwh: 64.7 },
    ],
  },
  // ── PORSCHE ──
  {
    name: 'Porsche',
    models: [
      { name: 'Macan Turbo EV', batteryKwh: 100 },
      { name: 'Cayenne EV', batteryKwh: 122 },
      { name: 'Taycan', batteryKwh: 93.4 },
    ],
  },
  // ── MINI ──
  {
    name: 'Mini',
    models: [
      { name: 'Countryman Electric', batteryKwh: 66.5 },
      { name: 'Cooper Electric', batteryKwh: 54.2 },
    ],
  },
  // ── LOTUS ──
  {
    name: 'Lotus',
    models: [
      { name: 'Emeya', batteryKwh: 102 },
      { name: 'Eletre', batteryKwh: 112 },
    ],
  },
  // ── MERCEDES-BENZ ──
  {
    name: 'Mercedes-Benz',
    models: [
      { name: 'EQS 450+', batteryKwh: 107.8 },
      { name: 'EQS SUV', batteryKwh: 107.8 },
      { name: 'Maybach EQS SUV', batteryKwh: 107.8 },
      { name: 'AMG EQS', batteryKwh: 107.8 },
      { name: 'EQE SUV', batteryKwh: 90.6 },
      { name: 'EQB', batteryKwh: 66.5 },
      { name: 'G580 with EQ Technology', batteryKwh: 116 },
    ],
  },
  // ── AUDI ──
  {
    name: 'Audi',
    models: [
      { name: 'e-tron', batteryKwh: 95 },
      { name: 'e-tron Sportback', batteryKwh: 95 },
      { name: 'Q8 e-tron', batteryKwh: 114 },
      { name: 'Q8 Sportback e-tron', batteryKwh: 114 },
      { name: 'e-tron GT', batteryKwh: 93.4 },
    ],
  },
  // ── BYD ──
  {
    name: 'BYD',
    models: [
      { name: 'Atto 3', batteryKwh: 60.5 },
      { name: 'eMax 7', batteryKwh: 71.8 },
      { name: 'Sealion 7', batteryKwh: 82.5 },
      { name: 'Seal', batteryKwh: 82.5 },
    ],
  },
  // ── VINFAST ──
  {
    name: 'VinFast',
    models: [
      { name: 'VF 6', batteryKwh: 59.6 },
      { name: 'VF 7', batteryKwh: 75.3 },
      { name: 'VF MPV 7', batteryKwh: 80 },
    ],
  },
  // ── MARUTI SUZUKI ──
  {
    name: 'Maruti Suzuki',
    models: [
      { name: 'e Vitara', batteryKwh: 61 },
    ],
  },
  // ── TOYOTA ──
  {
    name: 'Toyota',
    models: [
      { name: 'Urban Cruiser Ebella', batteryKwh: 61 },
      { name: 'bZ4X', batteryKwh: 71.4 },
    ],
  },
  // ── SKODA ──
  {
    name: 'Skoda',
    models: [
      { name: 'Enyaq', batteryKwh: 77 },
      { name: 'Enyaq Coupé', batteryKwh: 77 },
    ],
  },
  // ── TESLA ──
  {
    name: 'Tesla',
    models: [
      { name: 'Model 3', batteryKwh: 82 },
      { name: 'Model Y', batteryKwh: 82 },
      { name: 'Model S', batteryKwh: 100 },
    ],
  },
  // ── VOLKSWAGEN ──
  {
    name: 'Volkswagen',
    models: [
      { name: 'ID.4', batteryKwh: 77 },
      { name: 'ID.6', batteryKwh: 77 },
    ],
  },
  // ── CITROEN ──
  {
    name: 'Citroen',
    models: [
      { name: 'eC3', batteryKwh: 29.2 },
    ],
  },
  // ── ROLLS-ROYCE ──
  {
    name: 'Rolls-Royce',
    models: [
      { name: 'Spectre', batteryKwh: 102 },
    ],
  },
];

export const brandChips = [
  'Tata', 'Ola', 'Ather', 'MG', 'Hyundai',
  'Mahindra', 'Kia', 'BMW', 'Porsche', 'Mini',
  'Lotus', 'Mercedes-Benz', 'Audi', 'BYD',
  'VinFast', 'Maruti Suzuki', 'Toyota', 'Skoda',
  'Tesla', 'Volkswagen', 'Citroen', 'Rolls-Royce',
];

// ─── USER PROFILE ────────────────────────────────────────────

export const userProfile: UserProfile = {
  name: 'Rahul Sharma',
  email: 'rahul@example.com',
  phone: '+91 98765 43210',
  verified: true,
  initials: 'RS',
  vehicles: [
    {
      id: 'veh-1',
      type: 'Car',
      brand: 'Tata',
      model: 'Nexon EV Max',
      rto: 'MH12AB1234',
      batteryKwh: 40.5,
    }
  ],
  activeVehicleId: 'veh-1',
  stats: {
    sessions: 12,
    kwhTotal: 178,
    savings: 2450,
  },
};

// ─── CHART DATA ──────────────────────────────────────────────

export const monthlySessionsData = [
  { month: 'Jan', sessions: 3 },
  { month: 'Feb', sessions: 5 },
  { month: 'Mar', sessions: 4 },
  { month: 'Apr', sessions: 7 },
  { month: 'May', sessions: 6 },
  { month: 'Jun', sessions: 2 },
];

export const kwhTrendData = [
  { month: 'Jan', kwh: 42 },
  { month: 'Feb', kwh: 78 },
  { month: 'Mar', kwh: 56 },
  { month: 'Apr', kwh: 94 },
  { month: 'May', kwh: 85 },
  { month: 'Jun', kwh: 28 },
];

export const networkUsageData = [
  { network: 'Tata Power', percentage: 45, color: '#00FF88' },
  { network: 'EESL', percentage: 30, color: '#FF6B00' },
  { network: 'Ather Grid', percentage: 15, color: '#3B82F6' },
  { network: 'Others', percentage: 10, color: '#94A3B8' },
];

export const savingsData = {
  rupeesSaved: 2450,
  co2Saved: 68,
  treesEquivalent: 3,
};

export const heatmapData = [
  [0.1, 0.3, 0.5, 0.2, 0.8, 0.4, 0.1],
  [0.2, 0.6, 0.8, 0.5, 0.9, 0.3, 0.2],
  [0.4, 0.7, 0.3, 0.6, 0.4, 0.5, 0.3],
  [0.3, 0.5, 0.9, 0.8, 0.7, 0.6, 0.4],
  [0.1, 0.2, 0.4, 0.3, 0.5, 0.2, 0.1],
];

export const heatmapDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const heatmapTimes = ['6-9 AM', '9-12 PM', '12-3 PM', '3-6 PM', '6-11 PM'];

// ─── CHARGING CURVE DATA ─────────────────────────────────────

export const chargingCurveData = [
  { time: 0, power: 0 },
  { time: 2, power: 45 },
  { time: 4, power: 85 },
  { time: 6, power: 110 },
  { time: 8, power: 118 },
  { time: 10, power: 120 },
  { time: 12, power: 118 },
  { time: 14, power: 115 },
  { time: 16, power: 108 },
  { time: 18, power: 95 },
  { time: 20, power: 78 },
];

// ─── TIME SLOTS ──────────────────────────────────────────────

export const generateTimeSlots = () => {
  const slots: { time: string; available: boolean }[] = [];
  for (let h = 6; h <= 22; h++) {
    for (let m = 0; m < 60; m += 30) {
      const hour = h % 12 === 0 ? 12 : h % 12;
      const ampm = h < 12 ? 'AM' : 'PM';
      const min = m === 0 ? '00' : '30';
      const label = `${hour}:${min} ${ampm}`;
      // Some slots are randomly occupied for demo
      const occupied = [
        '9:00 AM', '9:30 AM', '2:00 PM', '2:30 PM', '5:00 PM',
        '7:00 PM', '7:30 PM', '10:00 PM',
      ];
      slots.push({
        time: label,
        available: !occupied.includes(label),
      });
    }
  }
  return slots;
};

export const timeSlots = generateTimeSlots();

// ─── BOOKMARKED STATIONS ─────────────────────────────────────

export const bookmarkedStationIds = ['station-1', 'station-3', 'station-5'];
