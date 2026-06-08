import { useEffect, useMemo, useState } from 'react';
import {
  Zap,
  Flame,
  Cloud,
  Leaf,
  TrendingUp,
  TrendingDown,
  Calendar,
  Target,
} from 'lucide-react';
import { useEnergyStore } from '@/store/useEnergyStore';
import { useProjectStore } from '@/store/useProjectStore';
import {
  aggregateMonthlyRange,
  getEnergyBreakdown,
  calculateProgress,
} from '@/services/emissionCalc';
import {
  getCurrentMonth,
  generateMonthRange,
  formatNumber,
  formatMonth,
  formatCompactNumber,
  getPreviousMonth,
} from '@/utils/format';
import { ANNUAL_REDUCTION_TARGET, ENERGY_UNITS } from '@/utils/constants';
import EmissionTrendChart from '@/components/charts/EmissionTrendChart';
import EnergyPieChart from '@/components/charts/EnergyPieChart';
import ReductionComparisonChart from '@/components/charts/ReductionComparisonChart';

interface StatCardProps {
  title: string;
  value: string;
  unit: string;
  trend: number;
  icon: React.ReactNode;
  gradientClass: string;
  delay: number;
}

function StatCard({ title, value, unit, trend, icon, gradientClass, delay }: StatCardProps) {
  const isPositive = trend > 0;
  const isNeutral = trend === 0;

  return (
    <div
      className={`${gradientClass} rounded-2xl p-6 text-white relative overflow-hidden animate-fade-in-up`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />

      <div className="relative z-10">
        <div className="flex items-center justify-between mb-4">
          <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-sm">
            {icon}
          </div>
          <div
            className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
              isNeutral
                ? 'bg-white/20'
                : isPositive
                ? 'bg-red-500/30'
                : 'bg-green-500/30'
            }`}
          >
            {isNeutral ? (
              <span className="ml-0.5">—</span>
            ) : isPositive ? (
              <TrendingUp className="w-3 h-3" />
            ) : (
              <TrendingDown className="w-3 h-3" />
            )}
            <span>{Math.abs(trend).toFixed(1)}%</span>
          </div>
        </div>

        <p className="text-white/80 text-sm mb-1">{title}</p>
        <div className="flex items-baseline gap-1">
          <span className="text-3xl font-bold font-mono-nums">{value}</span>
          <span className="text-white/70 text-sm">{unit}</span>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { initData, records, factories } = useEnergyStore();
  const { initData: initProjects, projects, getTotalActualReduction } = useProjectStore();
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());

  useEffect(() => {
    initData();
    initProjects();
  }, [initData, initProjects]);

  const months = useMemo(() => {
    return generateMonthRange(getCurrentMonth(), 12);
  }, []);

  const monthlyData = useMemo(() => {
    return aggregateMonthlyRange(records, months);
  }, [records, months]);

  const currentMonthData = useMemo(() => {
    return monthlyData.find((m) => m.month === selectedMonth);
  }, [monthlyData, selectedMonth]);

  const previousMonthData = useMemo(() => {
    const prevMonth = getPreviousMonth(selectedMonth);
    return monthlyData.find((m) => m.month === prevMonth);
  }, [monthlyData, selectedMonth]);

  const energyBreakdown = useMemo(() => {
    if (!currentMonthData) return [];
    return getEnergyBreakdown(currentMonthData);
  }, [currentMonthData]);

  const trends = useMemo(() => {
    if (!currentMonthData || !previousMonthData) return { electricity: 0, gas: 0, steam: 0, emission: 0 };
    const calcTrend = (curr: number, prev: number) => {
      if (prev === 0) return 0;
      return ((curr - prev) / prev) * 100;
    };
    return {
      electricity: calcTrend(currentMonthData.electricity, previousMonthData.electricity),
      gas: calcTrend(currentMonthData.gas, previousMonthData.gas),
      steam: calcTrend(currentMonthData.steam, previousMonthData.steam),
      emission: calcTrend(currentMonthData.totalEmission, previousMonthData.totalEmission),
    };
  }, [currentMonthData, previousMonthData]);

  const totalReduction = getTotalActualReduction();
  const reductionProgress = calculateProgress(totalReduction, ANNUAL_REDUCTION_TARGET);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">数据总览</h2>
          <p className="text-slate-500 mt-1">
            <Calendar className="w-4 h-4 inline mr-1" />
            {formatMonth(selectedMonth)} 碳排放概览
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="form-select w-40"
          >
            {months.map((month) => (
              <option key={month} value={month}>
              {formatMonth(month)}
            </option>
          ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="本月用电量"
          value={formatCompactNumber(currentMonthData?.electricity || 0)}
          unit={ENERGY_UNITS.electricity}
          trend={trends.electricity}
          icon={<Zap className="w-6 h-6" />}
          gradientClass="stat-card-gradient-electricity"
          delay={0}
        />
        <StatCard
          title="本月用气量"
          value={formatCompactNumber(currentMonthData?.gas || 0)}
          unit={ENERGY_UNITS.gas}
          trend={trends.gas}
          icon={<Flame className="w-6 h-6" />}
          gradientClass="stat-card-gradient-gas"
          delay={50}
        />
        <StatCard
          title="本月蒸汽量"
          value={formatNumber(currentMonthData?.steam || 0, 1)}
          unit={ENERGY_UNITS.steam}
          trend={trends.steam}
          icon={<Cloud className="w-6 h-6" />}
          gradientClass="stat-card-gradient-steam"
          delay={100}
        />
        <StatCard
          title="本月碳排放"
          value={formatNumber(currentMonthData?.totalEmission || 0, 2)}
          unit={ENERGY_UNITS.emission}
          trend={trends.emission}
          icon={<Leaf className="w-6 h-6" />}
          gradientClass="stat-card-gradient-emission"
          delay={150}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card animate-fade-in-up animate-stagger-3">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-slate-800">碳排放趋势</h3>
              <p className="text-sm text-slate-500">近12个月碳排放变化趋势</p>
            </div>
          </div>
          <EmissionTrendChart data={monthlyData} height={300} />
        </div>

        <div className="card animate-fade-in-up animate-stagger-4">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-slate-800">能源结构</h3>
              <p className="text-sm text-slate-500">各类能源碳排放占比</p>
            </div>
          </div>
          <EnergyPieChart data={energyBreakdown} height={260} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card animate-fade-in-up animate-stagger-5">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
              <Target className="w-5 h-5 text-primary-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-800">年度减排进度</h3>
              <p className="text-sm text-slate-500">{ANNUAL_REDUCTION_TARGET} tCO₂ 目标</p>
            </div>
          </div>
          <div className="text-center mb-4">
            <div className="text-4xl font-bold text-primary-600 font-mono-nums">
              {formatNumber(totalReduction, 1)}
            </div>
            <div className="text-sm text-slate-500 mt-1">
              已减排 tCO₂
            </div>
          </div>
          <div className="progress-bar h-3 mb-2">
            <div
              className="progress-bar-fill h-full"
              style={{ width: `${reductionProgress}%` }}
            />
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-500">完成度</span>
            <span className="font-medium text-primary-600">{reductionProgress.toFixed(1)}%</span>
          </div>
          <div className="mt-6 pt-6 border-t border-slate-100">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-xl font-semibold text-slate-700">{projects.length}</div>
                <div className="text-xs text-slate-500">减排项目</div>
              </div>
              <div className="border-x border-slate-100">
                <div className="text-xl font-semibold text-slate-700">{factories.length}</div>
                <div className="text-xs text-slate-500">厂区数量</div>
              </div>
              <div>
                <div className="text-xl font-semibold text-slate-700">
                  {formatNumber(
                    projects.filter((p) => p.status === 'completed').length,
                    0
                  )}
                </div>
                <div className="text-xs text-slate-500">已完成</div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 card animate-fade-in-up animate-stagger-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-slate-800">减排项目效果对比</h3>
              <p className="text-sm text-slate-500">预期与实际减排量对比</p>
            </div>
          </div>
          <ReductionComparisonChart projects={projects} height={280} />
        </div>
      </div>
    </div>
  );
}
