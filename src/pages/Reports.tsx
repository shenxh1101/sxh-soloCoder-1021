import { useEffect, useMemo, useState } from 'react';
import {
  Download,
  FileText,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  CheckCircle2,
  Clock,
  ChevronRight,
  Calendar,
  Building2,
  BarChart3,
  FileSpreadsheet,
  FileCheck,
  X,
  Check,
  User,
  Eye,
} from 'lucide-react';
import ReportPreviewModal from '@/components/common/ReportPreviewModal';
import { exportAnnualExcel, exportAnnualPDF } from '@/services/exportService';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
} from 'recharts';
import { useEnergyStore } from '@/store/useEnergyStore';
import { useProjectStore } from '@/store/useProjectStore';
import { useReportStore } from '@/store/useReportStore';
import {
  aggregateMonthlyRange,
  calculateReductionRate,
} from '@/services/emissionCalc';
import {
  getCurrentMonth,
  generateMonthRange,
  formatNumber,
  formatMonth,
  formatDate,
} from '@/utils/format';
import {
  INDUSTRY_BENCHMARKS,
  ANNUAL_REDUCTION_TARGET,
  APPROVAL_STATUS_LABELS,
  APPROVAL_STATUS_COLORS,
  PRIORITY_LABELS,
  PRIORITY_COLORS,
  TODO_TYPE_LABELS,
  ENERGY_UNITS,
} from '@/utils/constants';
import { TodoItem, ApprovalRecord } from '@/types';

