import React from 'react';
import { 
  LayoutDashboard, ScanLine, ShieldCheck, FileText, 
  History, Info, ChevronLeft, ChevronRight, ShieldAlert
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Sidebar({ activeTab, setActiveTab, collapsed, setCollapsed, currentAudit }) {
  const { isOfficer } = useAuth();

  const navItems = isOfficer ? [
    { id: 'history', label: 'Consumer Complaints', icon: ShieldAlert },
    { id: 'about', label: 'About Project', icon: Info },
  ] : [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'scanner', label: 'Scan Food Label', icon: ScanLine },
    { 
      id: 'compliance', 
      label: 'Compliance Report', 
      icon: ShieldCheck, 
      badge: currentAudit ? `${currentAudit.compliance_result?.score || 0}%` : null 
    },
    { id: 'complaints', label: 'File Complaint', icon: FileText },
    { id: 'history', label: 'History & Activity', icon: History },
    { id: 'about', label: 'About LabelLens', icon: Info },
  ];

  return (
    <aside 
      className={`fixed top-16 left-0 z-20 h-[calc(100vh-4rem)] bg-white/95 dark:bg-[#0C2340]/95 backdrop-blur-md border-r border-slate-200/80 dark:border-white/[0.1] flex flex-col justify-between transition-all duration-300 ${
        collapsed ? 'w-16' : 'w-60'
      }`}
    >
      {/* Navigation List */}
      <div className="p-3 space-y-1 overflow-y-auto">
        <div className="px-3 py-1.5 text-xs uppercase font-extrabold tracking-wider text-[#0C2340]/60 dark:text-orange-400">
          {!collapsed && (isOfficer ? 'Officer Controls' : 'FSSAI Modules')}
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id || (item.id === 'compliance' && activeTab === 'health');
          
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full group flex items-center px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer relative ${
                isActive
                  ? isOfficer 
                    ? 'bg-orange-600 text-white shadow-sm'
                    : 'bg-[#0C2340] text-white dark:bg-emerald-600 dark:text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#0C2340] hover:bg-slate-100 dark:text-gray-300 dark:hover:text-white dark:hover:bg-white/[0.08]'
              } ${collapsed ? 'justify-center' : 'justify-between'}`}
              title={collapsed ? item.label : undefined}
            >
              <div className="flex items-center space-x-3">
                <Icon className={`w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                  isActive ? 'text-white' : 'text-slate-400 group-hover:text-emerald-600 dark:text-gray-400 dark:group-hover:text-emerald-400'
                }`} />
                {!collapsed && (
                  <span className="truncate tracking-tight font-medium">
                    {item.label}
                  </span>
                )}
              </div>

              {!collapsed && item.badge && (
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                }`}>
                  {item.badge}
                </span>
              )}

              {/* Active Indicator Bar (FSSAI Orange / Green) */}
              {isActive && (
                <span className={`absolute left-0 top-2 bottom-2 w-1.5 rounded-r-full ${
                  isOfficer ? 'bg-orange-400' : 'bg-emerald-500'
                }`} />
              )}
            </button>
          );
        })}
      </div>

      {/* Footer & Collapse Toggle */}
      <div className="p-3 border-t border-slate-200/80 dark:border-white/[0.1] space-y-2">
        {!collapsed && currentAudit && (
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#15325B] border border-slate-200 dark:border-white/[0.1] space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-300 uppercase">
              <span>Active Packaging</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>
            <div className="text-xs font-bold text-[#0C2340] dark:text-white truncate">
              {currentAudit.parsed_label?.product_information?.product_name || 'Food Product'}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          className={`w-full flex items-center p-2 rounded-xl text-xs text-slate-500 dark:text-gray-400 hover:text-[#0C2340] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {!collapsed && <span className="text-xs font-medium">Collapse Menu</span>}
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>
    </aside>
  );
}
