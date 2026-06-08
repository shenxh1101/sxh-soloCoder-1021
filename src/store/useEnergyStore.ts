import { create } from 'zustand';
import { EnergyRecord, Factory, Equipment } from '@/types';
import {
  MOCK_FACTORIES,
  MOCK_EQUIPMENTS,
  generateMockEnergyRecords,
} from '@/services/mockData';
import { generateId } from '@/utils/format';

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
}

export const useEnergyStore = create<EnergyState>((set, get) => ({
  factories: [],
  equipments: [],
  records: [],
  loading: false,

  initData: () => {
    set({
      loading: true,
    });
    setTimeout(() => {
      set({
        factories: MOCK_FACTORIES,
        equipments: MOCK_EQUIPMENTS,
        records: generateMockEnergyRecords(),
        loading: false,
      });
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
    set((state) => ({
      records: [...state.records, newRecord],
    }));
  },

  updateRecord: (id, updates) => {
    set((state) => ({
      records: state.records.map((r) =>
        r.id === id ? { ...r, ...updates, updatedAt: new Date().toISOString() } : r
      ),
    }));
  },

  deleteRecord: (id) => {
    set((state) => ({
      records: state.records.filter((r) => r.id !== id),
    }));
  },

  markException: (id, reason) => {
    set((state) => ({
      records: state.records.map((r) =>
        r.id === id
          ? { ...r, status: 'exception', exceptionReason: reason, updatedAt: new Date().toISOString() }
          : r
      ),
    }));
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
}));
