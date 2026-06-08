import { create } from 'zustand';
import { EnergyRecord, Factory, Equipment } from '@/types';
import {
  MOCK_FACTORIES,
  MOCK_EQUIPMENTS,
  generateMockEnergyRecords,
} from '@/services/mockData';
import { generateId } from '@/utils/format';
import {
  saveToStorage,
  loadFromStorage,
  isStorageInitialized,
  markStorageInitialized,
  STORAGE_KEYS,
} from '@/utils/storage';

interface EnergyState {
  factories: Factory[];
  equipments: Equipment[];
  records: EnergyRecord[];
  loading: boolean;
  initData: () => void;
  addRecord: (record: Omit<EnergyRecord, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateRecord: (id: string, updates: Partial<EnergyRecord>) => void;
  deleteRecord: (id: string) => void;
  markException: (id: string, reason: string) => void;
  getRecordsByMonth: (month: string) => EnergyRecord[];
  getRecordsByFactory: (factoryId: string) => EnergyRecord[];
  getEquipmentsByFactory: (factoryId: string) => Equipment[];
  resetToDemoData: () => void;
  clearAllData: () => void;
}

function persistEnergyData(state: Partial<EnergyState>): void {
  saveToStorage(STORAGE_KEYS.FACTORIES, state.factories);
  saveToStorage(STORAGE_KEYS.EQUIPMENTS, state.equipments);
  saveToStorage(STORAGE_KEYS.ENERGY_RECORDS, state.records);
}

export const useEnergyStore = create<EnergyState>((set, get) => ({
  factories: [],
  equipments: [],
  records: [],
  loading: false,

  initData: () => {
    set({ loading: true });
    setTimeout(() => {
      if (isStorageInitialized()) {
        const savedFactories = loadFromStorage<Factory[]>(STORAGE_KEYS.FACTORIES, MOCK_FACTORIES);
        const savedEquipments = loadFromStorage<Equipment[]>(STORAGE_KEYS.EQUIPMENTS, MOCK_EQUIPMENTS);
        const savedRecords = loadFromStorage<EnergyRecord[]>(STORAGE_KEYS.ENERGY_RECORDS, []);

        set({
          factories: savedFactories.length > 0 ? savedFactories : MOCK_FACTORIES,
          equipments: savedEquipments.length > 0 ? savedEquipments : MOCK_EQUIPMENTS,
          records: savedRecords.length > 0 ? savedRecords : generateMockEnergyRecords(),
          loading: false,
        });
      } else {
        const mockRecords = generateMockEnergyRecords();
        set({
          factories: MOCK_FACTORIES,
          equipments: MOCK_EQUIPMENTS,
          records: mockRecords,
          loading: false,
        });
        markStorageInitialized();
        persistEnergyData(get());
      }
    }, 300);
  },

  addRecord: (record) => {
    const now = new Date().toISOString();
    const newRecord: EnergyRecord = {
      ...record,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    };
    set((state) => {
      const newState = {
        records: [...state.records, newRecord],
      };
      persistEnergyData({ ...state, ...newState });
      return newState;
    });
  },

  updateRecord: (id, updates) => {
    set((state) => {
      const newState = {
        records: state.records.map((r) =>
          r.id === id ? { ...r, ...updates, updatedAt: new Date().toISOString() } : r
        ),
      };
      persistEnergyData({ ...state, ...newState });
      return newState;
    });
  },

  deleteRecord: (id) => {
    set((state) => {
      const newState = {
        records: state.records.filter((r) => r.id !== id),
      };
      persistEnergyData({ ...state, ...newState });
      return newState;
    });
  },

  markException: (id, reason) => {
    set((state) => {
      const newState = {
        records: state.records.map((r) =>
          r.id === id
            ? { ...r, status: 'exception' as const, exceptionReason: reason, updatedAt: new Date().toISOString() }
            : r
        ),
      };
      persistEnergyData({ ...state, ...newState });
      return newState;
    });
  },

  getRecordsByMonth: (month) => {
    return get().records.filter((r) => r.month === month);
  },

  getRecordsByFactory: (factoryId) => {
    return get().records.filter((r) => r.factoryId === factoryId);
  },

  getEquipmentsByFactory: (factoryId) => {
    return get().equipments.filter((e) => e.factoryId === factoryId);
  },

  resetToDemoData: () => {
    const mockRecords = generateMockEnergyRecords();
    set({
      factories: MOCK_FACTORIES,
      equipments: MOCK_EQUIPMENTS,
      records: mockRecords,
    });
    persistEnergyData(get());
  },

  clearAllData: () => {
    set({
      records: [],
    });
    persistEnergyData(get());
  },
}));