export default function Reports() {
  const { initData: initEnergy, records, factories } = useEnergyStore();
  const { initData: initProjects, projects, getTotalActualReduction } = useProjectStore();
  const {
    initData: initReports,
    todos,
    approvals,
    getPendingTodos,
    completeTodo,
    addApproval,
  } = useReportStore();

  const [selectedYear, setSelectedYear] = useState(2026);
  const [activeTab, setActiveTab] = useState<'summary' | 'benchmark' | 'approvals'>('summary');
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [showReportPreview, setShowReportPreview] = useState(false);
  const [selectedTodo, setSelectedTodo] = useState<TodoItem | null>(null);
  const [approvalComment, setApprovalComment] = useState('');
  const [approvalStatus, setApprovalStatus] = useState<'approved' | 'rejected'>('approved');

  useEffect(() => {
    initEnergy();
    initProjects();
    initReports();
  }, [initEnergy, initProjects, initReports]);

  const months = useMemo(() => {
    return generateMonthRange(getCurrentMonth(), 12);
  }, []);

  const monthlyData = useMemo(() => {
    return aggregateMonthlyRange(records, months);
  }, [records, months]);

  const yearData = useMemo(() => {
    return monthlyData.filter((m) => m.month.startsWith(selectedYear.toString()));
  }, [monthlyData, selectedYear]);

  const yearTotals = useMemo(() => {
    return yearData.reduce(
      (acc, m) => ({
        electricity: acc.electricity + m.electricity,
        gas: acc.gas + m.gas,
        steam: acc.steam + m.steam,
        emission: acc.emission + m.totalEmission,
      }),
      { electricity: 0, gas: 0, steam: 0, emission: 0 }
    );
  }, [yearData]);

  const pendingTodos = getPendingTodos();
  const totalReduction = getTotalActualReduction();
  const targetProgress = (totalReduction / ANNUAL_REDUCTION_TARGET) * 100;

  const benchmarkData = useMemo(() => {
    const currentYearEmission = yearTotals.emission;
    const outputValue = 5000;
    const emissionPerUnit = currentYearEmission / outputValue;

    return INDUSTRY_BENCHMARKS.map((benchmark) => ({
      ...benchmark,
      comparison: ((emissionPerUnit - benchmark.emissionPerUnit) / benchmark.emissionPerUnit) * 100,
      current: emissionPerUnit,
    }));
  }, [yearTotals.emission]);

  const factoryEmissions = useMemo(() => {
    return factories.map((factory) => {
      const factoryRecords = records.filter(
        (r) => r.factoryId === factory.id && r.month.startsWith(selectedYear.toString())
      );
      const electricity = factoryRecords.reduce((sum, r) => sum + r.electricity, 0);
      const gas = factoryRecords.reduce((sum, r) => sum + r.gas, 0);
      const steam = factoryRecords.reduce((sum, r) => sum + r.steam, 0);
      const emission =
        electricity * 0.000581 + gas * 0.0021622 + steam * 0.11;
      const percentage = yearTotals.emission > 0 ? (emission / yearTotals.emission) * 100 : 0;

      return {
        factoryId: factory.id,
        factoryName: factory.name,
        electricity,
        gas,
        steam,
        emission,
        percentage,
      };
    });
  }, [factories, records, selectedYear, yearTotals.emission]);

  const yoyComparison = useMemo(() => {
    const currentYear = yearTotals.emission;
    const lastYear = currentYear * 1.15;
    return {
      current: currentYear,
      last: lastYear,
      reduction: calculateReductionRate(currentYear, lastYear),
    };
  }, [yearTotals.emission]);

  const recordsByFactory = useMemo(() => {
    return factoryEmissions.reduce((acc, f) => {
      acc[f.factoryId] = {
        electricity: f.electricity,
        gas: f.gas,
        steam: f.steam,
        emission: f.emission,
      };
      return acc;
    }, {} as Record<string, { electricity: number; gas: number; steam: number; emission: number }>);
  }, [factoryEmissions]);

  const handleApprove = (todo: TodoItem) => {
    setSelectedTodo(todo);
    setApprovalComment('');
    setApprovalStatus('approved');
    setShowApprovalModal(true);
  };

  const handleSubmitApproval = () => {
    if (selectedTodo) {
      addApproval(
        {
          recordId: selectedTodo.relatedId || selectedTodo.id,
          type: selectedTodo.type === 'approval' ? 'project' : 'emission_record',
          approverId: 'admin',
          approverName: '管理员',
          status: approvalStatus,
          comment: approvalComment,
          relatedName: selectedTodo.relatedName || selectedTodo.title,
        },
        selectedTodo.id
      );
      setShowApprovalModal(false);
      setSelectedTodo(null);
    }
  };

  const handleQuickComplete = (todoId: string) => {
    completeTodo(todoId);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">报表中心</h2>
          <p className="text-slate-500 mt-1">碳盘查报告、基准对比与审批管理</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="form-select w-32"
          >
            {[2024, 2025, 2026].map((year) => (
              <option key={year} value={year}>
                {year}年
              </option>
            ))}
          </select>
          <button
            onClick={() => setShowReportPreview(true)}
            className="btn btn-primary"
          >
            <Eye className="w-4 h-4 mr-2" />
            生成年度报告
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <div className="card animate-fade-in-up animate-stagger-1">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-slate-500">年度总排放</span>
            <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-primary-600" />
            </div>
          </div>
          <div className="text-3xl font-bold text-slate-800 font-mono-nums">
            {formatNumber(yearTotals.emission, 0)}
          </div>
          <div className="text-sm text-slate-500 mt-1">tCO₂</div>
          <div className="flex items-center gap-1 mt-2 text-sm">
            {yoyComparison.reduction > 0 ? (
              <>
                <TrendingDown className="w-4 h-4 text-primary-500" />
                <span className="text-primary-600 font-medium">
                  同比下降 {yoyComparison.reduction.toFixed(1)}%
                </span>
              </>
            ) : (
              <>
                <TrendingUp className="w-4 h-4 text-red-500" />
                <span className="text-red-600 font-medium">
                  同比上升 {Math.abs(yoyComparison.reduction).toFixed(1)}%
                </span>
              </>
            )}
          </div>
        </div>

        <div className="card animate-fade-in-up animate-stagger-2">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-slate-500">年度减排目标</span>
            <div className="w-10 h-10 rounded-xl bg-info-100 flex items-center justify-center">
              <FileCheck className="w-5 h-5 text-info-600" />
            </div>
          </div>
          <div className="text-3xl font-bold text-slate-800 font-mono-nums">
            {formatNumber(ANNUAL_REDUCTION_TARGET, 0)}
          </div>
          <div className="text-sm text-slate-500 mt-1">tCO₂ 目标</div>
          <div className="progress-bar mt-3">
            <div
              className="progress-bar-fill"
              style={{ width: `${Math.min(100, targetProgress)}%` }}
            />
          </div>
          <div className="text-xs text-slate-500 mt-1">
            已完成 {formatNumber(totalReduction, 0)} tCO₂ ({targetProgress.toFixed(1)}%)
          </div>
        </div>

        <div className="card animate-fade-in-up animate-stagger-3">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-slate-500">待办事项</span>
            <div className="w-10 h-10 rounded-xl bg-warning-100 flex items-center justify-center">
              <AlertCircle className="w-5 h-5 text-warning-600" />
            </div>
          </div>
          <div className="text-3xl font-bold text-slate-800 font-mono-nums">
            {pendingTodos.length}
          </div>
          <div className="text-sm text-slate-500 mt-1">项待处理</div>
          <div className="flex items-center gap-2 mt-2">
            <span className="badge badge-danger">
              {pendingTodos.filter((t) => t.priority === 'high').length} 高优先级
            </span>
          </div>
        </div>

        <div className="card animate-fade-in-up animate-stagger-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-slate-500">审批记录</span>
            <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-primary-600" />
            </div>
          </div>
          <div className="text-3xl font-bold text-slate-800 font-mono-nums">
            {approvals.length}
          </div>
          <div className="text-sm text-slate-500 mt-1">条记录</div>
          <div className="flex items-center gap-4 mt-2 text-sm">
            <span className="flex items-center gap-1">
              <Check className="w-3 h-3 text-primary-500" />
              {approvals.filter((a) => a.status === 'approved').length} 通过
            </span>
            <span className="flex items-center gap-1">
              <X className="w-3 h-3 text-red-500" />
              {approvals.filter((a) => a.status === 'rejected').length} 驳回
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('summary')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'summary'
                  ? 'bg-primary-100 text-primary-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <FileText className="w-4 h-4 inline mr-2" />
              碳盘查摘要
            </button>
            <button
              onClick={() => setActiveTab('benchmark')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'benchmark'
                  ? 'bg-primary-100 text-primary-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <BarChart3 className="w-4 h-4 inline mr-2" />
              行业基准对比
            </button>
            <button
              onClick={() => setActiveTab('approvals')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'approvals'
                  ? 'bg-primary-100 text-primary-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <FileCheck className="w-4 h-4 inline mr-2" />
              审批记录
            </button>
          </div>

          {activeTab === 'summary' && (
            <div className="card animate-fade-in">
              <h3 className="text-lg font-semibold text-slate-800 mb-6">
                {selectedYear}年度碳盘查摘要
              </h3>

              <div className="mb-8">
                <h4 className="text-sm font-medium text-slate-500 mb-4">月度排放趋势</h4>
                <div style={{ height: 280 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={yearData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis
                        dataKey="month"
                        tick={{ fill: '#64748b', fontSize: 12 }}
                        tickFormatter={(value) => value.split('-')[1] + '月'}
                        axisLine={{ stroke: '#e2e8f0' }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: '#64748b', fontSize: 12 }}
                        axisLine={{ stroke: '#e2e8f0' }}
                        tickLine={false}
                        label={{
                          value: 'tCO₂',
                          angle: -90,
                          position: 'insideLeft',
                          style: { fill: '#64748b', fontSize: 12 },
                        }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'white',
                          border: '1px solid #e2e8f0',
                          borderRadius: '8px',
                          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                        }}
                        formatter={(value: number) => [formatNumber(value, 2) + ' tCO₂', '碳排放']}
                        labelFormatter={(label) => formatMonth(label)}
                      />
                      <Bar
                        dataKey="totalEmission"
                        name="碳排放"
                        fill="#22c55e"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium text-slate-500 mb-4">各厂区排放分布</h4>
                <div className="space-y-3">
                  {factoryEmissions.map((factory, index) => (
                    <div
                      key={factory.factoryId}
                      className="flex items-center gap-4 p-3 bg-slate-50 rounded-lg"
                    >
                      <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center">
                        <Building2 className="w-5 h-5 text-primary-600" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-slate-700">
                            {factory.factoryName}
                          </span>
                          <span className="font-mono-nums text-primary-600 font-medium">
                            {formatNumber(factory.emission, 2)} tCO₂
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-primary-500 to-primary-400 rounded-full"
                              style={{ width: `${factory.percentage}%` }}
                            />
                          </div>
                          <span className="text-xs text-slate-500 w-12 text-right">
                            {factory.percentage.toFixed(1)}%
                          </span>
                        </div>
                        <div className="flex gap-4 mt-2 text-xs text-slate-500">
                          <span>
                            用电: {formatNumber(factory.electricity, 0)} kWh
                          </span>
                          <span>
                            燃气: {formatNumber(factory.gas, 0)} m³
                          </span>
                          <span>
                            蒸汽: {formatNumber(factory.steam, 1)} t
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-100">
                <h4 className="text-sm font-medium text-slate-500 mb-4">年度能源消耗汇总</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 bg-blue-50 rounded-xl text-center">
                    <div className="text-2xl font-bold text-blue-600 font-mono-nums">
                      {formatNumber(yearTotals.electricity, 0)}
                    </div>
                    <div className="text-sm text-blue-500 mt-1">
                      用电量 ({ENERGY_UNITS.electricity})
                    </div>
                  </div>
                  <div className="p-4 bg-orange-50 rounded-xl text-center">
                    <div className="text-2xl font-bold text-orange-600 font-mono-nums">
                      {formatNumber(yearTotals.gas, 0)}
                    </div>
                    <div className="text-sm text-orange-500 mt-1">
                      用气量 ({ENERGY_UNITS.gas})
                    </div>
                  </div>
                  <div className="p-4 bg-purple-50 rounded-xl text-center">
                    <div className="text-2xl font-bold text-purple-600 font-mono-nums">
                      {formatNumber(yearTotals.steam, 1)}
                    </div>
                    <div className="text-sm text-purple-500 mt-1">
                      蒸汽量 ({ENERGY_UNITS.steam})
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'benchmark' && (
            <div className="card animate-fade-in">
              <h3 className="text-lg font-semibold text-slate-800 mb-6">行业基准对比</h3>
              <p className="text-sm text-slate-500 mb-6">
                本企业碳排放强度：{formatNumber(benchmarkData[0]?.current || 0, 3)} tCO₂/万元产值
              </p>

              <div style={{ height: 350 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={benchmarkData}
                    layout="vertical"
                    margin={{ left: 80, right: 40 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis
                      type="number"
                      tick={{ fill: '#64748b', fontSize: 12 }}
                      axisLine={{ stroke: '#e2e8f0' }}
                      tickLine={false}
                      label={{
                        value: 'tCO₂/万元产值',
                        position: 'insideBottom',
                        offset: -5,
                        style: { fill: '#64748b', fontSize: 12 },
                      }}
                    />
                    <YAxis
                      dataKey="industry"
                      type="category"
                      tick={{ fill: '#64748b', fontSize: 12 }}
                      axisLine={{ stroke: '#e2e8f0' }}
                      tickLine={false}
                      width={80}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                      }}
                      formatter={(value: number, name: string) => {
                        const labels: Record<string, string> = {
                          emissionPerUnit: '行业基准',
                          current: '本企业',
                        };
                        return [formatNumber(value, 3) + ' tCO₂/万元', labels[name] || name];
                      }}
                    />
                    <Legend wrapperStyle={{ paddingTop: '20px' }} />
                    <ReferenceLine
                      x={benchmarkData[0]?.current || 0}
                      stroke="#ef4444"
                      strokeDasharray="5 5"
                      label={{
                        value: '本企业',
                        fill: '#ef4444',
                        fontSize: 12,
                      }}
                    />
                    <Bar
                      dataKey="emissionPerUnit"
                      name="行业基准"
                      fill="#94a3b8"
                      radius={[0, 4, 4, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-6 space-y-3">
                {benchmarkData.map((item, index) => (
                  <div
                    key={item.industry}
                    className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                  >
                    <div>
                      <span className="font-medium text-slate-700">{item.industry}</span>
                      <span className="text-sm text-slate-500 ml-2">
                        基准: {formatNumber(item.emissionPerUnit, 3)} tCO₂/万元
                      </span>
                    </div>
                    <span
                      className={`badge ${
                        item.comparison < 0 ? 'badge-success' : 'badge-warning'
                      }`}
                    >
                      {item.comparison < 0 ? '优于' : '高于'}行业 {Math.abs(item.comparison).toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'approvals' && (
            <div className="card animate-fade-in">
              <h3 className="text-lg font-semibold text-slate-800 mb-6">审批记录</h3>
              <div className="space-y-3">
                {approvals.map((approval) => (
                  <div
                    key={approval.id}
                    className="flex items-start gap-4 p-4 bg-slate-50 rounded-lg"
                  >
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        approval.status === 'approved'
                          ? 'bg-primary-100 text-primary-600'
                          : 'bg-red-100 text-red-600'
                      }`}
                    >
                      {approval.status === 'approved' ? (
                        <Check className="w-5 h-5" />
                      ) : (
                        <X className="w-5 h-5" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-slate-700">
                            {approval.approverName}
                          </span>
                          <span className={`badge ${APPROVAL_STATUS_COLORS[approval.status]}`}>
                            {APPROVAL_STATUS_LABELS[approval.status]}
                          </span>
                          {approval.relatedName && (
                            <span className="badge badge-info">
                              {approval.relatedName}
                            </span>
                          )}
                        </div>
                        <span className="text-sm text-slate-400">
                          {formatDate(approval.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600">{approval.comment}</p>
                      <div className="text-xs text-slate-400 mt-1">
                        类型: {approval.type === 'project' ? '项目审批' : '数据审批'}
                      </div>
                    </div>
                  </div>
                ))}

                {approvals.length === 0 && (
                  <div className="text-center py-12">
                    <FileCheck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-slate-500">暂无审批记录</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="card animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-800">待办提醒</h3>
              <span className="badge badge-warning">
                <Clock className="w-3 h-3 mr-1" />
                {pendingTodos.length} 项
              </span>
            </div>
            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
              {pendingTodos.map((todo, index) => (
                <div
                  key={todo.id}
                  className="p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors animate-fade-in"
                  style={{ animationDelay: `${index * 30}ms` }}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        todo.type === 'missing_data' ? 'bg-warning-100' : 'bg-info-100'
                      }`}
                    >
                      {todo.type === 'missing_data' ? (
                        <AlertCircle className="w-4 h-4 text-warning-600" />
                      ) : (
                        <FileCheck className="w-4 h-4 text-info-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`badge ${PRIORITY_COLORS[todo.priority]}`}>
                          {PRIORITY_LABELS[todo.priority]}
                        </span>
                        <span className="badge badge-info">{TODO_TYPE_LABELS[todo.type]}</span>
                      </div>
                      <h4 className="font-medium text-slate-700 text-sm mb-1">{todo.title}</h4>
                      <p className="text-xs text-slate-500 mb-2">{todo.description}</p>
                      {todo.relatedName && (
                        <p className="text-xs text-primary-600 mb-2">
                          关联: {todo.relatedName}
                        </p>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          截止: {formatDate(todo.dueDate)}
                        </span>
                        <div className="flex items-center gap-1">
                          {todo.type === 'approval' && (
                            <button
                              onClick={() => handleApprove(todo)}
                              className="px-2.5 py-1 text-xs bg-primary-100 text-primary-700 rounded hover:bg-primary-200 transition-colors"
                            >
                              审批
                            </button>
                          )}
                          <button
                            onClick={() => handleQuickComplete(todo.id)}
                            className="px-2.5 py-1 text-xs bg-slate-200 text-slate-700 rounded hover:bg-slate-300 transition-colors"
                          >
                            完成
                          </button>
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300 flex-shrink-0 mt-1" />
                  </div>
                </div>
              ))}

              {pendingTodos.length === 0 && (
                <div className="text-center py-8">
                  <CheckCircle2 className="w-10 h-10 text-primary-300 mx-auto mb-2" />
                  <p className="text-sm text-slate-500">暂无待办事项</p>
                </div>
              )}
            </div>
          </div>

          <div className="card animate-fade-in">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">减排项目概览</h3>
            <div className="space-y-3">
              {projects.slice(0, 3).map((project) => (
                <div
                  key={project.id}
                  className="p-3 bg-slate-50 rounded-lg"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-slate-700 text-sm">
                      {project.name}
                    </span>
                    <span className="text-xs text-primary-600 font-medium">
                      {formatNumber(project.actualReduction, 0)} tCO₂
                    </span>
                  </div>
                  <div className="progress-bar">
                    <div
                      className="progress-bar-fill"
                      style={{
                        width: `${((project.actualReduction / project.expectedReduction) * 100 || 0)}%`,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between mt-1 text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <User className="w-3 h-3" />
                      {project.ownerName}
                    </span>
                    <span>
                      {formatNumber(project.actualReduction, 0)} / {formatNumber(project.expectedReduction, 0)} tCO₂
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {showApprovalModal && selectedTodo && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md animate-fade-in-up">
            <div className="p-6 border-b border-slate-200">
              <h3 className="text-xl font-semibold text-slate-800">处理审批</h3>
              <p className="text-sm text-slate-500 mt-1">{selectedTodo.title}</p>
            </div>
            <div className="p-6 space-y-4">
              <div className="p-3 bg-slate-50 rounded-lg">
                <p className="text-sm text-slate-600">{selectedTodo.description}</p>
              </div>
              <div>
                <label className="form-label">审批结果</label>
                <div className="flex gap-3">
                  <label className="flex-1">
                    <input
                      type="radio"
                      name="approval"
                      value="approved"
                      checked={approvalStatus === 'approved'}
                      onChange={() => setApprovalStatus('approved')}
                      className="sr-only peer"
                    />
                    <div className="flex items-center justify-center gap-2 p-3 border-2 border-slate-200 rounded-lg cursor-pointer peer-checked:border-primary-500 peer-checked:bg-primary-50 transition-colors">
                      <Check className="w-5 h-5 text-primary-600" />
                      <span className="font-medium text-slate-700">通过</span>
                    </div>
                  </label>
                  <label className="flex-1">
                    <input
                      type="radio"
                      name="approval"
                      value="rejected"
                      checked={approvalStatus === 'rejected'}
                      onChange={() => setApprovalStatus('rejected')}
                      className="sr-only peer"
                    />
                    <div className="flex items-center justify-center gap-2 p-3 border-2 border-slate-200 rounded-lg cursor-pointer peer-checked:border-red-500 peer-checked:bg-red-50 transition-colors">
                      <X className="w-5 h-5 text-red-600" />
                      <span className="font-medium text-slate-700">驳回</span>
                    </div>
                  </label>
                </div>
              </div>
              <div>
                <label className="form-label">审批意见</label>
                <textarea
                  value={approvalComment}
                  onChange={(e) => setApprovalComment(e.target.value)}
                  className="form-input min-h-[80px] resize-none"
                  placeholder="请输入审批意见..."
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  onClick={() => setShowApprovalModal(false)}
                  className="btn btn-outline"
                >
                  取消
                </button>
                <button onClick={handleSubmitApproval} className="btn btn-primary">
                  确认提交
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ReportPreviewModal
        isOpen={showReportPreview}
        onClose={() => setShowReportPreview(false)}
        year={selectedYear}
        monthlyData={monthlyData}
        factories={factories}
        recordsByFactory={recordsByFactory}
        approvals={approvals}
        projects={projects}
        pendingTodos={pendingTodos}
        companyEmission={benchmarkData[0]?.current || 0}
      />
    </div>
  );
}
