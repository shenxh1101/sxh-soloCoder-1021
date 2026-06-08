import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Leaf,
  BarChart3,
} from 'lucide-react';
import { useReportStore } from '@/store/useReportStore';
import { useEffect } from 'react';

const navItems = [
  { path: '/', label: '总览', icon: LayoutDashboard },
  { path: '/emission', label: '排放录入', icon: FileText },
  { path: '/projects', label: '减排项目', icon: Leaf },
  { path: '/reports', label: '报表中心', icon: BarChart3 },
];

export default function Sidebar() {
  const location = useLocation();
  const { initData, getPendingTodosCount } = useReportStore();
  const pendingCount = getPendingTodosCount();

  useEffect(() => {
    initData();
  }, [initData]);

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col h-screen sticky top-0">
      <div className="p-6 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-lg shadow-primary-200">
            <Leaf className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-800">碳中和管理</h1>
            <p className="text-xs text-slate-500">Carbon Management</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`sidebar-link group relative ${
                isActive ? 'sidebar-link-active' : 'sidebar-link-inactive'
              }`}
            >
              <Icon className={`w-5 h-5 transition-colors ${
                isActive ? 'text-primary-600' : 'text-slate-400 group-hover:text-slate-600'
              }`} />
              <span className="flex-1">{item.label}</span>
              {item.path === '/reports' && pendingCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-semibold text-white bg-warning-500 rounded-full">
                  {pendingCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200">
        <div className="bg-gradient-to-r from-primary-50 to-primary-100 rounded-xl p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center">
              <Leaf className="w-5 h-5 text-primary-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-primary-800">年度减排目标</p>
              <p className="text-xs text-primary-600">完成度 37.6%</p>
            </div>
          </div>
          <div className="progress-bar">
            <div className="progress-bar-fill" style={{ width: '37.6%' }} />
          </div>
        </div>
      </div>
    </aside>
  );
}
