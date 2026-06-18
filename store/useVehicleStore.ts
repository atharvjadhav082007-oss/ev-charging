import { create } from 'zustand';
import { Vehicle } from '../data/dummyData';

interface VehicleState {
  activeVehicleId: string | null;
  vehicles: Vehicle[];
  selectedType: string;
  selectedBrand: string;
  setVehicles: (vehicles: Vehicle[]) => void;
  setActiveVehicleId: (id: string) => void;
  addVehicle: (vehicle: Vehicle) => void;
  removeVehicle: (id: string) => void;
  setSelectedType: (type: string) => void;
  setSelectedBrand: (brand: string) => void;

}

export const useVehicleStore = create<VehicleState>((set) => ({
  activeVehicleId: null,
  vehicles: [],
  selectedType: '',
  selectedBrand: '',
  setVehicles: (vehicles: Vehicle[]) => set({ vehicles }),
  setActiveVehicleId: (id: string) => set({ activeVehicleId: id }),
  addVehicle: (vehicle: Vehicle) => set((state) => ({
    vehicles: [...state.vehicles, vehicle],
    activeVehicleId: vehicle.id,
  })),
  removeVehicle: (id: string) => set((state) => {
    const newVehicles = state.vehicles.filter(v => v.id !== id);
    return {
      vehicles: newVehicles,
      activeVehicleId: state.activeVehicleId === id && newVehicles.length > 0 ? newVehicles[0].id : state.activeVehicleId
    };
  }),
  setSelectedType: (type: string) => set({ selectedType: type }),
  setSelectedBrand: (brand: string) => set({ selectedBrand: brand }),
}));
