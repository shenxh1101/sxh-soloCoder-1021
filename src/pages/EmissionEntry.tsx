import { useEffect, useMemo, useState, useRef } from 'react';
import {
  Plus,
  Upload,
  Download,
  AlertTriangle,
  Check,
  X,
  Edit,
  Trash2,
  Search,
  Filter,
  FileSpreadsheet,
  Factory,
  Calendar,
} from 'lucide-react';
import { useEnergyStore } from '@/store/useEnergyStore';
import { EnergyRecord, RecordStatus } from '@/types';
import {
  RECORD_STATUS_LABELS,
  RECORD_STATUS_COLORS,
} from '@/utils/constants';
import {
  getCurrentMonth,
  generateMonthRange,
  formatMonth,
  formatNumber,
  formatFileSize,
  generateId,
} from '@/utils/format';
import {
  parseExcelFile,
  generateExcelTemplate,
  validateParsedRecords,
} from '@/utils/excelParser';
import { validateEnergyData } from '@/services/emissionCalc';
import { UploadedFile } from '@/types';

export default function EmissionEntry() {
  const {
    initData,
    records,
    factories,
    equipments,
    addRecord,
    updateRecord,
    deleteRecord,
    markException,
    getEquipmentsByFactory,
  } = useEnergyStore();

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
  const [selectedFactory, setSelectedFactory] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<RecordStatus | 'all'>('all');
  const [showForm, setShowForm] = useState(false);
  const [editingRecord, setEditingRecord] = useState<EnergyRecord | null>(null);
  const [showExceptionModal, setShowExceptionModal] = useState(false);
  const [exceptionRecordId, setExceptionRecordId] = useState('');
  const [exceptionReason, setExceptionReason] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [parseWarnings, setParseWarnings] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    factoryId: '',
    equipmentId: '',
    month: getCurrentMonth(),
    electricity: '',
    gas: '',
    steam: '',
  });

  useEffect(() => {
    initData();
  }, [initData]);

  const months = useMemo(() => {
    return generateMonthRange(getCurrentMonth(), 12);
  }, []);

  const filteredEquipments = useMemo(() => {
    if (!formData.factoryId) return [];
    return getEquipmentsByFactory(formData.factoryId);
  }, [formData.factoryId, getEquipmentsByFactory]);

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const matchMonth = record.month === selectedMonth;
      const matchFactory = !selectedFactory || record.factoryId === selectedFactory;
      const matchStatus = statusFilter === 'all' || record.status === statusFilter;
      const equipment = equipments.find((e) => e.id === record.equipmentId);
      const factory = factories.find((f) => f.id === record.factoryId);
      const matchSearch =
        !searchQuery ||
        (equipment?.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (factory?.name.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchMonth && matchFactory && matchStatus && matchSearch;
    });
  }, [records, selectedMonth, selectedFactory, statusFilter, searchQuery, equipments, factories]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const electricity = Number(formData.electricity) || 0;
    const gas = Number(formData.gas) || 0;
    const steam = Number(formData.steam) || 0;

    const historicalData = records
      .filter((r) => r.factoryId === formData.factoryId && r.equipmentId === formData.equipmentId)
      .slice(0, 6)
      .map((r) => ({
        month: r.month,
        electricity: r.electricity,
        gas: r.gas,
        steam: r.steam,
        totalEmission: 0,
      }));

    const validation = validateEnergyData(electricity, gas, steam, historicalData);

    const recordData = {
      factoryId: formData.factoryId,
      equipmentId: formData.equipmentId,
      month: formData.month,
      electricity,
      gas,
      steam,
      status: validation.valid ? ('normal' as const) : ('pending' as const),
      exceptionReason: validation.valid ? undefined : validation.warnings.join('; '),
    };

    if (editingRecord) {
      updateRecord(editingRecord.id, recordData);
    } else {
      addRecord(recordData);
    }

    resetForm();
  };

  const resetForm = () => {
    setFormData({
      factoryId: '',
      equipmentId: '',
      month: getCurrentMonth(),
      electricity: '',
      gas: '',
      steam: '',
    });
    setShowForm(false);
    setEditingRecord(null);
  };

  const handleEdit = (record: EnergyRecord) => {
    setEditingRecord(record);
    setFormData({
      factoryId: record.factoryId,
      equipmentId: record.equipmentId,
      month: record.month,
      electricity: record.electricity.toString(),
      gas: record.gas.toString(),
      steam: record.steam.toString(),
    });
    setShowForm(true);
  };

  const handleExceptionClick = (recordId: string) => {
    setExceptionRecordId(recordId);
    setExceptionReason('');
    setShowExceptionModal(true);
  };

  const handleMarkException = () => {
    if (exceptionReason.trim()) {
      markException(exceptionRecordId, exceptionReason);
      setShowExceptionModal(false);
      setExceptionReason('');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newFiles: UploadedFile[] = Array.from(files).map((file) => ({
      id: generateId(),
      name: file.name,
      size: file.size,
      status: 'uploading',
      progress: 0,
    }));

    setUploadedFiles((prev) => [...prev, ...newFiles]);

    for (const file of Array.from(files)) {
      const fileId = newFiles.find((f) => f.name === file.name)?.id;
      if (!fileId) continue;

      try {
        setUploadedFiles((prev) =>
          prev.map((f) => (f.id === fileId ? { ...f, progress: 50 } : f))
        );

        const parsedRecords = await parseExcelFile(file);
        const validation = validateParsedRecords(parsedRecords);

        setParseErrors(validation.errors);
        setParseWarnings(validation.warnings);

        if (validation.valid) {
          parsedRecords.forEach((record) => {
            const factory = factories.find((f) => f.name === record.factoryId);
            const equipment = equipments.find((e) => e.name === record.equipmentId);

            if (factory && equipment) {
              addRecord({
                ...record,
                factoryId: factory.id,
                equipmentId: equipment.id,
              });
            }
          });

          setUploadedFiles((prev) =>
            prev.map((f) => (f.id === fileId ? { ...f, status: 'success', progress: 100 } : f))
          );
        } else {
          setUploadedFiles((prev) =>
            prev.map((f) =>
              f.id === fileId
                ? { ...f, status: 'error', progress: 100, error: '数据验证失败' }
                : f
            )
          );
        }
      } catch (error) {
        setUploadedFiles((prev) =>
          prev.map((f) =>
            f.id === fileId
              ? { ...f, status: 'error', progress: 100, error: (error as Error).message }
              : f
          )
        );
      }
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const getFactoryName = (factoryId: string) => {
    return factories.find((f) => f.id === factoryId)?.name || '-';
  };

  const getEquipmentName = (equipmentId: string) => {
    return equipments.find((e) => e.id === equipmentId)?.name || '-';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">排放录入</h2>
          <p className="text-slate-500 mt-1">录入和管理各厂区能源消耗数据</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => generateExcelTemplate()}
            className="btn btn-secondary"
          >
            <Download className="w-4 h-4 mr-2" />
            下载模板
          </button>
          <label className="btn btn-secondary cursor-pointer">
            <Upload className="w-4 h-4 mr-2" />
            导入账单
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              multiple
              className="hidden"
              onChange={handleFileUpload}
            />
          </label>
          <button
            onClick={() => setShowForm(true)}
            className="btn btn-primary"
          >
            <Plus className="w-4 h-4 mr-2" />
            新增记录
          </button>
        </div>
      </div>

      {uploadedFiles.length > 0 && (
        <div className="card animate-fade-in">
          <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-primary-600" />
            导入文件
          </h3>
          <div className="space-y-3">
            {uploadedFiles.map((file) => (
              <div
                key={file.id}
                className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <FileSpreadsheet className="w-5 h-5 text-slate-400" />
                  <div>
                    <p className="text-sm font-medium text-slate-700">{file.name}</p>
                    <p className="text-xs text-slate-500">{formatFileSize(file.size)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {file.status === 'uploading' && (
                    <div className="w-32 h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary-500 transition-all duration-300"
                        style={{ width: `${file.progress}%` }}
                      />
                    </div>
                  )}
                  {file.status === 'success' && (
                    <span className="badge badge-success">
                      <Check className="w-3 h-3 mr-1" />
                      导入成功
                    </span>
                  )}
                  {file.status === 'error' && (
                    <span className="badge badge-danger">
                      <X className="w-3 h-3 mr-1" />
                      {file.error || '导入失败'}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {(parseErrors.length > 0 || parseWarnings.length > 0) && (
            <div className="mt-4 space-y-2">
              {parseErrors.length > 0 && (
                <div className="p-3 bg-red-50 rounded-lg">
                  <p className="text-sm font-medium text-red-800 mb-2">错误：</p>
                  <ul className="text-sm text-red-600 space-y-1">
                    {parseErrors.map((error, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <X className="w-4 h-4 mt-0.5 flex-shrink-0" />
                        {error}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {parseWarnings.length > 0 && (
                <div className="p-3 bg-warning-50 rounded-lg">
                  <p className="text-sm font-medium text-warning-800 mb-2">警告：</p>
                  <ul className="text-sm text-warning-600 space-y-1">
                    {parseWarnings.map((warning, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                        {warning}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="card animate-fade-in">
        <div className="flex flex-wrap items-center gap-4 mb-6">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="form-select w-36"
            >
              {months.map((month) => (
                <option key={month} value={month}>
                  {formatMonth(month)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Factory className="w-4 h-4 text-slate-400" />
            <select
              value={selectedFactory}
              onChange={(e) => setSelectedFactory(e.target.value)}
              className="form-select w-36"
            >
              <option value="">全部厂区</option>
              {factories.map((factory) => (
                <option key={factory.id} value={factory.id}>
                  {factory.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as RecordStatus | 'all')}
              className="form-select w-32"
            >
              <option value="all">全部状态</option>
              <option value="normal">正常</option>
              <option value="pending">待审核</option>
              <option value="exception">异常</option>
            </select>
          </div>

          <div className="flex-1 max-w-xs ml-auto">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="搜索设备或厂区..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="form-input pl-9"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="table-header">厂区</th>
                <th className="table-header">设备</th>
                <th className="table-header text-right">用电量 (kWh)</th>
                <th className="table-header text-right">用气量 (m³)</th>
                <th className="table-header text-right">蒸汽量 (t)</th>
                <th className="table-header text-right">碳排放 (tCO₂)</th>
                <th className="table-header">状态</th>
                <th className="table-header">操作</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map((record) => {
                const emission =
                  record.electricity * 0.000581 +
                  record.gas * 0.0021622 +
                  record.steam * 0.11;

                return (
                  <tr
                    key={record.id}
                    className={`hover:bg-slate-50 transition-colors ${
                      record.status === 'exception' ? 'bg-warning-50' : ''
                    }`}
                  >
                    <td className="table-cell">{getFactoryName(record.factoryId)}</td>
                    <td className="table-cell">{getEquipmentName(record.equipmentId)}</td>
                    <td className="table-cell text-right font-mono-nums">
                      {formatNumber(record.electricity, 0)}
                    </td>
                    <td className="table-cell text-right font-mono-nums">
                      {formatNumber(record.gas, 0)}
                    </td>
                    <td className="table-cell text-right font-mono-nums">
                      {formatNumber(record.steam, 1)}
                    </td>
                    <td className="table-cell text-right font-mono-nums text-primary-600 font-medium">
                      {formatNumber(emission, 2)}
                    </td>
                    <td className="table-cell">
                      <span className={`badge ${RECORD_STATUS_COLORS[record.status]}`}>
                        {RECORD_STATUS_LABELS[record.status]}
                      </span>
                      {record.exceptionReason && (
                        <p className="text-xs text-warning-600 mt-1">
                          {record.exceptionReason}
                        </p>
                      )}
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEdit(record)}
                          className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                          title="编辑"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        {record.status !== 'exception' && (
                          <button
                            onClick={() => handleExceptionClick(record.id)}
                            className="p-1.5 text-slate-400 hover:text-warning-600 hover:bg-warning-50 rounded-lg transition-colors"
                            title="标记异常"
                          >
                            <AlertTriangle className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => deleteRecord(record.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="删除"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filteredRecords.length === 0 && (
            <div className="text-center py-12">
              <FileSpreadsheet className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500">暂无符合条件的记录</p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100">
          <p className="text-sm text-slate-500">
            共 {filteredRecords.length} 条记录
          </p>
          <div className="flex items-center gap-4 text-sm">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-primary-500" />
              正常
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              待审核
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-warning-500" />
              异常
            </span>
          </div>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg animate-fade-in-up">
            <div className="p-6 border-b border-slate-200">
              <h3 className="text-xl font-semibold text-slate-800">
                {editingRecord ? '编辑记录' : '新增记录'}
              </h3>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">厂区</label>
                  <select
                    value={formData.factoryId}
                    onChange={(e) =>
                      setFormData({ ...formData, factoryId: e.target.value, equipmentId: '' })
                    }
                    className="form-select"
                    required
                  >
                    <option value="">请选择厂区</option>
                    {factories.map((factory) => (
                      <option key={factory.id} value={factory.id}>
                        {factory.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">设备</label>
                  <select
                    value={formData.equipmentId}
                    onChange={(e) =>
                      setFormData({ ...formData, equipmentId: e.target.value })
                    }
                    className="form-select"
                    required
                    disabled={!formData.factoryId}
                  >
                    <option value="">请选择设备</option>
                    {filteredEquipments.map((equipment) => (
                      <option key={equipment.id} value={equipment.id}>
                        {equipment.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="form-label">月份</label>
                <select
                  value={formData.month}
                  onChange={(e) => setFormData({ ...formData, month: e.target.value })}
                  className="form-select"
                  required
                >
                  {months.map((month) => (
                    <option key={month} value={month}>
                      {formatMonth(month)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="form-label">用电量 (kWh)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.electricity}
                    onChange={(e) =>
                      setFormData({ ...formData, electricity: e.target.value })
                    }
                    className="form-input"
                    placeholder="0.00"
                    required
                  />
                </div>
                <div>
                  <label className="form-label">用气量 (m³)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.gas}
                    onChange={(e) => setFormData({ ...formData, gas: e.target.value })}
                    className="form-input"
                    placeholder="0.00"
                    required
                  />
                </div>
                <div>
                  <label className="form-label">蒸汽量 (t)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.steam}
                    onChange={(e) => setFormData({ ...formData, steam: e.target.value })}
                    className="form-input"
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={resetForm}
                  className="btn btn-outline"
                >
                  取消
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingRecord ? '保存修改' : '新增记录'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showExceptionModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md animate-fade-in-up">
            <div className="p-6 border-b border-slate-200">
              <h3 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-warning-500" />
                标记异常
              </h3>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="form-label">异常原因</label>
                <textarea
                  value={exceptionReason}
                  onChange={(e) => setExceptionReason(e.target.value)}
                  className="form-input min-h-[100px] resize-none"
                  placeholder="请输入异常原因..."
                  required
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  onClick={() => setShowExceptionModal(false)}
                  className="btn btn-outline"
                >
                  取消
                </button>
                <button onClick={handleMarkException} className="btn btn-warning">
                  确认标记
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
