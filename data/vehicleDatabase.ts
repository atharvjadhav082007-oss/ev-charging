export interface VehicleSpecs {
  batteryKwh: number;
  realRangeKm: number;
}

export const vehicleSpecsDatabase: Record<string, Record<string, Record<string, VehicleSpecs>>> = {
  'E-Rickshaw': {
    Mahindra: {
      Treo: { batteryKwh: 7.4, realRangeKm: 100 },
      'Treo Yaari': { batteryKwh: 3.7, realRangeKm: 75 },
      'E-Alfa Super': { batteryKwh: 4.8, realRangeKm: 85 },
    },
    Bajaj: {
      'Riki P40 05': { batteryKwh: 5.4, realRangeKm: 95 },
      'GoGo P5009': { batteryKwh: 9.0, realRangeKm: 140 },
    },
    Piaggio: { 'Ape E-City FX': { batteryKwh: 7.5, realRangeKm: 105 } },
    TVS: { 'King EV Max': { batteryKwh: 9.2, realRangeKm: 125 } },
    'Montra Electric': { 'Super Auto': { batteryKwh: 10.0, realRangeKm: 135 } },
    'Kinetic Green': { 'Safar Smart': { batteryKwh: 4.5, realRangeKm: 85 } },
    Lohia: { 'Comfort F2F': { batteryKwh: 4.2, realRangeKm: 80 } },
    'YC Electric': { 'Yatri Super': { batteryKwh: 4.0, realRangeKm: 80 } },
    'Astro Motors': { 'Astro Nova': { batteryKwh: 7.2, realRangeKm: 100 } },
  },
  Bike: {
    'Revolt Motors': {
      RV400: { batteryKwh: 3.24, realRangeKm: 110 },
      'RV400 BRZ': { batteryKwh: 3.24, realRangeKm: 110 },
      RV1: { batteryKwh: 2.2, realRangeKm: 85 },
      'RV1+': { batteryKwh: 3.24, realRangeKm: 115 },
      'RV BlazeX': { batteryKwh: 3.24, realRangeKm: 110 },
    },
    'Oben Electric': {
      Rorr: { batteryKwh: 4.4, realRangeKm: 135 },
      'Rorr Evo': { batteryKwh: 4.4, realRangeKm: 140 },
      'Rorr EZ': { batteryKwh: 3.4, realRangeKm: 110 },
      'Rorr EZ Sigma': { batteryKwh: 4.4, realRangeKm: 135 },
    },
    'Ultraviolette Automotive': {
      F77: { batteryKwh: 10.3, realRangeKm: 230 },
      'X47 Crossover': { batteryKwh: 10.3, realRangeKm: 220 },
    },
    'Ola Electric': {
      Roadster: { batteryKwh: 4.5, realRangeKm: 150 },
      'Roadster X': { batteryKwh: 3.5, realRangeKm: 125 },
      'Roadster X+': { batteryKwh: 4.5, realRangeKm: 165 },
      'Roadster Pro': { batteryKwh: 8.0, realRangeKm: 240 },
    },
    Matter: { Aera: { batteryKwh: 5.0, realRangeKm: 125 } },
    'Kabira Mobility': {
      KM3000: { batteryKwh: 4.1, realRangeKm: 120 },
      KM4000: { batteryKwh: 4.1, realRangeKm: 120 },
    },
    Komaki: {
      Ranger: { batteryKwh: 4.0, realRangeKm: 130 },
      'MX16 Pro': { batteryKwh: 4.5, realRangeKm: 140 },
    },
    'Tork Motors': {
      Kratos: { batteryKwh: 4.0, realRangeKm: 115 },
      'Kratos R': { batteryKwh: 4.0, realRangeKm: 120 },
    },
    'Raptee Motors': { 'T 30': { batteryKwh: 5.4, realRangeKm: 150 } },
    'Orxa Energies': { Mantis: { batteryKwh: 8.9, realRangeKm: 170 } },
    'Royal Enfield': { 'Flying Flea C6': { batteryKwh: 4.5, realRangeKm: 130 } },
    Atumobile: {
      'Atum Version 1.0': { batteryKwh: 1.5, realRangeKm: 75 },
      'Atum Vader': { batteryKwh: 2.4, realRangeKm: 95 },
    },
    'MX Moto': { M16: { batteryKwh: 3.6, realRangeKm: 115 } },
    'ABZO Motors': { VS01: { batteryKwh: 5.2, realRangeKm: 135 } },
    'One Electric': { Kridn: { batteryKwh: 3.0, realRangeKm: 95 } },
    'Srivaru Motors': { 'Prana 2.0': { batteryKwh: 5.2, realRangeKm: 140 } },
    JHEV: { 'Delta R3': { batteryKwh: 3.2, realRangeKm: 100 } },
    'Joy e-bike': { Beast: { batteryKwh: 3.8, realRangeKm: 105 } },
    'Hero / Vida': { 'Vida Dirt.E K3': { batteryKwh: 2.8, realRangeKm: 85 } },
  },
  Car: {
    'Tata Motors': {
      'Tiago EV': { batteryKwh: 24.0, realRangeKm: 210 },
      'Tigor EV': { batteryKwh: 26.0, realRangeKm: 225 },
      'Punch EV': { batteryKwh: 35.0, realRangeKm: 290 },
      'Nexon EV': { batteryKwh: 40.5, realRangeKm: 325 },
      'Curvv EV': { batteryKwh: 55.0, realRangeKm: 410 },
      'Harrier EV': { batteryKwh: 65.0, realRangeKm: 450 },
    },
    Mahindra: {
      'XUV400 EV': { batteryKwh: 39.4, realRangeKm: 315 },
      'XUV 3XO EV': { batteryKwh: 35.0, realRangeKm: 290 },
      'BE 6': { batteryKwh: 79.0, realRangeKm: 490 },
      'XEV 9e': { batteryKwh: 79.0, realRangeKm: 480 },
      'XEV 9S': { batteryKwh: 79.0, realRangeKm: 480 },
    },
    'MG Motor': {
      'Comet EV': { batteryKwh: 17.3, realRangeKm: 175 },
      'Windsor EV': { batteryKwh: 38.0, realRangeKm: 280 },
      'ZS EV': { batteryKwh: 50.3, realRangeKm: 360 },
      Cyberster: { batteryKwh: 77.0, realRangeKm: 430 },
      'M9 EV': { batteryKwh: 90.0, realRangeKm: 440 },
    },
    BYD: {
      'Atto 3': { batteryKwh: 60.5, realRangeKm: 410 },
      Seal: { batteryKwh: 82.5, realRangeKm: 500 },
      'eMAX 7': { batteryKwh: 71.8, realRangeKm: 420 },
      'Sealion 7': { batteryKwh: 82.5, realRangeKm: 470 },
    },
    Hyundai: {
      'Creta Electric': { batteryKwh: 51.4, realRangeKm: 380 },
      'IONIQ 5': { batteryKwh: 72.6, realRangeKm: 480 },
    },
    Kia: {
      EV6: { batteryKwh: 77.4, realRangeKm: 500 },
      EV9: { batteryKwh: 99.8, realRangeKm: 470 },
    },
    'Maruti Suzuki': { 'e Vitara': { batteryKwh: 61.0, realRangeKm: 400 } },
    Citroen: {
      eC3: { batteryKwh: 29.2, realRangeKm: 225 },
      eC3X: { batteryKwh: 35.0, realRangeKm: 270 },
    },
    Toyota: { 'Urban Cruiser Ebella': { batteryKwh: 61.0, realRangeKm: 400 } },
    BMW: {
      iX1: { batteryKwh: 64.7, realRangeKm: 380 },
      i4: { batteryKwh: 83.9, realRangeKm: 470 },
      i5: { batteryKwh: 81.2, realRangeKm: 450 },
      iX: { batteryKwh: 111.5, realRangeKm: 520 },
      i7: { batteryKwh: 101.7, realRangeKm: 500 },
    },
    'Mercedes-Benz': {
      EQA: { batteryKwh: 70.5, realRangeKm: 410 },
      EQB: { batteryKwh: 66.5, realRangeKm: 380 },
      'EQE SUV': { batteryKwh: 90.6, realRangeKm: 460 },
      'EQE Sedan': { batteryKwh: 90.6, realRangeKm: 510 },
      'EQS SUV': { batteryKwh: 107.8, realRangeKm: 520 },
      'EQS Sedan': { batteryKwh: 107.8, realRangeKm: 600 },
      'G 580': { batteryKwh: 116.0, realRangeKm: 420 },
    },
    Audi: {
      'Q8 e-tron': { batteryKwh: 114.0, realRangeKm: 480 },
      'Q8 Sportback e-tron': { batteryKwh: 114.0, realRangeKm: 495 },
      'e-tron GT': { batteryKwh: 93.4, realRangeKm: 440 },
    },
    Volvo: {
      'XC40 Recharge': { batteryKwh: 78.0, realRangeKm: 410 },
      'C40 Recharge': { batteryKwh: 78.0, realRangeKm: 430 },
    },
    Porsche: {
      Taycan: { batteryKwh: 93.4, realRangeKm: 450 },
      'Macan EV': { batteryKwh: 100.0, realRangeKm: 490 },
    },
    Mini: {
      'Cooper SE': { batteryKwh: 54.2, realRangeKm: 330 },
      'Countryman E': { batteryKwh: 66.5, realRangeKm: 370 },
    },
    'Rolls-Royce': { Spectre: { batteryKwh: 102.0, realRangeKm: 450 } },
    Lotus: {
      Eletre: { batteryKwh: 112.0, realRangeKm: 470 },
      Emeya: { batteryKwh: 102.0, realRangeKm: 460 },
    },
    VinFast: {
      VF3: { batteryKwh: 18.6, realRangeKm: 170 },
      VF7: { batteryKwh: 75.3, realRangeKm: 400 },
      'VF MPV 7': { batteryKwh: 80.0, realRangeKm: 410 },
    },
    'Vayve Mobility': { Eva: { batteryKwh: 14.0, realRangeKm: 180 } },
  },
  Scooty: {
    'Ola Electric': {
      'Ola S1 Pro': { batteryKwh: 4.0, realRangeKm: 135 },
      'Ola S1 Air': { batteryKwh: 3.0, realRangeKm: 105 },
      'Ola S1 X': { batteryKwh: 3.0, realRangeKm: 105 },
      'Ola S1 X Plus': { batteryKwh: 3.0, realRangeKm: 110 },
      'Ola S1 Z': { batteryKwh: 3.0, realRangeKm: 105 },
      'Ola S1 Pro Sport': { batteryKwh: 4.0, realRangeKm: 140 },
    },
    'Ather Energy': {
      'Ather 450X': { batteryKwh: 3.7, realRangeKm: 110 },
      'Ather 450S': { batteryKwh: 2.9, realRangeKm: 90 },
      'Ather 450 Apex': { batteryKwh: 3.7, realRangeKm: 115 },
      'Ather Rizta': { batteryKwh: 3.7, realRangeKm: 110 },
      'Ather EL01': { batteryKwh: 3.7, realRangeKm: 110 },
    },
    TVS: {
      'TVS iQube': { batteryKwh: 3.04, realRangeKm: 95 },
      'TVS iQube S': { batteryKwh: 3.04, realRangeKm: 95 },
      'TVS iQube ST': { batteryKwh: 5.1, realRangeKm: 140 },
      'TVS X': { batteryKwh: 4.44, realRangeKm: 120 },
      'TVS Orbiter': { batteryKwh: 3.0, realRangeKm: 95 },
    },
    'Bajaj Auto': {
      'Bajaj Chetak': { batteryKwh: 3.2, realRangeKm: 105 },
      'Bajaj Chetak Urbane': { batteryKwh: 2.9, realRangeKm: 95 },
      'Bajaj Chetak Premium': { batteryKwh: 3.2, realRangeKm: 108 },
    },
    Vida: {
      'Vida V1 Pro': { batteryKwh: 3.94, realRangeKm: 110 },
      'Vida V1 Plus': { batteryKwh: 3.44, realRangeKm: 95 },
      'Vida V2': { batteryKwh: 3.44, realRangeKm: 100 },
      'Vida VX2': { batteryKwh: 3.44, realRangeKm: 100 },
    },
    'Hero Electric': {
      Optima: { batteryKwh: 2.0, realRangeKm: 75 },
      Photon: { batteryKwh: 1.9, realRangeKm: 75 },
      NYX: { batteryKwh: 2.5, realRangeKm: 85 },
      Atria: { batteryKwh: 1.5, realRangeKm: 65 },
    },
    Ampere: {
      Nexus: { batteryKwh: 3.0, realRangeKm: 105 },
      'Magnus EX': { batteryKwh: 2.3, realRangeKm: 85 },
      'Magnus Grand': { batteryKwh: 2.5, realRangeKm: 90 },
      'Reo VYB': { batteryKwh: 1.5, realRangeKm: 65 },
      'Zeal EX': { batteryKwh: 2.3, realRangeKm: 85 },
    },
    'Simple Energy': {
      'Simple One': { batteryKwh: 5.0, realRangeKm: 160 },
      'Simple Ultra': { batteryKwh: 5.0, realRangeKm: 165 },
    },
    'Okinawa Autotech': {
      'Praise Pro': { batteryKwh: 2.0, realRangeKm: 75 },
      'iPraise+': { batteryKwh: 3.3, realRangeKm: 110 },
      'Okhi-90': { batteryKwh: 3.6, realRangeKm: 120 },
      'Ridge 100': { batteryKwh: 3.1, realRangeKm: 105 },
      'R30 / Lite': { batteryKwh: 1.25, realRangeKm: 55 },
    },
    'PURE EV': {
      'EPluto 7G': { batteryKwh: 2.5, realRangeKm: 85 },
      'Etrance Neo': { batteryKwh: 2.5, realRangeKm: 85 },
    },
    Bounce: {
      'Infinity E1': { batteryKwh: 1.9, realRangeKm: 70 },
      'Infinity E1+': { batteryKwh: 2.5, realRangeKm: 85 },
    },
    Honda: { 'Activa e': { batteryKwh: 3.0, realRangeKm: 90 } },
    Yamaha: {
      'EC-06': { batteryKwh: 3.0, realRangeKm: 90 },
      'Aerox E': { batteryKwh: 3.2, realRangeKm: 95 },
    },
    Suzuki: {
      'E Access': { batteryKwh: 3.0, realRangeKm: 90 },
      'Burgman Electric': { batteryKwh: 3.2, realRangeKm: 95 },
    },
    BGauss: {
      'BG RUV 350': { batteryKwh: 3.0, realRangeKm: 100 },
      Oowah: { batteryKwh: 2.0, realRangeKm: 75 },
      D15: { batteryKwh: 3.2, realRangeKm: 100 },
      C12i: { batteryKwh: 2.0, realRangeKm: 75 },
    },
    'Kinetic Green': {
      Zing: { batteryKwh: 1.8, realRangeKm: 70 },
      Zoom: { batteryKwh: 2.0, realRangeKm: 75 },
      Flex: { batteryKwh: 3.1, realRangeKm: 100 },
    },
    'AMO Electric': {
      Jaunty: { batteryKwh: 1.6, realRangeKm: 65 },
      'Jaunty-3W': { batteryKwh: 1.8, realRangeKm: 70 },
      Inspirer: { batteryKwh: 1.6, realRangeKm: 65 },
      'Feisty EV': { batteryKwh: 1.8, realRangeKm: 70 },
      Brisk: { batteryKwh: 1.6, realRangeKm: 65 },
    },
    River: { Indie: { batteryKwh: 4.0, realRangeKm: 110 } },
    BattRE: {
      'LOEV+': { batteryKwh: 2.0, realRangeKm: 75 },
      Storie: { batteryKwh: 3.1, realRangeKm: 100 },
    },
    Komaki: {
      'X One': { batteryKwh: 1.6, realRangeKm: 65 },
      Venice: { batteryKwh: 2.5, realRangeKm: 85 },
      SE: { batteryKwh: 2.8, realRangeKm: 95 },
    },
    "Lord's": {
      Zoom: { batteryKwh: 1.8, realRangeKm: 70 },
      Stylon: { batteryKwh: 2.0, realRangeKm: 75 },
      Bijli: { batteryKwh: 1.6, realRangeKm: 65 },
    },
    Yakuza: {
      Rubie: { batteryKwh: 1.8, realRangeKm: 70 },
      Neu: { batteryKwh: 1.8, realRangeKm: 70 },
    },
    'Joy e-bike': {
      Mihos: { batteryKwh: 2.5, realRangeKm: 90 },
      Glob: { batteryKwh: 1.6, realRangeKm: 65 },
      Wolf: { batteryKwh: 1.6, realRangeKm: 65 },
    },
    LML: { Star: { batteryKwh: 4.0, realRangeKm: 115 } },
    Numeros: { 'n-first': { batteryKwh: 3.0, realRangeKm: 95 } },
    'Green EV': { Udaan: { batteryKwh: 1.8, realRangeKm: 70 } },
    'Kyte Energy': { 'Stella S Pro+': { batteryKwh: 2.4, realRangeKm: 85 } },
    'MOTO volt': { M7: { batteryKwh: 3.0, realRangeKm: 95 } },
    Tunwal: {
      Roma: { batteryKwh: 2.0, realRangeKm: 75 },
      'Sport 63': { batteryKwh: 1.8, realRangeKm: 70 },
    },
    VinFast: {
      Feliz: { batteryKwh: 3.5, realRangeKm: 115 },
      Evo: { batteryKwh: 3.5, realRangeKm: 120 },
    },
  },
};

const CATEGORY_DEFAULT_SPECS: Record<string, VehicleSpecs> = {
  Car: { batteryKwh: 35, realRangeKm: 280 },
  Bike: { batteryKwh: 3.5, realRangeKm: 100 },
  Scooty: { batteryKwh: 3.0, realRangeKm: 80 },
  'E-Rickshaw': { batteryKwh: 5.0, realRangeKm: 90 },
};

/** Returns exact batteryKwh and realRangeKm for a model, with safe category fallback. */
export function getVehicleSpecs(type?: string, brand?: string, model?: string): VehicleSpecs {
  if (type && brand && model) {
    const found = vehicleSpecsDatabase[type]?.[brand]?.[model];
    if (found) return found;
  }
  return CATEGORY_DEFAULT_SPECS[type || 'Car'] || CATEGORY_DEFAULT_SPECS.Car;
}

/** Backward-compatible Type -> Brand -> Model[] map for dropdowns. */
export const vehicleDatabase: Record<string, Record<string, string[]>> = Object.fromEntries(
  Object.entries(vehicleSpecsDatabase).map(([type, brands]) => [
    type,
    Object.fromEntries(Object.entries(brands).map(([brand, models]) => [brand, Object.keys(models)])),
  ])
);
