export interface Factory {
  id: string;
  name: string;
  address: string;
  contact: string;
}

export interface Equipment {
  id: string;
  factoryId: string;
  name: string;
  type: string;
}

export type RecordStatus = 'normal' | 'exception' | 'pending';

export interface EnergyRecord {
  id: string;
  factoryId: string;
  equipmentId: string;
  month: string;
  electricity: number;
  gas: number;
  steam: number;
  status: RecordStatus;
  exceptionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export type ProjectType = 'solar' | 'energy_saving' | 'green_power' | 'other';
export type ProjectStatus = 'planning' | 'in_progress' | 'completed';

export interface ReductionProject {
  id: string;
  name: string;
  type: ProjectType;
  status: ProjectStatus;
  budget: number;
  actualCost: number;
  ownerId: string;
  ownerName: string;
  expectedReduction: number;
  actualReduction: number;
  startDate: string;
  endDate: string;
  description: string;
  createdAt: string;
}

export interface EmissionFactor {
  electricity: number;
  gas: number;
  steam: number;
}

export interface MonthlySummary {
  month: string;
  electricity: number;
  gas: number;
  steam: number;
  totalEmission: number;
}

export interface EnergyBreakdown {
  name: string;
  value: number;
  emission: number;
  color: string;
}

export type ApprovalStatus = 'approved' | 'rejected' | 'pending';
export type ApprovalType = 'emission_record' | 'project';

export interface ApprovalRecord {
  id: string;
  recordId: string;
  type: ApprovalType;
  approverId: string;
  approverName: string;
  status: ApprovalStatus;
  comment: string;
  createdAt: string;
  relatedName?: string;
}

export type TodoType = 'missing_data' | 'approval';
export type Priority = 'high' | 'medium' | 'low';

export interface TodoItem {
  id: string;
  type: TodoType;
  title: string;
  description: string;
  priority: Priority;
  dueDate: string;
  completed: boolean;
  completedAt?: string;
  relatedId?: string;
  relatedName?: string;
}

export interface IndustryBenchmark {
  industry: string;
  emissionPerUnit: number;
  unit: string;
}

export interface AnnualReportData {
  year: number;
  totalEmission: number;
  targetEmission: number;
  reductionAmount: number;
  factoryEmissions: {
    factoryId: string;
    factoryName: string;
    emission: number;
    percentage: number;
  }[];
  monthlyData: MonthlySummary[];
}

export interface UploadedFile {
  id: string;
  name: string;
  size: number;
  status: 'uploading' | 'success' | 'error';
  progress: number;
  error?: string;
}
