import { EMISSION_FACTOR } from '@/utils/constants';
import { EnergyRecord, MonthlySummary, EnergyBreakdown } from '@/types';
import { CHART_COLORS } from '@/utils/constants';

export function calculateEmission(electricity: number, gas: number, steam: number): number {
  return (
    electricity * EMISSION_FACTOR.electricity +
    gas * EMISSION_FACTOR.gas +
    steam * EMISSION_FACTOR.steam
  );
}

export function calculateRecordEmission(record: EnergyRecord): number {
  return calculateEmission(record.electricity, record.gas, record.steam);
}

export function aggregateMonthlySummary(records: EnergyRecord[], month: string): MonthlySummary {
  const monthRecords = records.filter(r => r.month === month);
  const electricity = monthRecords.reduce((sum, r) => sum + r.electricity, 0);
  const gas = monthRecords.reduce((sum, r) => sum + r.gas, 0);
  const steam = monthRecords.reduce((sum, r) => sum + r.steam, 0);
  const totalEmission = calculateEmission(electricity, gas, steam);

  return {
    month,
    electricity,
    gas,
    steam,
    totalEmission,
  };
}

export function aggregateMonthlyRange(
  records: EnergyRecord[],
  months: string[]
): MonthlySummary[] {
  return months.map(month => aggregateMonthlySummary(records, month));
}

export function getEnergyBreakdown(summary: MonthlySummary): EnergyBreakdown[] {
  const electricityEmission = summary.electricity * EMISSION_FACTOR.electricity;
  const gasEmission = summary.gas * EMISSION_FACTOR.gas;
  const steamEmission = summary.steam * EMISSION_FACTOR.steam;

  return [
    {
      name: '电力',
      value: summary.electricity,
      emission: electricityEmission,
      color: CHART_COLORS.electricity,
    },
    {
      name: '燃气',
      value: summary.gas,
      emission: gasEmission,
      color: CHART_COLORS.gas,
    },
    {
      name: '蒸汽',
      value: summary.steam,
      emission: steamEmission,
      color: CHART_COLORS.steam,
    },
  ];
}

export function calculateYearTotal(monthlyData: MonthlySummary[]): {
  totalElectricity: number;
  totalGas: number;
  totalSteam: number;
  totalEmission: number;
} {
  return monthlyData.reduce(
    (acc, m) => ({
      totalElectricity: acc.totalElectricity + m.electricity,
      totalGas: acc.totalGas + m.gas,
      totalSteam: acc.totalSteam + m.steam,
      totalEmission: acc.totalEmission + m.totalEmission,
    }),
    { totalElectricity: 0, totalGas: 0, totalSteam: 0, totalEmission: 0 }
  );
}

export function calculateReductionRate(
  currentEmission: number,
  previousEmission: number
): number {
  if (previousEmission === 0) return 0;
  return ((previousEmission - currentEmission) / previousEmission) * 100;
}

export function calculateProgress(actual: number, target: number): number {
  if (target === 0) return 0;
  return Math.min(100, (actual / target) * 100);
}

export function validateEnergyData(
  electricity: number,
  gas: number,
  steam: number,
  historicalData?: MonthlySummary[]
): { valid: boolean; warnings: string[] } {
  const warnings: string[] = [];

  if (electricity < 0 || gas < 0 || steam < 0) {
    warnings.push('能源消耗数据不能为负数');
  }

  if (historicalData && historicalData.length > 0) {
    const avgElectricity = historicalData.reduce((s, m) => s + m.electricity, 0) / historicalData.length;
    const avgGas = historicalData.reduce((s, m) => s + m.gas, 0) / historicalData.length;
    const avgSteam = historicalData.reduce((s, m) => s + m.steam, 0) / historicalData.length;

    if (avgElectricity > 0 && Math.abs(electricity - avgElectricity) / avgElectricity > 0.5) {
      warnings.push('用电量与历史均值偏差超过50%，请确认数据准确性');
    }
    if (avgGas > 0 && Math.abs(gas - avgGas) / avgGas > 0.5) {
      warnings.push('用气量与历史均值偏差超过50%，请确认数据准确性');
    }
    if (avgSteam > 0 && Math.abs(steam - avgSteam) / avgSteam > 0.5) {
      warnings.push('蒸汽量与历史均值偏差超过50%，请确认数据准确性');
    }
  }

  return {
    valid: warnings.length === 0,
    warnings,
  };
}
