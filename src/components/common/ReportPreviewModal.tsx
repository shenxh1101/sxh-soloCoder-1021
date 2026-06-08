import { useState, useMemo } from 'react';
import {
  X,
  FileText,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Download,
  Calendar,
  Factory as FactoryIcon,
  Zap,
  Flame,
  Cloud,
  ChevronRight,
} from 'lucide-react';
import {
  MonthlySummary,
  Factory,
  TodoItem,
  IndustryBenchmark,
  ReductionProject,
} from '@/types';
import { formatNumber, formatDate, formatMonth } from '@/utils/format';
import { calculateYearTotal } from '@/services/emissionCalc';
import { INDUSTRY_BENCHMARKS, ENERGY_UNITS } from '@/utils/constants';
import { exportAnnualExcel, exportAnnualPDF } from '@/services/exportService';

interface ReportPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  year: number;
  monthlyData: MonthlySummary[];
  factories: Factory[];
  recordsByFactory: Record<string, { electricity: number; gas: number; steam: number; emission: number }>;
  approvals: any[];
  projects: ReductionProject[];
  pendingTodos: TodoItem[];
  companyEmission: number;
}

export default function ReportPreviewModal({
  isOpen,
  onClose,
  year,
  monthlyData,
  factories,
  recordsByFactory,
  approvals,
  projects,
  pendingTodos,
  companyEmission,
}: ReportPreviewModalProps) {
  const [exporting, setExporting] = useState<'excel' | 'pdf' | null>(null);
  const [config, setConfig] = useState({
    includeApprovals: true,
    includeProjects: true,
    reportScope: 'all' as 'all' | 'factory' | 'summary',
  });

  const yearData = useMemo(() => monthlyData.filter(m => m.month.startsWith(year.toString())), [monthlyData, year]);
  const yearTotal = useMemo(() => calculateYearTotal(yearData), [yearData]);

  const highPriorityTodos = useMemo(
    () => pendingTodos.filter(t => t.priority === 'high' && !t.completed),
    [pendingTodos]
  );

  const mediumPriorityTodos = useMemo(
    () => pendingTodos.filter(t => t.priority === 'medium' && !t.completed),
    [pendingTodos]
  );

  const hasHighRisk = highPriorityTodos.length > 0;

  const handleExportExcel = async () => {
    setExporting('excel');
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      exportAnnualExcel({
        year,
        monthlyData,
        factories,
        recordsByFactory,
        approvals: config.includeApprovals ? approvals : [],
        benchmarks: INDUSTRY_BENCHMARKS,
        companyEmission,
        projects,
      });
    } finally {
      setExporting(null);
    }
  };

  const handleExportPDF = async () => {
    setExporting('pdf');
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      await exportAnnualPDF({
        year,
        monthlyData,
        factories,
        recordsByFactory,
        approvals: config.includeApprovals ? approvals : [],
        benchmarks: INDUSTRY_BENCHMARKS,
        companyEmission,
        projects,
        companyName: '园区企业',
        pendingTodos: pendingTodos.filter(t => !t.completed).map(t => ({
          title: t.title,
          priority: t.priority,
          dueDate: t.dueDate,
        })),
        includeApprovals: config.includeApprovals,
      });
    } finally {
      setExporting(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden animate-fade-in-up flex flex-col">
        <div className="flex items-center justify-between p-6 border-b border-slate-100 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
              <FileText className="w-5 h-5 text-primary-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-800">年度报告预览</h3>
              <p className="text-sm text-slate-500">{year}年度碳中和管理报告</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div className="p-6 border-b border-slate-100 bg-slate-50 flex-shrink-0">
          <h4 className="font-medium text-slate-700 mb-3">报告配置</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm text-slate-600 mb-1.5">报告年份</label>
              <div className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-700">
                <Calendar className="w-4 h-4 inline mr-2" />
                {year} 年
              </div>
            </div>
            <div>
              <label className="block text-sm text-slate-600 mb-1.5">报告范围</label>
              <select
                value={config.reportScope}
                onChange={(e) => setConfig({ ...config, reportScope: e.target.value as any })}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="all">完整报告</option>
                <option value="factory">厂区明细</option>
                <option value="summary">仅摘要</option>
              </select>
            </div>
            <div className="flex items-end gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.includeApprovals}
                  onChange={(e) => setConfig({ ...config, includeApprovals: e.target.checked })}
                  className="w-4 h-4 text-primary-600 rounded border-slate-300 focus:ring-primary-500"
                />
                <span className="text-sm text-slate-600">包含审批记录</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.includeProjects}
                  onChange={(e) => setConfig({ ...config, includeProjects: e.target.checked })}
                  className="w-4 h-4 text-primary-600 rounded border-slate-300 focus:ring-primary-500"
                />
                <span className="text-sm text-slate-600">包含项目数据</span>
              </label>
            </div>
          </div>
        </div>

        {hasHighRisk && (
          <div className="p-4 bg-warning-50 border-b border-warning-200 flex-shrink-0">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-warning-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h5 className="font-medium text-warning-800 mb-1">⚠️ 高优先级待办提醒</h5>
                <p className="text-sm text-warning-700 mb-2">
                  报告包含 {highPriorityTodos.length} 项高优先级待办事项，建议先处理后再导出正式报告：
                </p>
                <ul className="space-y-1">
                  {highPriorityTodos.map(todo => (
                    <li key={todo.id} className="flex items-center gap-2 text-sm text-warning-700">
                      <ChevronRight className="w-3 h-3" />
                      <span>{todo.title}</span>
                      <span className="text-warning-500">（截止: {formatDate(todo.dueDate)}）</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-6">
            <div className="bg-slate-50 rounded-xl p-4">
              <h4 className="font-medium text-slate-800 mb-3">一、年度关键指标</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white rounded-lg p-3">
                  <div className="flex items-center gap-2 text-slate-500 text-sm mb-1">
                    <Zap className="w-4 h-4" />
                    总用电量
                  </div>
                  <div className="text-lg font-semibold text-slate-800">
                    {formatNumber(yearTotal.totalElectricity, 0)} kWh
                  </div>
                </div>
                <div className="bg-white rounded-lg p-3">
                  <div className="flex items-center gap-2 text-slate-500 text-sm mb-1">
                    <Flame className="w-4 h-4" />
                    总用气量
                  </div>
                  <div className="text-lg font-semibold text-slate-800">
                    {formatNumber(yearTotal.totalGas, 0)} m³
                  </div>
                </div>
                <div className="bg-white rounded-lg p-3">
                  <div className="flex items-center gap-2 text-slate-500 text-sm mb-1">
                    <Cloud className="w-4 h-4" />
                    总蒸汽量
                  </div>
                  <div className="text-lg font-semibold text-slate-800">
                    {formatNumber(yearTotal.totalSteam, 1)} t
                  </div>
                </div>
                <div className="bg-white rounded-lg p-3">
                  <div className="flex items-center gap-2 text-slate-500 text-sm mb-1">
                    <FileText className="w-4 h-4" />
                    总碳排放
                  </div>
                  <div className="text-lg font-semibold text-primary-600">
                    {formatNumber(yearTotal.totalEmission, 2)} tCO₂
                  </div>
                </div>
              </div>
            </div>

            {config.reportScope !== 'summary' && (
              <div className="bg-slate-50 rounded-xl p-4">
                <h4 className="font-medium text-slate-800 mb-3">
                  <FactoryIcon className="w-4 h-4 inline mr-2" />
                  二、各厂区排放分布
                </h4>
                <div className="space-y-3">
                  {factories.map(factory => {
                    const data = recordsByFactory[factory.id] || { electricity: 0, gas: 0, steam: 0, emission: 0 };
                    const percentage = yearTotal.totalEmission > 0
                      ? (data.emission / yearTotal.totalEmission) * 100
                      : 0;
                    return (
                      <div key={factory.id} className="bg-white rounded-lg p-3">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-slate-700">{factory.name}</span>
                          <span className="text-sm text-primary-600 font-medium">
                            {percentage.toFixed(1)}%
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2 mb-2">
                          <div
                            className="bg-primary-500 h-2 rounded-full transition-all"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <div className="flex gap-4 text-xs text-slate-500">
                          <span>用电: {formatNumber(data.electricity, 0)} kWh</span>
                          <span>燃气: {formatNumber(data.gas, 0)} m³</span>
                          <span>蒸汽: {formatNumber(data.steam, 1)} t</span>
                          <span>排放: {formatNumber(data.emission, 2)} tCO₂</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {config.reportScope === 'all' && (
              <div className="bg-slate-50 rounded-xl p-4">
                <h4 className="font-medium text-slate-800 mb-3">三、行业基准对比</h4>
                <div className="space-y-2">
                  {INDUSTRY_BENCHMARKS.map(benchmark => {
                    const diff = ((companyEmission - benchmark.emissionPerUnit) / benchmark.emissionPerUnit) * 100;
                    const isBetter = diff < 0;
                    return (
                      <div key={benchmark.industry} className="bg-white rounded-lg p-3 flex items-center justify-between">
                        <div>
                          <span className="font-medium text-slate-700">{benchmark.industry}</span>
                          <span className="text-sm text-slate-500 ml-2">
                            行业均值: {benchmark.emissionPerUnit} {benchmark.unit}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {isBetter ? (
                            <CheckCircle className="w-4 h-4 text-primary-500" />
                          ) : (
                            <XCircle className="w-4 h-4 text-warning-500" />
                          )}
                          <span className={`text-sm font-medium ${isBetter ? 'text-primary-600' : 'text-warning-600'}`}>
                            {isBetter ? '优于' : '高于'}行业 {Math.abs(diff).toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="bg-slate-50 rounded-xl p-4">
              <h4 className="font-medium text-slate-800 mb-3">四、待补数据清单</h4>
              {pendingTodos.filter(t => !t.completed).length === 0 ? (
                <div className="text-center py-6 text-slate-500">
                  <CheckCircle className="w-12 h-12 mx-auto mb-2 text-primary-400" />
                  <p>所有数据完整，无需补充</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {pendingTodos.filter(t => !t.completed).map(todo => (
                    <div
                      key={todo.id}
                      className={`bg-white rounded-lg p-3 border-l-4 ${
                        todo.priority === 'high'
                          ? 'border-red-500 bg-red-50'
                          : todo.priority === 'medium'
                          ? 'border-warning-500 bg-warning-50'
                          : 'border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-slate-700">{todo.title}</span>
                        <span className={`text-xs px-2 py-0.5 rounded ${
                          todo.priority === 'high'
                            ? 'bg-red-100 text-red-700'
                            : todo.priority === 'medium'
                            ? 'bg-warning-100 text-warning-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}>
                          {todo.priority === 'high' ? '高优先级' : todo.priority === 'medium' ? '中优先级' : '低优先级'}
                        </span>
                      </div>
                      <p className="text-sm text-slate-500 mt-1">{todo.description}</p>
                      <p className="text-xs text-slate-400 mt-1">
                        截止日期: {formatDate(todo.dueDate)}
                        {todo.relatedName && ` · 关联: ${todo.relatedName}`}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-slate-100 bg-slate-50 flex items-center justify-between flex-shrink-0">
          <div className="text-sm text-slate-500">
            报告生成时间: {formatDate(new Date().toISOString())} {new Date().toLocaleTimeString('zh-CN')}
          </div>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleExportExcel}
              disabled={exporting !== null}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              {exporting === 'excel' ? '导出中...' : '导出 Excel'}
            </button>
            <button
              onClick={handleExportPDF}
              disabled={exporting !== null}
              className="px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-900 transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              {exporting === 'pdf' ? '导出中...' : '导出 PDF'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
