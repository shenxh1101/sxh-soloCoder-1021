import { create } from 'zustand';
import { ReductionProject } from '@/types';
import { MOCK_PROJECTS } from '@/services/mockData';
import { generateId } from '@/utils/format';
import {
  saveToStorage,
  loadFromStorage,
  isStorageInitialized,
  STORAGE_KEYS,
} from '@/utils/storage';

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
  resetToDemoData: () => void;
  clearAllData: () => void;
}

function persistProjectData(projects: ReductionProject[]): void {
  saveToStorage(STORAGE_KEYS.PROJECTS, projects);
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  loading: false,

  initData: () => {
    set({ loading: true });
    setTimeout(() => {
      if (isStorageInitialized()) {
        const savedProjects = loadFromStorage<ReductionProject[]>(STORAGE_KEYS.PROJECTS, MOCK_PROJECTS);
        set({
          projects: savedProjects.length > 0 ? savedProjects : MOCK_PROJECTS,
          loading: false,
        });
      } else {
        set({
          projects: MOCK_PROJECTS,
          loading: false,
        });
        persistProjectData(MOCK_PROJECTS);
      }
    }, 200);
  },

  addProject: (project) => {
    const newProject: ReductionProject = {
      ...project,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    set((state) => {
      const newProjects = [...state.projects, newProject];
      persistProjectData(newProjects);
      return { projects: newProjects };
    });
  },

  updateProject: (id, updates) => {
    set((state) => {
      const newProjects = state.projects.map((p) =>
        p.id === id ? { ...p, ...updates } : p
      );
      persistProjectData(newProjects);
      return { projects: newProjects };
    });
  },

  deleteProject: (id) => {
    set((state) => {
      const newProjects = state.projects.filter((p) => p.id !== id);
      persistProjectData(newProjects);
      return { projects: newProjects };
    });
  },

  updateActualReduction: (id, amount) => {
    set((state) => {
      const newProjects = state.projects.map((p) =>
        p.id === id ? { ...p, actualReduction: amount } : p
      );
      persistProjectData(newProjects);
      return { projects: newProjects };
    });
  },

  updateActualCost: (id, cost) => {
    set((state) => {
      const newProjects = state.projects.map((p) =>
        p.id === id ? { ...p, actualCost: cost } : p
      );
      persistProjectData(newProjects);
      return { projects: newProjects };
    });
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

  resetToDemoData: () => {
    set({ projects: MOCK_PROJECTS });
    persistProjectData(MOCK_PROJECTS);
  },

  clearAllData: () => {
    set({ projects: [] });
    persistProjectData([]);
  },
}));
