import { EmissionFactor, IndustryBenchmark } from '@/types';

export const EMISSION_FACTOR: EmissionFactor = {
  electricity: 0.000581,
  gas: 0.0021622,
  steam: 0.11,
};

export const ENERGY_UNITS = {
  electricity: 'kWh',
  gas: 'm³',
  steam: 't',
  emission: 'tCO₂',
};

export const PROJECT_TYPE_LABELS: Record<string, string> = {
  solar: '光伏发电',
  energy_saving: '节能改造',
  green_power: '绿电采购',
  other: '其他措施',
};

export const PROJECT_TYPE_COLORS: Record<string, string> = {
  solar: 'bg-amber-100 text-amber-800',
  energy_saving: 'bg-primary-100 text-primary-800',
  green_power: 'bg-info-100 text-info-800',
  other: 'bg-slate-100 text-slate-800',
};

export const PROJECT_STATUS_LABELS: Record<string, string> = {
  planning: '规划中',
  in_progress: '进行中',
  completed: '已完成',
};

export const PROJECT_STATUS_COLORS: Record<string, string> = {
  planning: 'bg-slate-100 text-slate-700',
  in_progress: 'bg-info-100 text-info-700',
  completed: 'bg-primary-100 text-primary-700',
};

export const RECORD_STATUS_LABELS: Record<string, string> = {
  normal: '正常',
  exception: '异常',
  pending: '待审核',
};

export const RECORD_STATUS_COLORS: Record<string, string> = {
  normal: 'bg-primary-100 text-primary-800',
  exception: 'bg-warning-100 text-warning-800',
  pending: 'bg-amber-100 text-amber-800',
};

export const APPROVAL_STATUS_LABELS: Record<string, string> = {
  approved: '已通过',
  rejected: '已驳回',
  pending: '待审批',
};

export const APPROVAL_STATUS_COLORS: Record<string, string> = {
  approved: 'bg-primary-100 text-primary-800',
  rejected: 'bg-red-100 text-red-800',
  pending: 'bg-amber-100 text-amber-800',
};

export const PRIORITY_LABELS: Record<string, string> = {
  high: '高',
  medium: '中',
  low: '低',
};

export const PRIORITY_COLORS: Record<string, string> = {
  high: 'bg-red-100 text-red-800',
  medium: 'bg-warning-100 text-warning-800',
  low: 'bg-slate-100 text-slate-800',
};

export const TODO_TYPE_LABELS: Record<string, string> = {
  missing_data: '待补数据',
  approval: '待审批',
};

export const INDUSTRY_BENCHMARKS: IndustryBenchmark[] = [
  { industry: '电子制造', emissionPerUnit: 0.35, unit: 'tCO₂/万元产值' },
  { industry: '机械加工', emissionPerUnit: 0.42, unit: 'tCO₂/万元产值' },
  { industry: '化工', emissionPerUnit: 1.25, unit: 'tCO₂/万元产值' },
  { industry: '纺织', emissionPerUnit: 0.28, unit: 'tCO₂/万元产值' },
  { industry: '食品加工', emissionPerUnit: 0.31, unit: 'tCO₂/万元产值' },
  { industry: '医药', emissionPerUnit: 0.38, unit: 'tCO₂/万元产值' },
];

export const CHART_COLORS = {
  electricity: '#3b82f6',
  gas: '#f97316',
  steam: '#8b5cf6',
  emission: '#22c55e',
  grid: '#e2e8f0',
  text: '#64748b',
};

export const ANNUAL_REDUCTION_TARGET = 500;
