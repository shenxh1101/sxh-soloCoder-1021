import { create } from 'zustand';
import { ReductionProject } from '@/types';
import { MOCK_PROJECTS } from '@/services/mockData';
import { generateId } from '@/utils/format';

interface ProjectState {
  projects: ReductionProject[];
  loading: boolean;
  initData: () => void;
  addProject: (project: Omit<ReductionProject, 'id' | 'createdAt'>) => void;
  updateProject: (id: string, updates: Partial<ReductionProject>) => void;
  deleteProject: (id: string) => void;
  updateActualReduction: (id: string, amount: number) => void;
  updateActualCost: (id: string, cost: number) => void;
  getProjectsByStatus: (status: string) => ReductionProject[];
  getTotalExpectedReduction: () => number;
  getTotalActualReduction: () => number;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  loading: false,

  initData: () => {
    set({ loading: true });
    setTimeout(() => {
      set({
        projects: MOCK_PROJECTS,
        loading: false,
      });
    }, 200);
  },

  addProject: (project) => {
    const newProject: ReductionProject = {
      ...project,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    set((state) => ({
      projects: [...state.projects, newProject],
    }));
  },

  updateProject: (id, updates) => {
    set((state) => ({
      projects: state.projects.map((p) =>
        p.id === id ? { ...p, ...updates } : p
      ),
    }));
  },

  deleteProject: (id) => {
    set((state) => ({
      projects: state.projects.filter((p) => p.id !== id),
    }));
  },

  updateActualReduction: (id, amount) => {
    set((state) => ({
      projects: state.projects.map((p) =>
        p.id === id ? { ...p, actualReduction: amount } : p
      ),
    }));
  },

  updateActualCost: (id, cost) => {
    set((state) => ({
      projects: state.projects.map((p) =>
        p.id === id ? { ...p, actualCost: cost } : p
      ),
    }));
  },

  getProjectsByStatus: (status) => {
    return get().projects.filter((p) => p.status === status);
  },

  getTotalExpectedReduction: () => {
    return get().projects.reduce((sum, p) => sum + p.expectedReduction, 0);
  },

  getTotalActualReduction: () => {
    return get().projects.reduce((sum, p) => sum + p.actualReduction, 0);
  },
}));
