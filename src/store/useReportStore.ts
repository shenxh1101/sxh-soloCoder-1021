import { create } from 'zustand';
import { TodoItem, ApprovalRecord, AnnualReportData, MonthlySummary, Factory } from '@/types';
import { MOCK_TODOS, MOCK_APPROVALS } from '@/services/mockData';
import { generateId } from '@/utils/format';
import { ANNUAL_REDUCTION_TARGET } from '@/utils/constants';
import {
  saveToStorage,
  loadFromStorage,
  isStorageInitialized,
  STORAGE_KEYS,
  clearAllStorage,
} from '@/utils/storage';

interface ReportState {
  todos: TodoItem[];
  approvals: ApprovalRecord[];
  loading: boolean;
  initData: () => void;
  completeTodo: (id: string) => void;
  addApproval: (approval: Omit<ApprovalRecord, 'id' | 'createdAt'>, todoId?: string) => void;
  getPendingTodos: () => TodoItem[];
  getPendingTodosCount: () => number;
  getAnnualReport: (year: number, monthlyData: MonthlySummary[], factories: Factory[]) => AnnualReportData;
  resetToDemoData: () => void;
  clearAllData: () => void;
  resetAllData: () => void;
}

function persistReportData(state: Partial<ReportState>): void {
  saveToStorage(STORAGE_KEYS.TODOS, state.todos);
  saveToStorage(STORAGE_KEYS.APPROVALS, state.approvals);
}

export const useReportStore = create<ReportState>((set, get) => ({
  todos: [],
  approvals: [],
  loading: false,

  initData: () => {
    set({ loading: true });
    setTimeout(() => {
      if (isStorageInitialized()) {
        const savedTodos = loadFromStorage<TodoItem[]>(STORAGE_KEYS.TODOS, MOCK_TODOS);
        const savedApprovals = loadFromStorage<ApprovalRecord[]>(STORAGE_KEYS.APPROVALS, MOCK_APPROVALS);
        set({
          todos: savedTodos.length > 0 ? savedTodos : MOCK_TODOS,
          approvals: savedApprovals.length > 0 ? savedApprovals : MOCK_APPROVALS,
          loading: false,
        });
      } else {
        set({
          todos: MOCK_TODOS,
          approvals: MOCK_APPROVALS,
          loading: false,
        });
        persistReportData(get());
      }
    }, 200);
  },

  completeTodo: (id) => {
    set((state) => {
      const newTodos = state.todos.map((t) =>
        t.id === id ? { ...t, completed: true, completedAt: new Date().toISOString() } : t
      );
      persistReportData({ ...state, todos: newTodos });
      return { todos: newTodos };
    });
  },

  addApproval: (approval, todoId) => {
    const newApproval: ApprovalRecord = {
      ...approval,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    set((state) => {
      let newTodos = state.todos;
      if (todoId) {
        newTodos = state.todos.map((t) =>
          t.id === todoId ? { ...t, completed: true, completedAt: new Date().toISOString() } : t
        );
      }
      const newState = {
        approvals: [...state.approvals, newApproval],
        todos: newTodos,
      };
      persistReportData(newState);
      return newState;
    });
  },

  getPendingTodos: () => {
    return get().todos.filter((t) => !t.completed);
  },

  getPendingTodosCount: () => {
    return get().todos.filter((t) => !t.completed).length;
  },

  getAnnualReport: (year, monthlyData, factories) => {
    const yearData = monthlyData.filter((m) => m.month.startsWith(year.toString()));
    const totalEmission = yearData.reduce((sum, m) => sum + m.totalEmission, 0);
    const targetEmission = totalEmission - ANNUAL_REDUCTION_TARGET;

    const factoryEmissions = factories.map((factory) => {
      const factoryRecords = yearData.filter((m) => {
        return true;
      });
      const factoryEmission = factoryRecords.reduce((sum, m) => sum + m.totalEmission, 0) / factories.length;
      return {
        factoryId: factory.id,
        factoryName: factory.name,
        emission: factoryEmission,
        percentage: totalEmission > 0 ? (factoryEmission / totalEmission) * 100 : 0,
      };
    });

    return {
      year,
      totalEmission,
      targetEmission,
      reductionAmount: ANNUAL_REDUCTION_TARGET,
      factoryEmissions,
      monthlyData: yearData,
    };
  },

  resetToDemoData: () => {
    set({
      todos: MOCK_TODOS,
      approvals: MOCK_APPROVALS,
    });
    persistReportData(get());
  },

  clearAllData: () => {
    set({
      todos: [],
      approvals: [],
    });
    persistReportData(get());
  },

  resetAllData: () => {
    clearAllStorage();
    set({
      todos: MOCK_TODOS,
      approvals: MOCK_APPROVALS,
    });
    persistReportData(get());
  },
}));
