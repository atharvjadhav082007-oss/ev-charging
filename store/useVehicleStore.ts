import { create } from 'zustand';

interface Vehicle {
  type: string;
  brand: string;
  model: string;
  rto: string;
  batteryKwh: number;
}

interface VehicleState {
  vehicle: Vehicle | null;
  vehicles: Vehicle[];
  selectedType: string;
  selectedBrand: string;
  setVehicle: (vehicle: Vehicle) => void;
  addVehicle: (vehicle: Vehicle) => void;
  setSelectedType: (type: string) => void;
  setSelectedBrand: (brand: string) => void;
}

export const useVehicleStore = create<VehicleState>((set) => ({
  vehicle: null,
  vehicles: [],
  selectedType: '',
  selectedBrand: '',
  setVehicle: (vehicle: Vehicle) => set({ vehicle }),
  addVehicle: (vehicle: Vehicle) => set((state) => ({
    vehicles: [...state.vehicles, vehicle],
    vehicle,
  })),
  setSelectedType: (type: string) => set({ selectedType: type }),
  setSelectedBrand: (brand: string) => set({ selectedBrand: brand }),
}));
