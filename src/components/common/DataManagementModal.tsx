import { useState } from 'react';
import { X, Database, RotateCcw, Trash2, AlertTriangle } from 'lucide-react';
import { useEnergyStore } from '@/store/useEnergyStore';
import { useProjectStore } from '@/store/useProjectStore';
import { useReportStore } from '@/store/useReportStore';

interface DataManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function DataManagementModal({ isOpen, onClose }: DataManagementModalProps) {
  const [confirmAction, setConfirmAction] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const resetEnergyData = useEnergyStore((state) => state.resetToDemoData);
  const clearEnergyData = useEnergyStore((state) => state.clearAllData);
  const resetProjectData = useProjectStore((state) => state.resetToDemoData);
  const clearProjectData = useProjectStore((state) => state.clearAllData);
  const resetReportData = useReportStore((state) => state.resetToDemoData);
  const resetAllData = useReportStore((state) => state.resetAllData);

  const handleResetToDemo = async () => {
    setLoading(true);
    setTimeout(() => {
      resetEnergyData();
      resetProjectData();
      resetReportData();
      setLoading(false);
      setConfirmAction(null);
      onClose();
    }, 500);
  };

  const handleClearAll = async () => {
    setLoading(true);
    setTimeout(() => {
      clearEnergyData();
      clearProjectData();
      resetAllData();
      setLoading(false);
      setConfirmAction(null);
      onClose();
    }, 500);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fade-in-up">
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
              <Database className="w-5 h-5 text-primary-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-800">数据管理</h3>
              <p className="text-sm text-slate-500">管理本地数据重置与清理</p>
            </div>
          </div>
          <button
            onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="space-y-3">
            <h4 className="font-medium text-slate-700">数据操作</h4>

            <button
              onClick={() => setConfirmAction(confirmAction === 'reset' ? null : 'reset')}
              className="w-full p-4 rounded-xl border border-slate-200 hover:border-primary-300 transition-all text-left group"
            >
              <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center flex-shrink-0">
                <RotateCcw className="w-5 h-5 text-primary-600" />
              </div>
              <div className="flex-1">
                <div className="font-medium text-slate-800 group-hover:text-primary-700">
                  恢复演示数据
                </div>
                <div className="text-sm text-slate-500">
                  将所有数据恢复为初始演示数据，当前修改将丢失
                </div>
              </div>
              </div>
            </button>

            <button
              onClick={() => setConfirmAction(confirmAction === 'clear' ? null : 'clear')}
              className="w-full p-4 rounded-xl border border-slate-200 hover:border-warning-200 transition-all text-left group"
            >
              <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-warning-100 flex items-center justify-center flex-shrink-0">
                <Trash2 className="w-5 h-5 text-warning-600" />
              </div>
              <div className="flex-1">
                <div className="font-medium text-slate-800 group-hover:text-warning-700">
                  清空所有数据
                </div>
                <div className="text-sm text-slate-500">
                  清空能源记录、项目、待办和审批记录
                </div>
              </div>
              </div>
            </button>
          </div>

          {confirmAction && (
            <div
              className={`p-4 rounded-xl border-2 mt-4 animate-fade-in-up ${
                confirmAction === 'reset' ? 'border-primary-300 bg-primary-50' : 'border-warning-300 bg-warning-50'
              }`}
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-warning-500 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h5 className="font-medium text-slate-800 mb-2">
                    {confirmAction === 'reset' ? '确认恢复演示数据？' : '确认清空所有数据？'}
                  </h5>
                  <p className="text-sm text-slate-500 mb-4">
                    {confirmAction === 'reset'
                      ? '此操作将重置所有数据为初始演示数据，您当前的所有修改将被覆盖。'
                      : '此操作将清空所有已录入的能源记录、项目数据、待办事项和审批记录。'}
                  </p>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setConfirmAction(null)}
                      disabled={loading}
                      className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
                    >
                      取消
                    </button>
                    <button
                      onClick={confirmAction === 'reset' ? handleResetToDemo : handleClearAll}
                      disabled={loading}
                      className="flex-1 px-4 py-2 rounded-lg text-white transition-colors disabled:opacity-50"
                      style={{ backgroundColor: confirmAction === 'reset' ? '#16a34a' : '#ea580c' }}
                    >
                      {loading ? '处理中...' : `确认${confirmAction === 'reset' ? '恢复' : '清空'}`}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100">
          <p className="text-xs text-slate-500">
            💡 所有数据存储在浏览器本地存储中，刷新页面后仍会保留。如需完全重置请使用上述功能。
          </p>
        </div>
      </div>
    </div>
  );
}
