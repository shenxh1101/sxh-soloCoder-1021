import { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Filter,
  Sun,
  Lightbulb,
  Zap,
  MoreHorizontal,
  Edit,
  Trash2,
  Calendar,
  User,
  DollarSign,
  Target,
  CheckCircle2,
  Clock,
  FileText,
} from 'lucide-react';
import { useProjectStore } from '@/store/useProjectStore';
import { ReductionProject, ProjectType, ProjectStatus } from '@/types';
import {
  PROJECT_TYPE_LABELS,
  PROJECT_TYPE_COLORS,
  PROJECT_STATUS_LABELS,
  PROJECT_STATUS_COLORS,
} from '@/utils/constants';
import {
  formatNumber,
  formatDate,
  generateId,
} from '@/utils/format';
import { calculateProgress } from '@/services/emissionCalc';
import ReductionComparisonChart from '@/components/charts/ReductionComparisonChart';

const projectTypeIcons: Record<ProjectType, React.ReactNode> = {
  solar: <Sun className="w-5 h-5" />,
  energy_saving: <Lightbulb className="w-5 h-5" />,
  green_power: <Zap className="w-5 h-5" />,
  other: <FileText className="w-5 h-5" />,
};

export default function Projects() {
  const {
    initData,
    projects,
    addProject,
    updateProject,
    deleteProject,
    getTotalExpectedReduction,
    getTotalActualReduction,
  } = useProjectStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<ProjectType | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'all'>('all');
  const [showForm, setShowForm] = useState(false);
  const [editingProject, setEditingProject] = useState<ReductionProject | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    type: 'solar' as ProjectType,
    status: 'planning' as ProjectStatus,
    budget: '',
    actualCost: '',
    ownerName: '',
    expectedReduction: '',
    actualReduction: '',
    startDate: '',
    endDate: '',
    description: '',
  });

  useEffect(() => {
    initData();
  }, [initData]);

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const matchType = typeFilter === 'all' || project.type === typeFilter;
      const matchStatus = statusFilter === 'all' || project.status === statusFilter;
      const matchSearch =
        !searchQuery ||
        project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        project.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchType && matchStatus && matchSearch;
    });
  }, [projects, typeFilter, statusFilter, searchQuery]);

  const totalExpected = getTotalExpectedReduction();
  const totalActual = getTotalActualReduction();
  const overallProgress = calculateProgress(totalActual, totalExpected);

  const statusCounts = useMemo(() => ({
    planning: projects.filter((p) => p.status === 'planning').length,
    in_progress: projects.filter((p) => p.status === 'in_progress').length,
    completed: projects.filter((p) => p.status === 'completed').length,
  }), [projects]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const projectData = {
      name: formData.name,
      type: formData.type,
      status: formData.status,
      budget: Number(formData.budget) || 0,
      actualCost: Number(formData.actualCost) || 0,
      ownerId: generateId(),
      ownerName: formData.ownerName,
      expectedReduction: Number(formData.expectedReduction) || 0,
      actualReduction: Number(formData.actualReduction) || 0,
      startDate: formData.startDate,
      endDate: formData.endDate,
      description: formData.description,
    };

    if (editingProject) {
      updateProject(editingProject.id, projectData);
    } else {
      addProject(projectData);
    }

    resetForm();
  };

  const resetForm = () => {
    setFormData({
      name: '',
      type: 'solar',
      status: 'planning',
      budget: '',
      actualCost: '',
      ownerName: '',
      expectedReduction: '',
      actualReduction: '',
      startDate: '',
      endDate: '',
      description: '',
    });
    setShowForm(false);
    setEditingProject(null);
  };

  const handleEdit = (project: ReductionProject) => {
    setEditingProject(project);
    setFormData({
      name: project.name,
      type: project.type,
      status: project.status,
      budget: project.budget.toString(),
      actualCost: project.actualCost.toString(),
      ownerName: project.ownerName,
      expectedReduction: project.expectedReduction.toString(),
      actualReduction: project.actualReduction.toString(),
      startDate: project.startDate,
      endDate: project.endDate,
      description: project.description,
    });
    setShowForm(true);
  };

  const getProjectIcon = (type: ProjectType) => projectTypeIcons[type];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">减排项目</h2>
          <p className="text-slate-500 mt-1">管理和追踪所有减排项目进度</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="btn btn-primary"
        >
          <Plus className="w-4 h-4 mr-2" />
          新增项目
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <div className="card animate-fade-in-up animate-stagger-1">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-slate-500">项目总数</span>
            <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
              <FileText className="w-5 h-5 text-primary-600" />
            </div>
          </div>
          <div className="text-3xl font-bold text-slate-800 font-mono-nums">
            {projects.length}
          </div>
          <div className="mt-3 flex items-center gap-4 text-sm">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3 text-amber-500" />
              {statusCounts.planning} 规划中
            </span>
            <span className="flex items-center gap-1">
              <Target className="w-3 h-3 text-info-500" />
              {statusCounts.in_progress} 进行中
            </span>
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-primary-500" />
              {statusCounts.completed} 已完成
            </span>
          </div>
        </div>

        <div className="card animate-fade-in-up animate-stagger-2">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-slate-500">预期总减排</span>
            <div className="w-10 h-10 rounded-xl bg-info-100 flex items-center justify-center">
              <Target className="w-5 h-5 text-info-600" />
            </div>
          </div>
          <div className="text-3xl font-bold text-slate-800 font-mono-nums">
            {formatNumber(totalExpected, 0)}
          </div>
          <div className="text-sm text-slate-500 mt-1">tCO₂</div>
        </div>

        <div className="card animate-fade-in-up animate-stagger-3">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-slate-500">实际已减排</span>
            <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-primary-600" />
            </div>
          </div>
          <div className="text-3xl font-bold text-primary-600 font-mono-nums">
            {formatNumber(totalActual, 0)}
          </div>
          <div className="text-sm text-slate-500 mt-1">tCO₂</div>
        </div>

        <div className="card animate-fade-in-up animate-stagger-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-slate-500">总体进度</span>
            <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
              <Clock className="w-5 h-5 text-amber-600" />
            </div>
          </div>
          <div className="text-3xl font-bold text-slate-800 font-mono-nums">
            {overallProgress.toFixed(1)}%
          </div>
          <div className="progress-bar mt-3">
            <div
              className="progress-bar-fill"
              style={{ width: `${overallProgress}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="card">
            <div className="flex flex-wrap items-center gap-4 mb-6">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-slate-400" />
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as ProjectType | 'all')}
                  className="form-select w-36"
                >
                  <option value="all">全部类型</option>
                  <option value="solar">光伏发电</option>
                  <option value="energy_saving">节能改造</option>
                  <option value="green_power">绿电采购</option>
                  <option value="other">其他措施</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-slate-400" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as ProjectStatus | 'all')}
                  className="form-select w-32"
                >
                  <option value="all">全部状态</option>
                  <option value="planning">规划中</option>
                  <option value="in_progress">进行中</option>
                  <option value="completed">已完成</option>
                </select>
              </div>

              <div className="flex-1 max-w-xs ml-auto">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="搜索项目..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="form-input pl-9"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
              {filteredProjects.map((project, index) => {
                const reductionProgress = calculateProgress(
                  project.actualReduction,
                  project.expectedReduction
                );
                const budgetProgress = calculateProgress(project.actualCost, project.budget);

                return (
                  <div
                    key={project.id}
                    className="p-4 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors group animate-fade-in-up"
                    style={{ animationDelay: `${index * 30}ms` }}
                  >
                    <div className="flex items-start gap-4">
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                          PROJECT_TYPE_COLORS[project.type].replace(
                            'text-',
                            'bg-').replace('-800', '-100 text-').replace('-100', '-100')
                        }`}
                        style={{
                          backgroundColor: project.type === 'solar' ? '#fef3c7' :
                                          project.type === 'energy_saving' ? '#dcfce7' :
                                          project.type === 'green_power' ? '#dbeafe' : '#f1f5f9',
                          color: project.type === 'solar' ? '#92400e' :
                                 project.type === 'energy_saving' ? '#166534' :
                                 project.type === 'green_power' ? '#1e40af' : '#334155',
                        }}
                      >
                        {getProjectIcon(project.type)}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-semibold text-slate-800">{project.name}</h4>
                              <span className={`badge ${PROJECT_TYPE_COLORS[project.type]}`}>
                                {PROJECT_TYPE_LABELS[project.type]}
                              </span>
                              <span className={`badge ${PROJECT_STATUS_COLORS[project.status]}`}>
                                {PROJECT_STATUS_LABELS[project.status]}
                              </span>
                            </div>
                            <p className="text-sm text-slate-500 line-clamp-2">
                              {project.description}
                            </p>
                          </div>
                          <div className="relative">
                            <button className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">
                              <MoreHorizontal className="w-5 h-5" />
                            </button>
                            <div className="absolute right-0 top-full mt-1 bg-white rounded-lg shadow-lg border border-slate-200 py-1 z-10 hidden group-hover:block min-w-[120px]">
                              <button
                                onClick={() => handleEdit(project)}
                                className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                              >
                                <Edit className="w-4 h-4" />
                                编辑
                              </button>
                              <button
                                onClick={() => deleteProject(project.id)}
                                className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                              >
                                <Trash2 className="w-4 h-4" />
                                删除
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-6 mt-3 text-sm">
                          <div className="flex items-center gap-1.5 text-slate-500">
                            <User className="w-4 h-4" />
                            <span>{project.ownerName}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-slate-500">
                            <Calendar className="w-4 h-4" />
                            <span>
                              {formatDate(project.startDate)} - {formatDate(project.endDate)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-slate-500">
                            <DollarSign className="w-4 h-4" />
                            <span>
                              {formatNumber(project.actualCost, 0)} / {formatNumber(project.budget, 0)} 万元
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 mt-4">
                          <div>
                            <div className="flex items-center justify-between text-sm mb-1">
                              <span className="text-slate-500">减排进度</span>
                              <span className="font-medium text-primary-600">
                                {reductionProgress.toFixed(1)}%
                              </span>
                            </div>
                            <div className="progress-bar">
                              <div
                                className="progress-bar-fill"
                                style={{ width: `${reductionProgress}%` }}
                              />
                            </div>
                            <div className="text-xs text-slate-400 mt-1">
                              {formatNumber(project.actualReduction, 1)} / {formatNumber(project.expectedReduction, 1)} tCO₂
                            </div>
                          </div>
                          <div>
                            <div className="flex items-center justify-between text-sm mb-1">
                              <span className="text-slate-500">预算执行</span>
                              <span className="font-medium text-info-600">
                                {budgetProgress.toFixed(1)}%
                              </span>
                            </div>
                            <div className="progress-bar">
                              <div
                                className="h-full bg-gradient-to-r from-info-500 to-info-400 rounded-full transition-all duration-500 ease-out"
                                style={{ width: `${budgetProgress}%` }}
                              />
                            </div>
                            <div className="text-xs text-slate-400 mt-1">
                              已支出 {formatNumber(project.actualCost, 0)} / 预算 {formatNumber(project.budget, 0)} 万元
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredProjects.length === 0 && (
              <div className="text-center py-12">
                <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500">暂无符合条件的项目</p>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="card animate-fade-in-up">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">减排效果对比</h3>
            <ReductionComparisonChart projects={projects} height={280} />
          </div>

          <div className="card animate-fade-in-up">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">项目类型分布</h3>
            <div className="space-y-4">
              {(['solar', 'energy_saving', 'green_power', 'other'] as ProjectType[]).map((type) => {
                const typeProjects = projects.filter((p) => p.type === type);
                const count = typeProjects.length;
                const percentage = projects.length > 0 ? (count / projects.length) * 100 : 0;
                const totalReduction = typeProjects.reduce((sum, p) => sum + p.actualReduction, 0);

                return (
                  <div key={type}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-6 h-6 rounded-lg flex items-center justify-center"
                          style={{
                            backgroundColor: type === 'solar' ? '#fef3c7' :
                                            type === 'energy_saving' ? '#dcfce7' :
                                            type === 'green_power' ? '#dbeafe' : '#f1f5f9',
                            color: type === 'solar' ? '#92400e' :
                                   type === 'energy_saving' ? '#166534' :
                                   type === 'green_power' ? '#1e40af' : '#334155',
                          }}
                        >
                          {getProjectIcon(type)}
                        </div>
                        <span className="text-slate-700">{PROJECT_TYPE_LABELS[type]}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-medium text-slate-800">{count}</span>
                        <span className="text-slate-400 text-xs ml-1">个</span>
                        <span className="text-slate-400 text-xs ml-2">
                          {formatNumber(totalReduction, 0)} tCO₂
                        </span>
                      </div>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${percentage}%`,
                          backgroundColor: type === 'solar' ? '#f59e0b' :
                                          type === 'energy_saving' ? '#22c55e' :
                                          type === 'green_power' ? '#3b82f6' : '#64748b',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-fade-in-up">
            <div className="p-6 border-b border-slate-200 sticky top-0 bg-white z-10">
              <h3 className="text-xl font-semibold text-slate-800">
                {editingProject ? '编辑项目' : '新增项目'}
              </h3>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="form-label">项目名称</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="form-input"
                  placeholder="请输入项目名称"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">项目类型</label>
                  <select
                    value={formData.type}
                    onChange={(e) =>
                      setFormData({ ...formData, type: e.target.value as ProjectType })
                    }
                    className="form-select"
                    required
                  >
                    <option value="solar">光伏发电</option>
                    <option value="energy_saving">节能改造</option>
                    <option value="green_power">绿电采购</option>
                    <option value="other">其他措施</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">项目状态</label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({ ...formData, status: e.target.value as ProjectStatus })
                    }
                    className="form-select"
                    required
                  >
                    <option value="planning">规划中</option>
                    <option value="in_progress">进行中</option>
                    <option value="completed">已完成</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">预算 (万元)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.budget}
                    onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                    className="form-input"
                    placeholder="0.00"
                    required
                  />
                </div>
                <div>
                  <label className="form-label">实际支出 (万元)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.actualCost}
                    onChange={(e) => setFormData({ ...formData, actualCost: e.target.value })}
                    className="form-input"
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">预期减排 (tCO₂)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.expectedReduction}
                    onChange={(e) =>
                      setFormData({ ...formData, expectedReduction: e.target.value })
                    }
                    className="form-input"
                    placeholder="0.00"
                    required
                  />
                </div>
                <div>
                  <label className="form-label">实际减排 (tCO₂)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.actualReduction}
                    onChange={(e) =>
                      setFormData({ ...formData, actualReduction: e.target.value })
                    }
                    className="form-input"
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">负责人</label>
                  <input
                    type="text"
                    value={formData.ownerName}
                    onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
                    className="form-input"
                    placeholder="请输入负责人姓名"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">开始日期</label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="form-input"
                    required
                  />
                </div>
                <div>
                  <label className="form-label">结束日期</label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    className="form-input"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="form-label">项目描述</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="form-input min-h-[100px] resize-none"
                  placeholder="请输入项目详细描述..."
                  rows={3}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={resetForm}
                  className="btn btn-outline"
                >
                  取消
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingProject ? '保存修改' : '创建项目'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
