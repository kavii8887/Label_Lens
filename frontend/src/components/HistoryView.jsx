import React, { useState, useEffect } from 'react';
import { 
  History, RefreshCw, CheckCircle, Clock, AlertCircle, Search, 
  Eye, X, Shield, FileText, MapPin, ExternalLink, Download, 
  Camera, BadgeCheck, AlertTriangle, CheckCircle2, ShieldCheck, 
  Layers, Check, Trash2, ArrowRight, ScanLine
} from 'lucide-react';
import { fetchLocalHistory, updateComplaintStatus, downloadAuditPdf } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { cleanProductName } from '../lib/formatters';

export default function HistoryView({ onSelectAudit }) {
  const { user, isOfficer } = useAuth();
  
  // Consumer Tab: 'scans' | 'complaints'
  const [consumerTab, setConsumerTab] = useState('scans');

  // Real Scans State (from localStorage)
  const [userScans, setUserScans] = useState([]);
  
  // Real Complaints State (from SQLite)
  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedRecord, setSelectedRecord] = useState(null);

  // Inspector Action State in modal (for Officer)
  const [actionStatus, setActionStatus] = useState('Under Active Investigation');
  const [officerNotes, setOfficerNotes] = useState('');
  const [savingAction, setSavingAction] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState('');

  // Selected Image for Lightbox Zoom
  const [zoomImage, setZoomImage] = useState(null);

  useEffect(() => {
    loadAllHistory();
  }, [user]);

  const loadAllHistory = async () => {
    setLoading(true);

    // 1. Load real scans from local storage
    try {
      const storedScans = localStorage.getItem('labellens_user_scans');
      if (storedScans) {
        setUserScans(JSON.parse(storedScans));
      } else {
        setUserScans([]);
      }
    } catch (e) {
      console.warn('Error reading stored scans:', e);
      setUserScans([]);
    }

    // 2. Load real complaints from backend API
    try {
      const data = await fetchLocalHistory();
      if (data.success) {
        setComplaints(data.complaints || []);
        setStats(data.stats || {});
      }
    } catch (err) {
      console.warn('Could not fetch complaints history:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteScan = (id) => {
    const updated = userScans.filter((s) => s.id !== id);
    setUserScans(updated);
    try {
      localStorage.setItem('labellens_user_scans', JSON.stringify(updated));
    } catch (e) {}
  };

  const handleOpenScanReport = (scan) => {
    if (onSelectAudit) {
      onSelectAudit(scan.auditData || scan);
    }
  };

  const openRecordModal = (record) => {
    setSelectedRecord(record);
    setActionStatus(record.status || 'Under Active Investigation');
    setOfficerNotes(record.officer_notes || '');
    setSaveSuccess('');
  };

  const handleSaveOfficerAction = async () => {
    if (!selectedRecord) return;
    setSavingAction(true);
    setSaveSuccess('');
    try {
      const res = await updateComplaintStatus(selectedRecord.complaint_id, actionStatus, officerNotes);
      if (res.success) {
        setSaveSuccess('Regulatory action & inspector directives updated successfully!');
        selectedRecord.status = actionStatus;
        selectedRecord.officer_notes = officerNotes;
        await loadAllHistory();
      }
    } catch (err) {
      alert(`Failed to update status: ${err.message}`);
    } finally {
      setSavingAction(false);
    }
  };

  // Mark as Completed & Close Complaint (Officer)
  const handleMarkAsCompleted = async () => {
    if (!selectedRecord) return;
    setSavingAction(true);
    setSaveSuccess('');
    const newStatus = 'Completed / Closed';
    const officerName = user?.user_metadata?.full_name || 'Designated Food Safety Officer';
    const stamp = `[Completed on ${new Date().toLocaleDateString()} by ${officerName}]`;
    const finalNotes = officerNotes ? `${officerNotes}\n${stamp}` : `Inspection verified and complaint marked as Completed by ${officerName}.`;

    try {
      const res = await updateComplaintStatus(selectedRecord.complaint_id, newStatus, finalNotes);
      if (res.success) {
        setSaveSuccess('Complaint officially marked as Completed and Closed!');
        selectedRecord.status = newStatus;
        selectedRecord.officer_notes = finalNotes;
        setActionStatus(newStatus);
        setOfficerNotes(finalNotes);
        await loadAllHistory();
      }
    } catch (err) {
      alert(`Failed to close complaint: ${err.message}`);
    } finally {
      setSavingAction(false);
    }
  };

  // Download PDF Report
  const handleDownloadReport = async (record) => {
    const rec = record || selectedRecord;
    if (!rec) return;
    const payload = rec.payload || rec;
    try {
      downloadAuditPdf(null, {
        complaint_id: rec.complaint_id,
        organization_name: `${payload.product_details?.brand || rec.brand || 'Food Manufacturer'} (Store: ${payload.shop_name || 'Retail'})`,
        inspection_location: payload.location_address || 'Point of Sale',
        descriptive_summary: payload.consumer_remarks || rec.user_remarks || '',
        product_image: payload.evidence_images?.[0] || payload.evidence_image || null
      });
    } catch (e) {
      alert(`Could not download report: ${e.message}`);
    }
  };

  // Filter complaints
  const filteredComplaints = complaints.filter((c) => {
    const p = c.payload || {};
    const title = cleanProductName(c.product_name, c.brand).toLowerCase();
    const shop = (p.shop_name || '').toLowerCase();
    const loc = (p.location_address || '').toLowerCase();
    const id = (c.complaint_id || '').toLowerCase();
    const query = searchTerm.toLowerCase();

    const matchesSearch = title.includes(query) || shop.includes(query) || loc.includes(query) || id.includes(query);
    if (!matchesSearch) return false;

    if (statusFilter === 'ALL') return true;
    if (statusFilter === 'Active') {
      return !c.status?.toLowerCase().includes('completed') && !c.status?.toLowerCase().includes('closed') && !c.status?.toLowerCase().includes('resolved');
    }
    if (statusFilter === 'Completed') {
      return c.status?.toLowerCase().includes('completed') || c.status?.toLowerCase().includes('closed') || c.status?.toLowerCase().includes('resolved');
    }
    return (c.status || '').toLowerCase().includes(statusFilter.toLowerCase());
  });

  // Filter user scans
  const filteredScans = userScans.filter((s) => {
    const query = searchTerm.toLowerCase();
    const name = (s.product_name || '').toLowerCase();
    const brand = (s.brand || '').toLowerCase();
    return name.includes(query) || brand.includes(query);
  });

  return (
    <div className="w-full space-y-6">

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-white/[0.08] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className={`px-2.5 py-0.5 rounded text-xs font-bold border ${
              isOfficer 
                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
            }`}>
              {isOfficer ? 'Food Safety Officer (Admin)' : 'Consumer Verification & Records'}
            </span>
            <span className="text-slate-400">•</span>
            <span className="text-xs text-slate-500 dark:text-gray-400">
              {isOfficer ? 'Regulatory Enforcement Docket' : 'Activity History'}
            </span>
          </div>

          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {isOfficer ? 'Regulatory Action Center & Enforcement Docket' : 'My Scans & Grievance History'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">
            {isOfficer 
              ? 'Examine citizen reports, inspect store locations with Google Maps, download official PDF reports, and close verified complaints.' 
              : 'Review your previously inspected food packages and track official regulatory complaints.'}
          </p>
        </div>

        <button
          onClick={loadAllHistory}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-slate-700 dark:text-gray-200 border border-slate-200 dark:border-white/[0.08] rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* CONSUMER DUAL TABS */}
      {!isOfficer && (
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-white/[0.08] pb-1">
          <button
            onClick={() => setConsumerTab('scans')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              consumerTab === 'scans'
                ? 'bg-[#0C2340] text-white dark:bg-emerald-600 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-white/[0.05]'
            }`}
          >
            <ScanLine className="w-4 h-4" />
            <span>My Scanned Products</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[11px] bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold">
              {userScans.length}
            </span>
          </button>

          <button
            onClick={() => setConsumerTab('complaints')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              consumerTab === 'complaints'
                ? 'bg-[#0C2340] text-white dark:bg-orange-600 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-white/[0.05]'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>My Filed Complaints</span>
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[11px] bg-orange-500/20 text-orange-700 dark:text-orange-300 font-bold">
              {complaints.length}
            </span>
          </button>
        </div>
      )}

      {/* METRICS ROW FOR OFFICER */}
      {isOfficer && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div className="app-card p-4">
            <span className="text-xs uppercase font-semibold text-slate-500 dark:text-gray-400 block tracking-wider">
              Total Complaints
            </span>
            <span className="text-2xl font-bold text-slate-900 dark:text-white mt-1 block tracking-tight">
              {complaints.length}
            </span>
            <span className="text-xs text-slate-500 dark:text-gray-400 mt-0.5 block">Reported by consumers</span>
          </div>

          <div className="app-card p-4">
            <span className="text-xs uppercase font-semibold text-slate-500 dark:text-gray-400 block tracking-wider">
              Active Investigations
            </span>
            <span className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1 block tracking-tight">
              {complaints.filter(c => !c.status?.toLowerCase().includes('completed') && !c.status?.toLowerCase().includes('closed') && !c.status?.toLowerCase().includes('resolved')).length}
            </span>
            <span className="text-xs text-slate-500 dark:text-gray-400 mt-0.5 block">Pending officer review</span>
          </div>

          <div className="app-card p-4">
            <span className="text-xs uppercase font-semibold text-slate-500 dark:text-gray-400 block tracking-wider">
              Completed / Closed
            </span>
            <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 block tracking-tight">
              {complaints.filter(c => c.status?.toLowerCase().includes('completed') || c.status?.toLowerCase().includes('closed') || c.status?.toLowerCase().includes('resolved')).length}
            </span>
            <span className="text-xs text-emerald-600/80 dark:text-emerald-400/80 mt-0.5 block">Enforcement completed</span>
          </div>

          <div className="app-card p-4">
            <span className="text-xs uppercase font-semibold text-slate-500 dark:text-gray-400 block tracking-wider">
              Critical Priority
            </span>
            <span className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1 block tracking-tight">
              {complaints.filter(c => c.severity_level?.toLowerCase().includes('high')).length}
            </span>
            <span className="text-xs text-rose-600/80 dark:text-rose-400/80 mt-0.5 block">Urgent inspection required</span>
          </div>
        </div>
      )}

      {/* SEARCH BAR */}
      <div className="app-card p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400 dark:text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={(!isOfficer && consumerTab === 'scans') 
                ? "Search by scanned product name or brand..." 
                : "Search by product, retail store, location, or tracking ID..."}
              className="w-full pl-10 pr-3.5 py-2 bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          {/* Filter pills for complaints */}
          {(isOfficer || consumerTab === 'complaints') && (
            <div className="flex items-center flex-wrap gap-1.5 text-xs">
              {[
                { id: 'ALL', label: 'All Records' },
                { id: 'Active', label: 'Active Queue' },
                { id: 'Completed', label: 'Completed' }
              ].map((st) => (
                <button
                  key={st.id}
                  onClick={() => setStatusFilter(st.id)}
                  className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    statusFilter === st.id
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm font-bold'
                      : 'bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-slate-600 dark:text-gray-300'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* TAB BODY: 1. CONSUMER SCANNED PRODUCTS */}
      {!isOfficer && consumerTab === 'scans' && (
        <div className="space-y-4">
          {filteredScans.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredScans.map((scan) => {
                const score = scan.compliance_score ?? 80;
                const status = scan.compliance_status || 'Compliant';
                const isCompliant = status.toLowerCase().includes('compliant') && !status.toLowerCase().includes('non');
                const isReview = status.toLowerCase().includes('review');

                return (
                  <div
                    key={scan.id}
                    className="app-card p-5 space-y-4 border border-slate-200 dark:border-white/[0.08] hover:border-emerald-500/40 transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-xs text-slate-400 font-semibold block">
                            {scan.brand || 'Food Manufacturer'}
                          </span>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-2">
                            {scan.product_name}
                          </h3>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteScan(scan.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                          title="Remove from history"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Badges */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                          isCompliant 
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border-emerald-500/20'
                            : isReview
                            ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400 border-amber-500/20'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400 border-rose-500/20'
                        }`}>
                          {status}
                        </span>

                        <span className="text-xs font-bold text-slate-700 dark:text-gray-300 font-mono">
                          Score: {score}/100
                        </span>

                        {scan.violations_count > 0 && (
                          <span className="text-xs text-rose-600 dark:text-rose-400 font-semibold">
                            {scan.violations_count} violation(s)
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-slate-500 dark:text-gray-400 flex items-center gap-1.5 pt-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>Scanned on {new Date(scan.timestamp).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenScanReport(scan)}
                      className="w-full py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm mt-3"
                    >
                      <span>View Verified Report</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="app-card p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                <ScanLine className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {searchTerm ? 'No matching scans found' : 'No Scanned Products Yet'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-gray-400 max-w-sm mx-auto">
                {searchTerm 
                  ? 'Try searching with another product name or brand.' 
                  : 'Food label inspections you run in the Scan Food Label station will appear here.'}
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB BODY: 2. COMPLAINTS LIST (FOR CONSUMER & OFFICER) */}
      {(isOfficer || consumerTab === 'complaints') && (
        <div className="space-y-3">
          {filteredComplaints.length > 0 ? (
            filteredComplaints.map((c) => {
              const p = c.payload || {};
              const title = cleanProductName(c.product_name, c.brand);
              const isCompleted = c.status?.toLowerCase().includes('completed') || c.status?.toLowerCase().includes('closed');

              return (
                <div
                  key={c.complaint_id}
                  className="app-card p-4 sm:p-5 space-y-3 border border-slate-200 dark:border-white/[0.08] hover:border-slate-300 dark:hover:border-white/[0.15] transition-all"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-white/[0.06] pb-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-slate-600 dark:text-gray-300 bg-slate-100 dark:bg-white/[0.06] px-2 py-0.5 rounded">
                        {c.complaint_id}
                      </span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs text-slate-500 dark:text-gray-400">
                        Filing Date: {c.filing_date || c.created_at?.split('T')[0] || 'Recent'}
                      </span>
                    </div>

                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold self-start sm:self-auto border ${
                      isCompleted
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border-emerald-500/20'
                        : 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400 border-amber-500/20'
                    }`}>
                      {c.status || 'Under Active Investigation'}
                    </span>
                  </div>

                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {title}
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-gray-400 flex-wrap">
                        <span>Store: <strong className="text-slate-700 dark:text-gray-300">{p.shop_name || 'Retail Market Outlet'}</strong></span>
                        <span>•</span>
                        <span>Address: {p.location_address || 'Point of Sale'}</span>
                        {p.map_link && (
                          <a 
                            href={p.map_link} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline flex items-center gap-1"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                            <span>View Map</span>
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDownloadReport(c)}
                        className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-slate-700 dark:text-gray-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Download official PDF report"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Report</span>
                      </button>

                      {isOfficer ? (
                        <button
                          type="button"
                          onClick={() => openRecordModal(c)}
                          className="px-3.5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Take Regulatory Action</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openRecordModal(c)}
                          className="px-3.5 py-2 bg-[#0C2340] hover:bg-[#15325B] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Details</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Officer directives quote if present */}
                  {c.officer_notes && (
                    <div className="p-2.5 rounded-lg bg-amber-50/70 dark:bg-amber-500/5 border border-amber-200 dark:border-amber-500/20 text-xs text-amber-800 dark:text-amber-300">
                      <span className="font-bold block text-[11px] uppercase tracking-wider text-amber-700 dark:text-amber-400">
                        Official Officer Directive:
                      </span>
                      <p className="mt-0.5 leading-relaxed">{c.officer_notes}</p>
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="app-card p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mx-auto">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {searchTerm ? 'No matching complaints found' : 'No Complaints Filed Yet'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-gray-400 max-w-sm mx-auto">
                {searchTerm 
                  ? 'Try searching with another keyword.' 
                  : 'When consumers submit packaging violations in the File Complaint section, they will appear here.'}
              </p>
            </div>
          )}
        </div>
      )}

      {/* REGULATORY ACTION & DOSSIER MODAL */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
          <div className="app-card max-w-2xl w-full p-6 space-y-5 shadow-2xl overflow-y-auto max-h-[90vh] relative border border-slate-200 dark:border-white/[0.1]">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/[0.08]">
              <div>
                <span className="font-mono text-xs font-bold text-slate-500 dark:text-gray-400">
                  {selectedRecord.complaint_id}
                </span>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {cleanProductName(selectedRecord.product_name, selectedRecord.brand)}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:text-gray-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.08] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Notification */}
            {saveSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{saveSuccess}</span>
              </div>
            )}

            {/* Particulars Grid */}
            <div className="grid grid-cols-2 gap-3 p-4 bg-slate-50 dark:bg-[#111827] rounded-xl text-xs border border-slate-200 dark:border-white/[0.06]">
              <div>
                <span className="text-slate-400 block text-[11px] uppercase font-bold">Store / Retailer:</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {selectedRecord.payload?.shop_name || 'Retail Market Outlet'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px] uppercase font-bold">Purchase Date:</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {selectedRecord.payload?.inspection_date || selectedRecord.filing_date || 'Recent'}
                </span>
              </div>
              <div className="col-span-2">
                <span className="text-slate-400 block text-[11px] uppercase font-bold">Store Location Address:</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {selectedRecord.payload?.location_address || 'Point of Sale'}
                </span>
              </div>
              {selectedRecord.payload?.map_link && (
                <div className="col-span-2">
                  <span className="text-slate-400 block text-[11px] uppercase font-bold">Google Maps Coordinates:</span>
                  <a
                    href={selectedRecord.payload.map_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline flex items-center gap-1.5 mt-0.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Verified Location in Google Maps</span>
                  </a>
                </div>
              )}
            </div>

            {/* Consumer Remarks */}
            <div>
              <span className="text-xs uppercase font-bold text-slate-500 dark:text-gray-400 block mb-1">
                Consumer Observations:
              </span>
              <p className="p-3 bg-slate-50 dark:bg-[#111827] rounded-xl text-xs text-slate-800 dark:text-gray-200 leading-relaxed border border-slate-200 dark:border-white/[0.06]">
                {selectedRecord.payload?.consumer_remarks || selectedRecord.user_remarks || 'No detailed consumer remarks provided.'}
              </p>
            </div>

            {/* Photographic Evidence Gallery */}
            {selectedRecord.payload?.evidence_images && selectedRecord.payload.evidence_images.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs uppercase font-bold text-slate-500 dark:text-gray-400 block">
                  Attached Packaging Evidence ({selectedRecord.payload.evidence_images.length} Photos):
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {selectedRecord.payload.evidence_images.map((imgUrl, i) => (
                    <div 
                      key={i} 
                      onClick={() => setZoomImage(imgUrl)}
                      className="aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-white/[0.08] bg-black/20 cursor-pointer hover:opacity-90 transition-opacity"
                    >
                      <img src={imgUrl} alt={`Evidence ${i + 1}`} className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Regulatory Action Controls (for Officer) */}
            {isOfficer && (
              <div className="border-t border-slate-200 dark:border-white/[0.08] pt-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Officer Statutory Action & Verification</span>
                </h3>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-gray-300">
                    Update Investigation Status:
                  </label>
                  <select
                    value={actionStatus}
                    onChange={(e) => setActionStatus(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                  >
                    <option value="Under Active Investigation">Under Active Investigation</option>
                    <option value="Section 32 Improvement Notice Issued">Section 32 Improvement Notice Issued</option>
                    <option value="Section 38 Chemical Sampling Mandate">Section 38 Chemical Sampling Mandate</option>
                    <option value="Product Seized & Withdrawn">Product Seized & Withdrawn</option>
                    <option value="Completed / Closed">Completed / Closed</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-gray-300">
                    Official Directives & Inspection Notes:
                  </label>
                  <textarea
                    rows={3}
                    value={officerNotes}
                    onChange={(e) => setOfficerNotes(e.target.value)}
                    placeholder="Enter official directives, field inspection findings, or statutory orders..."
                    className="w-full bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-xl p-3 text-xs text-slate-900 dark:text-white leading-relaxed focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    disabled={savingAction}
                    onClick={handleMarkAsCompleted}
                    className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>Mark as Completed & Close</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDownloadReport(selectedRecord)}
                      className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] text-slate-700 dark:text-gray-200 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download PDF</span>
                    </button>

                    <button
                      type="button"
                      disabled={savingAction}
                      onClick={handleSaveOfficerAction}
                      className="py-2.5 px-4 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                    >
                      <span>{savingAction ? 'Saving...' : 'Save Directive'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Non-Officer Modal Actions */}
            {!isOfficer && (
              <div className="flex items-center justify-end gap-2 border-t border-slate-200 dark:border-white/[0.08] pt-3">
                <button
                  type="button"
                  onClick={() => handleDownloadReport(selectedRecord)}
                  className="py-2 px-4 bg-[#0C2340] hover:bg-[#15325B] text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Report (PDF)</span>
                </button>
              </div>
            )}

          </div>
        </div>
      )}

      {/* Lightbox Modal for Photo Evidence */}
      {zoomImage && (
        <div 
          onClick={() => setZoomImage(null)}
          className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md cursor-pointer"
        >
          <div className="relative max-w-3xl max-h-[90vh]">
            <img src={zoomImage} alt="Zoomed Evidence" className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl" />
            <button
              onClick={() => setZoomImage(null)}
              className="absolute top-3 right-3 p-2 rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
