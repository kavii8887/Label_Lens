import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import AuthModal from './components/AuthModal';
import LoginGate from './components/LoginGate';
import DashboardView from './components/DashboardView';
import ScannerStation from './components/ScannerStation';
import ComplianceView from './components/ComplianceView';
import ComplaintView from './components/ComplaintView';
import HistoryView from './components/HistoryView';
import AboutView from './components/AboutView';
import { useAuth } from './context/AuthContext';
import { useLanguage } from './context/LanguageContext';
import { syncAuditToSupabase } from './lib/supabase';
import { cleanProductName } from './lib/formatters';
import { ArrowRight } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [currentAudit, setCurrentAudit] = useState(null);
  const { user, isOfficer, loading } = useAuth();
  const { t } = useLanguage();

  // If officer is logged in, ensure they stay on complaints queue or about dossier
  React.useEffect(() => {
    if (isOfficer && activeTab !== 'about') {
      setActiveTab('history');
    }
  }, [isOfficer]);

  // Mandatory Authentication Gate: if not logged in, require sign in / register first
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0C2340] flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <LoginGate />;
  }

  const handleAuditComplete = async (auditPayload) => {
    setCurrentAudit(auditPayload);

    // Save actual scan into real local storage history
    try {
      const rawStored = localStorage.getItem('labellens_user_scans');
      const existingScans = rawStored ? JSON.parse(rawStored) : [];
      
      const pInfo = auditPayload.parsed_label?.product_information || auditPayload.structured_inspection?.product_information || {};
      const prodName = cleanProductName(pInfo.product_name, pInfo.brand_name) || 'Packaged Product';
      const brand = pInfo.brand_name || pInfo.manufacturer_name || 'Food Manufacturer';
      const score = auditPayload.compliance_result?.score ?? 80;
      const status = auditPayload.compliance_result?.status || 'Compliant';
      const violations = auditPayload.compliance_result?.violations?.length || 0;

      const scanEntry = {
        id: auditPayload.audit_id || `scan_${Date.now()}`,
        product_name: prodName,
        brand: brand,
        compliance_score: score,
        compliance_status: status,
        health_score: auditPayload.health_report?.health_score ?? 85,
        violations_count: violations,
        timestamp: new Date().toISOString(),
        auditData: auditPayload
      };

      const updated = [scanEntry, ...existingScans.filter(s => s.product_name !== prodName)];
      localStorage.setItem('labellens_user_scans', JSON.stringify(updated.slice(0, 50)));
    } catch (e) {
      console.warn('Failed to cache scan history:', e);
    }

    // Cloud sync to Supabase if session active
    if (user && user.id) {
      try {
        await syncAuditToSupabase(auditPayload, user.id);
      } catch (err) {
        console.warn('Supabase cloud audit sync notice:', err);
      }
    }

    setActiveTab('compliance');
  };

  const handleSelectAudit = (auditOrTab) => {
    if (typeof auditOrTab === 'object' && auditOrTab !== null) {
      setCurrentAudit(auditOrTab);
      setActiveTab('compliance');
    } else if (typeof auditOrTab === 'string') {
      setActiveTab(auditOrTab);
    }
  };

  const pName = currentAudit?.parsed_label?.product_information?.product_name;
  const brand = currentAudit?.parsed_label?.product_information?.brand_name;
  const cleanTitle = cleanProductName(pName, brand);
  const score = currentAudit?.compliance_result?.score;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#08172B] text-slate-900 dark:text-gray-100 flex font-sans antialiased transition-colors">
      {/* 1. Left Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        currentAudit={currentAudit}
      />

      {/* 2. Main Content Wrapper */}
      <div 
        className={`flex-1 flex flex-col transition-all duration-300 min-h-screen ${
          sidebarCollapsed ? 'ml-16' : 'ml-60'
        }`}
      >
        {/* Top Navbar (Search, Notifications, Settings REMOVED) */}
        <Navbar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          collapsed={sidebarCollapsed}
        />

        {/* Authentication Modal */}
        <AuthModal />

        {/* Active Audit Context Ribbon (Visible only for consumers when an audit is active) */}
        {!isOfficer && currentAudit && (
          <div className="bg-white dark:bg-[#0C2340] border-b border-slate-200 dark:border-white/[0.08] px-6 py-2.5 transition-colors">
            <div className="w-full flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="text-slate-500 dark:text-gray-400 font-medium">Inspecting:</span>
                <span className="font-bold text-[#0C2340] dark:text-white">
                  {cleanTitle}
                </span>
                {score !== undefined && (
                  <span className="font-bold px-2.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                    FSSAI Score: {score}/100
                  </span>
                )}
              </div>

              {/* Quick Tab Workflow Shortcuts (FSSAI Green / Orange / Navy Theme) */}
              <div className="flex items-center space-x-2 font-medium">
                <button
                  onClick={() => setActiveTab('scanner')}
                  className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                    activeTab === 'scanner' 
                      ? 'bg-emerald-600 text-white font-bold shadow-xs' 
                      : 'text-slate-600 dark:text-gray-300 hover:text-emerald-600 dark:hover:text-white'
                  }`}
                >
                  Scanner
                </button>
                <span className="text-slate-400 dark:text-gray-600">→</span>
                <button
                  onClick={() => setActiveTab('compliance')}
                  className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                    activeTab === 'compliance' 
                      ? 'bg-emerald-600 text-white font-bold shadow-xs' 
                      : 'text-slate-600 dark:text-gray-300 hover:text-emerald-600 dark:hover:text-white'
                  }`}
                >
                  Compliance Report
                </button>
                <span className="text-slate-400 dark:text-gray-600">→</span>
                <button
                  onClick={() => setActiveTab('complaints')}
                  className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                    activeTab === 'complaints' 
                      ? 'bg-orange-600 text-white font-bold shadow-xs' 
                      : 'text-slate-600 dark:text-gray-300 hover:text-orange-600 dark:hover:text-white'
                  }`}
                >
                  File Complaint
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Body - Full Width Minimalist Layout */}
        <main className="flex-1 w-full px-4 sm:px-6 md:px-8 py-5 space-y-6">
          {isOfficer ? (
            <>
              {activeTab === 'about' ? (
                <AboutView onNavigateToScanner={() => setActiveTab('history')} />
              ) : (
                <HistoryView onSelectAudit={handleSelectAudit} />
              )}
            </>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  onNavigateToScanner={() => setActiveTab('scanner')}
                  onSelectAudit={handleSelectAudit}
                  currentAudit={currentAudit}
                />
              )}

              {activeTab === 'scanner' && (
                <ScannerStation
                  onAuditComplete={handleAuditComplete}
                  currentAudit={currentAudit}
                  onNavigateToCompliance={() => setActiveTab('compliance')}
                />
              )}

              {activeTab === 'compliance' && (
                <ComplianceView
                  auditData={currentAudit}
                  onNavigateToComplaints={() => setActiveTab('complaints')}
                />
              )}

              {activeTab === 'complaints' && (
                <ComplaintView auditData={currentAudit} />
              )}

              {activeTab === 'history' && (
                <HistoryView onSelectAudit={handleSelectAudit} />
              )}

              {activeTab === 'about' && (
                <AboutView onNavigateToScanner={() => setActiveTab('scanner')} />
              )}
            </>
          )}
        </main>

        {/* Minimal FSSAI Authority Footer */}
        <footer className="h-14 bg-white dark:bg-[#0C2340] border-t border-slate-200 dark:border-white/[0.08] px-6 flex items-center justify-between text-xs text-slate-500 dark:text-gray-400 transition-colors">
          <div className="flex items-center space-x-2">
            <span className="font-extrabold text-[#0C2340] dark:text-white">LabelLens</span>
            <span>•</span>
            <span>Food Packaging Safety & Statutory Compliance</span>
          </div>

          <div className="flex items-center space-x-3">
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">Official FSSAI Standards</span>
            <span>•</span>
            <span>Version 1.0</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
