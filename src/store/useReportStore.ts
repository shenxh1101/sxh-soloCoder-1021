import { create } from 'zustand';
import { TodoItem, ApprovalRecord, AnnualReportData, MonthlySummary } from '@/types';
import { MOCK_TODOS, MOCK_APPROVALS } from '@/services/mockData';
import { generateId } from '@/utils/format';
import { ANNUAL_REDUCTION_TARGET } from '@/utils/constants';

interface ReportState {
  todos: TodoItem[];
  approvals: ApprovalRecord[];
  loading: boolean;
  initData: () => void;
  completeTodo: (id: string) => void;
  addApproval: (approval: Omit<ApprovalRecord, 'id' | 'createdAt'>) => void;
  getPendingTodos: () => TodoItem[];
  getPendingTodosCount: () => number;
  getAnnualReport: (year: number, monthlyData: MonthlySummary[]) => AnnualReportData;
  exportReport: (format: 'excel' | 'pdf') => void;
}

export const useReportStore = create<ReportState>((set, get) => ({
  todos: [],
  approvals: [],
  loading: false,

  initData: () => {
    set({ loading: true });
    setTimeout(() => {
      set({
        todos: MOCK_TODOS,
        approvals: MOCK_APPROVALS,
        loading: false,
      });
    }, 200);
  },

  completeTodo: (id) => {
    set((state) => ({
      todos: state.todos.map((t) =>
        t.id === id ? { ...t, completed: true } : t
      ),
    }));
  },

  addApproval: (approval) => {
    const newApproval: ApprovalRecord = {
      ...approval,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    set((state) => ({
      approvals: [...state.approvals, newApproval],
    }));
  },

  getPendingTodos: () => {
    return get().todos.filter((t) => !t.completed);
  },

  getPendingTodosCount: () => {
    return get().todos.filter((t) => !t.completed).length;
  },

  getAnnualReport: (year, monthlyData) => {
    const yearData = monthlyData.filter((m) => m.month.startsWith(year.toString()));
    const totalEmission = yearData.reduce((sum, m) => sum + m.totalEmission, 0);
    const targetEmission = totalEmission - ANNUAL_REDUCTION_TARGET;

    const factoryMap: Record<string, { name: string; emission: number }> = {};

    return {
      year,
      totalEmission,
      targetEmission,
      reductionAmount: ANNUAL_REDUCTION_TARGET,
      factoryEmissions: Object.entries(factoryMap).map(([factoryId, data]) => ({
        factoryId,
        factoryName: data.name,
        emission: data.emission,
        percentage: totalEmission > 0 ? (data.emission / totalEmission) * 100 : 0,
      })),
      monthlyData: yearData,
    };
  },

  exportReport: (format) => {
    console.log(`Exporting report as ${format}...`);
    alert(`报表已导出为 ${format.toUpperCase()} 格式`);
  },
}));
