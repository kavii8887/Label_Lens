import React, { useState, useEffect, useRef } from 'react';
import { 
  Store, Building, Calendar, MapPin, Camera, User, FileText, 
  MessageSquare, Send, Download, CheckCircle, CheckCircle2,
  AlertTriangle, Upload, X, ShieldAlert, Sparkles, Navigation, Globe,
  ShieldCheck, AlertCircle, Plus, Trash2, Copy, ExternalLink, Layers,
  SwitchCamera, ChevronRight, ChevronLeft, ArrowRight, Check, Eye
} from 'lucide-react';
import { 
  generateComplaint, exportComplaintDossier, 
  uploadEvidenceImage, downloadAuditPdf 
} from '../lib/api';
import { syncComplaintToSupabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { cleanProductName } from '../lib/formatters';

const STEPS = [
  { id: 1, label: 'Store', title: 'Retail Store', icon: Store },
  { id: 2, label: 'Product', title: 'Product Info', icon: Building },
  { id: 3, label: 'Location', title: 'Location & Map', icon: MapPin },
  { id: 4, label: 'Evidence', title: 'Photos & Proof', icon: Camera },
  { id: 5, label: 'Violation', title: 'Grievance & Remarks', icon: ShieldAlert },
  { id: 6, label: 'Submit', title: 'Review & Send', icon: Send },
];

export default function ComplaintView({ auditData }) {
  const { user } = useAuth();
  const { t } = useLanguage();

  // Active step in stepped workflow (1 to 6)
  const [currentStep, setCurrentStep] = useState(1);

  // Form Fields
  const [shopName, setShopName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [productName, setProductName] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [locationAddress, setLocationAddress] = useState('');
  const [mapLink, setMapLink] = useState('');
  const [locatingGps, setLocatingGps] = useState(false);
  
  const [violationCategory, setViolationCategory] = useState('Misleading Claim / Statutory Labelling Defect');
  const [fssaiLicense, setFssaiLicense] = useState('');
  const [batchNumber, setBatchNumber] = useState('');
  const [targetAuthority, setTargetAuthority] = useState('FSSAI National Consumer Helpline (NCH)');
  const [actionRequested, setActionRequested] = useState('Formal Inspection & Laboratory Chemical Testing (Sec 38)');
  
  // Consumer remarks must remain strictly empty by default
  const [consumerRemarks, setConsumerRemarks] = useState('');
  
  // Multiple Evidence Photos State: Array of { id, file, previewUrl, name, size }
  const [evidenceItems, setEvidenceItems] = useState([]);
  const fileInputRef = useRef(null);

  // Live Camera State for Evidence Snapping
  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState('environment');
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // Auto-save draft status
  const [lastSaved, setLastSaved] = useState(null);

  // Submission & Dispatch State
  const [complaintDossier, setComplaintDossier] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState(false);
  const [copiedNotification, setCopiedNotification] = useState(false);
  const [whatsappPhone, setWhatsappPhone] = useState('');

  // Auto-fill form fields from auditData if available
  useEffect(() => {
    if (auditData) {
      const pInfo = auditData.parsed_label?.product_information || auditData.structured_inspection?.product_information || {};
      const reg = auditData.parsed_label?.regulatory_details || auditData.structured_inspection?.regulatory_details || {};
      const dates = auditData.parsed_label?.manufacturing_and_expiry || auditData.structured_inspection?.dates_and_batch || {};
      const comp = auditData.compliance_result || {};

      const rawProdName = pInfo.product_name || 'Packaged Food Product';
      const brand = pInfo.brand_name || pInfo.manufacturer_name || '';
      const prodName = cleanProductName(rawProdName, brand);

      setProductName(prodName);
      setCompanyName(brand);
      setFssaiLicense(reg.fssai_license_number || '');
      setBatchNumber(dates.batch_number || reg.batch_number || '');

      const vCount = comp.violations?.length || 0;
      if (vCount > 0 && comp.violations[0]?.issue) {
        setViolationCategory(comp.violations[0].issue);
      }
    }
  }, [auditData]);

  // Auto-save draft in localStorage
  useEffect(() => {
    const draftData = {
      shopName, companyName, productName, purchaseDate,
      locationAddress, mapLink, violationCategory, fssaiLicense,
      batchNumber, targetAuthority, actionRequested, consumerRemarks,
      step: currentStep
    };
    try {
      localStorage.setItem('labellens_complaint_draft', JSON.stringify(draftData));
      setLastSaved(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    } catch (e) {}
  }, [shopName, companyName, productName, purchaseDate, locationAddress, mapLink, violationCategory, fssaiLicense, batchNumber, targetAuthority, actionRequested, consumerRemarks, currentStep]);

  // Clean up camera on unmount
  useEffect(() => {
    return () => {
      stopCameraStream();
      evidenceItems.forEach((it) => {
        if (it.previewUrl && it.previewUrl.startsWith('blob:')) {
          try { URL.revokeObjectURL(it.previewUrl); } catch (e) {}
        }
      });
    };
  }, []);

  // Multi-File Evidence Selection Handler
  const addEvidenceFiles = (fileList) => {
    if (!fileList || fileList.length === 0) return;
    const newItems = Array.from(fileList).map((file, idx) => ({
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 7)}-${idx}`,
      file,
      previewUrl: URL.createObjectURL(file),
      name: file.name || `Evidence_Photo_${evidenceItems.length + idx + 1}.jpg`,
      size: file.size || 0
    }));
    setEvidenceItems((prev) => [...prev, ...newItems]);
  };

  const removeEvidenceItem = (idToRemove) => {
    setEvidenceItems((prev) => {
      const target = prev.find((it) => it.id === idToRemove);
      if (target?.previewUrl && target.previewUrl.startsWith('blob:')) {
        try { URL.revokeObjectURL(target.previewUrl); } catch (e) {}
      }
      return prev.filter((it) => it.id !== idToRemove);
    });
  };

  const clearAllEvidence = () => {
    evidenceItems.forEach((it) => {
      if (it.previewUrl && it.previewUrl.startsWith('blob:')) {
        try { URL.revokeObjectURL(it.previewUrl); } catch (e) {}
      }
    });
    setEvidenceItems([]);
  };

  // Camera Management
  const startCamera = async (mode = facingMode) => {
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setCameraActive(true);
    } catch (err) {
      console.warn('Camera error:', err);
      fileInputRef.current?.click();
    }
  };

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const switchCameraFacing = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    startCamera(next);
  };

  const captureEvidenceFrame = (keepOpen = false) => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File(
          [blob], 
          `evidence_snap_${evidenceItems.length + 1}_${Date.now()}.jpg`, 
          { type: 'image/jpeg' }
        );
        addEvidenceFiles([file]);
        if (!keepOpen) {
          stopCameraStream();
        }
      }
    }, 'image/jpeg', 0.95);
  };

  // GPS Location & Map Link Detection
  const handleDetectGps = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        const generatedMap = `https://www.google.com/maps?q=${lat},${lng}`;
        setMapLink(generatedMap);
        if (!locationAddress) {
          setLocationAddress(`GPS Coordinates: ${lat}, ${lng}`);
        }
        setLocatingGps(false);
      },
      (err) => {
        console.warn('GPS detection failed:', err);
        setLocationAddress('Main Market / Retail Store');
        setMapLink('https://maps.google.com');
        setLocatingGps(false);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  // WhatsApp Deep Link Generator
  const getWhatsAppLink = (dossier = complaintDossier) => {
    const cId = dossier?.complaint_id || 'COMP-FSSAI-NEW';
    const text = `*🚨 OFFICIAL FSSAI FOOD SAFETY COMPLAINT 🚨*\n` +
      `*Complaint ID:* \`${cId}\`\n\n` +
      `*🏪 Shop / Store Name:* ${shopName || 'Retail Store'}\n` +
      `*🏭 Company / Brand:* ${companyName || 'Not Specified'}\n` +
      `*📦 Food Product Name:* ${productName || 'Packaged Food'}\n` +
      `*🛡️ FSSAI License No.:* ${fssaiLicense || 'Not Declared / Missing'}\n` +
      `*🔢 Batch / Lot No.:* ${batchNumber || 'N/A'}\n` +
      `*📅 Date of Purchase:* ${purchaseDate}\n` +
      `*📍 Store Location:* ${locationAddress || 'Point of Sale'}\n` +
      (mapLink ? `*🗺️ Google Maps:* ${mapLink}\n` : '') +
      `*⚠️ Grievance Type:* ${violationCategory}\n` +
      `*🏛️ Target Authority:* ${targetAuthority}\n` +
      `*⚖️ Action Requested:* ${actionRequested}\n` +
      (evidenceItems.length > 0 ? `*📸 Attached Evidence:* ${evidenceItems.length} photograph(s)\n` : '') +
      `\n*Consumer Observations:*\n${consumerRemarks}\n\n` +
      `_Filed via LabelLens AI Food Safety Platform_`;

    const encoded = encodeURIComponent(text);
    const num = whatsappPhone.replace(/[^0-9]/g, '');
    return num ? `https://api.whatsapp.com/send?phone=${num}&text=${encoded}` : `https://api.whatsapp.com/send?text=${encoded}`;
  };

  // Unified Complaint Submission Handler (Supports: 'whatsapp' or 'direct')
  const handleSubmitComplaint = async (dispatchChannel = 'direct') => {
    if (!productName.trim()) {
      alert('Please provide the food product name in Step 2.');
      setCurrentStep(2);
      return;
    }
    if (!consumerRemarks.trim()) {
      alert('Please enter your observations in Step 5 before submitting.');
      setCurrentStep(5);
      return;
    }

    setLoading(true);

    try {
      // 1. Upload evidence images
      let uploadedPaths = [];
      const filesToUpload = evidenceItems.map((it) => it.file).filter(Boolean);
      
      if (filesToUpload.length > 0) {
        try {
          const upRes = await uploadEvidenceImage(filesToUpload);
          if (upRes.file_paths && upRes.file_paths.length > 0) {
            uploadedPaths = upRes.file_paths;
          } else if (upRes.file_path) {
            uploadedPaths = [upRes.file_path];
          }
        } catch (upErr) {
          console.warn('Evidence upload warning, using local preview:', upErr);
        }
      }

      const combinedLocation = mapLink ? `${locationAddress} (Map: ${mapLink})` : locationAddress;

      // 2. Prepare complaint options
      const options = {
        productName: productName.trim(),
        companyName: companyName.trim(),
        shopName: shopName.trim(),
        fssaiLicense: fssaiLicense.trim(),
        mapLink: mapLink.trim(),
        organizationName: targetAuthority,
        inspectionDate: purchaseDate,
        inspectionLocation: combinedLocation || 'Point of Sale',
        inspectorName: user?.user_metadata?.full_name || 'Consumer Complainant',
        actionRecommended: actionRequested,
        descriptiveSummary: `[Shop: ${shopName || 'Retail Store'}] ${consumerRemarks}`,
        userRemarks: consumerRemarks,
        productImage: uploadedPaths[0] || (evidenceItems[0]?.previewUrl || ''),
        productImages: uploadedPaths.length > 0 ? uploadedPaths : evidenceItems.map(it => it.previewUrl),
        batchNumber: batchNumber.trim()
      };

      // 3. Generate complaint dossier
      const comp = await generateComplaint(auditData, options);
      setComplaintDossier(comp);

      // 4. Sync to Supabase
      if (user) {
        try {
          await syncComplaintToSupabase(comp, null, user.id);
        } catch (sbErr) {
          console.warn('Supabase sync notice:', sbErr);
        }
      }

      setSubmissionSuccess(true);

      // 5. WhatsApp dispatch if selected
      if (dispatchChannel === 'whatsapp') {
        const waUrl = getWhatsAppLink(comp);
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      }

    } catch (err) {
      alert(`Submission notice: ${err.message || 'Could not compile complaint'}`);
    } finally {
      setLoading(false);
    }
  };

  const copyComplaintText = () => {
    const text = complaintDossier?.communication_drafts?.formal_complaint_text || consumerRemarks;
    navigator.clipboard.writeText(text);
    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 2500);
  };

  // Step validation check
  const isStep1Valid = shopName.trim().length > 0;
  const isStep2Valid = productName.trim().length > 0;
  const isStep3Valid = locationAddress.trim().length > 0;
  const isStep5Valid = consumerRemarks.trim().length > 0;

  return (
    <div className="w-full space-y-6">

      {/* Hidden Multi-File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            addEvidenceFiles(e.target.files);
            e.target.value = '';
          }
        }}
      />

      {/* Camera Modal for Quick Evidence Snapping */}
      {cameraActive && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="app-card max-w-lg w-full p-4 space-y-4 shadow-2xl overflow-hidden relative">
            
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/[0.08]">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-emerald-500" />
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  Evidence Photo Capture
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  {evidenceItems.length} Attached
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={switchCameraFacing}
                  className="p-1.5 rounded-lg text-slate-600 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-white/[0.08]"
                  title="Switch Camera"
                >
                  <SwitchCamera className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={stopCameraStream}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
                  title="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative rounded-xl overflow-hidden bg-black aspect-[4/3] flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-6 border-2 border-dashed border-emerald-400/70 rounded-lg pointer-events-none flex items-center justify-center">
                <span className="text-[11px] text-emerald-300 font-medium bg-black/60 px-2.5 py-1 rounded backdrop-blur-sm">
                  Snap Packaging Defect / Date Stamp / Store Bill
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1 px-2">
              <span className="text-xs text-slate-500 dark:text-gray-400">
                {evidenceItems.length} photo(s) in evidence
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => captureEvidenceFrame(true)}
                  className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Snap Photo</span>
                </button>
                <button
                  type="button"
                  onClick={stopCameraStream}
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Header Banner with Title & Auto-Save Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-white/[0.08] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
              Citizen Grievance Action
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs text-slate-500 dark:text-gray-400">
              FSSAI Section 38 & Consumer Protection Act 2019
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">
            Official Consumer & Regulatory Complaint Form
          </h2>
          <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">
            File structured statutory complaints for defective food packaging, unpermitted additives, or store non-compliance.
          </p>
        </div>

        {/* Auto-Save Draft Pill */}
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-gray-400 self-start sm:self-auto bg-slate-100 dark:bg-white/[0.04] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/[0.06]">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>Draft auto-saved {lastSaved ? `at ${lastSaved}` : 'locally'}</span>
        </div>
      </div>

      {/* Top Stepped Progress Navigation Bar */}
      <div className="app-card p-3 sm:p-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const isCurrent = currentStep === s.id;
            const isCompleted = currentStep > s.id;
            
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setCurrentStep(s.id)}
                className={`flex items-center gap-2.5 p-2 rounded-xl text-left transition-all cursor-pointer border ${
                  isCurrent
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400 shadow-sm'
                    : isCompleted
                    ? 'bg-slate-50 dark:bg-white/[0.02] border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-gray-300'
                    : 'bg-transparent border-transparent text-slate-400 dark:text-gray-500 hover:bg-slate-50 dark:hover:bg-white/[0.02]'
                }`}
              >
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 font-bold text-xs ${
                  isCurrent
                    ? 'bg-emerald-600 text-white'
                    : isCompleted
                    ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                    : 'bg-slate-200 dark:bg-white/[0.08] text-slate-600 dark:text-gray-400'
                }`}>
                  {isCompleted ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : s.id}
                </div>
                <div className="truncate">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider opacity-70">
                    Step {s.id}
                  </span>
                  <span className="block text-xs font-bold truncate">
                    {s.title}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Submission Success Confirmation Banner */}
      {submissionSuccess && complaintDossier && (
        <div className="p-5 bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-500/30 rounded-2xl space-y-3 animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                  Official Grievance Registered Successfully!
                </h3>
                <span className="text-xs font-mono text-emerald-700 dark:text-emerald-400 font-bold">
                  Tracking ID: {complaintDossier.complaint_id}
                </span>
                <p className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80 mt-0.5">
                  Logged into Food Safety Regulatory Enforcement Docket for official statutory investigation.
                </p>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2 pt-1 sm:pt-0">
              <a
                href={getWhatsAppLink()}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Open in WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => downloadAuditPdf(auditData, {
                  organization_name: `${companyName} (Store: ${shopName || 'Retail'})`,
                  inspection_location: mapLink ? `${locationAddress} (${mapLink})` : locationAddress,
                  descriptive_summary: consumerRemarks,
                  product_image: evidenceItems[0]?.previewUrl
                })}
                className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-rose-500" />
                <span>Download PDF Report</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2-Column Responsive Layout: Left Form Steps | Right Sticky Live Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left Column: Active Step Form (Spans 2 Columns on Desktop) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="app-card p-6 md:p-8 space-y-6">

            {/* STEP 1: RETAIL STORE DETAILS */}
            {currentStep === 1 && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <div className="border-b border-slate-100 dark:border-white/[0.08] pb-3">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Store className="w-5 h-5 text-emerald-500" />
                    <span>Step 1: Retail Point of Sale Details</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">
                    Enter the name of the store or retail establishment where the product was purchased or inspected.
                  </p>
                </div>

                <div className="space-y-4 text-xs">
                  <div>
                    <label className="block text-slate-700 dark:text-gray-300 font-semibold mb-1.5 flex items-center gap-1">
                      <Store className="w-3.5 h-3.5 text-slate-400" />
                      <span>Shop / Store Name *</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={shopName}
                      onChange={(e) => setShopName(e.target.value)}
                      placeholder="e.g. More Supermarket, Nilgiris, or Local Kirana Store"
                      className="w-full bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 dark:text-gray-300 font-semibold mb-1.5 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>Date of Purchase / Incident *</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={purchaseDate}
                      onChange={(e) => setPurchaseDate(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: PRODUCT PARTICULARS */}
            {currentStep === 2 && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <div className="border-b border-slate-100 dark:border-white/[0.08] pb-3">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Building className="w-5 h-5 text-emerald-500" />
                    <span>Step 2: Product & Packaging Particulars</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">
                    Specify the brand, product name, and mandatory regulatory identifiers found on the package.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="sm:col-span-2">
                    <label className="block text-slate-700 dark:text-gray-300 font-semibold mb-1.5">
                      Food Product Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={productName}
                      onChange={(e) => setProductName(e.target.value)}
                      placeholder="e.g. Britannia Good Day Butter Cookies"
                      className="w-full bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 dark:text-gray-300 font-semibold mb-1.5 flex items-center gap-1">
                      <Building className="w-3.5 h-3.5 text-slate-400" />
                      <span>Company / Manufacturer Name *</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. Britannia Industries Ltd."
                      className="w-full bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 dark:text-gray-300 font-semibold mb-1.5">
                      FSSAI 14-Digit License Number
                    </label>
                    <input
                      type="text"
                      value={fssaiLicense}
                      onChange={(e) => setFssaiLicense(e.target.value)}
                      placeholder="e.g. 10014047000031"
                      className="w-full bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3.5 py-2.5 font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-slate-700 dark:text-gray-300 font-semibold mb-1.5">
                      Batch / Lot Number
                    </label>
                    <input
                      type="text"
                      value={batchNumber}
                      onChange={(e) => setBatchNumber(e.target.value)}
                      placeholder="e.g. BATCH-2026-X89"
                      className="w-full bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3.5 py-2.5 font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: STORE LOCATION & MAP */}
            {currentStep === 3 && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <div className="border-b border-slate-100 dark:border-white/[0.08] pb-3">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-emerald-500" />
                    <span>Step 3: Store Location & Map Link</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">
                    Pinpoint physical location so Food Safety Officers can dispatch field inspection teams.
                  </p>
                </div>

                <div className="space-y-4 text-xs">
                  <div>
                    <label className="block text-slate-700 dark:text-gray-300 font-semibold mb-1.5">
                      Store Location / Physical Address *
                    </label>
                    <input
                      type="text"
                      required
                      value={locationAddress}
                      onChange={(e) => setLocationAddress(e.target.value)}
                      placeholder="e.g. 14 Main Road, Anna Nagar, Chennai"
                      className="w-full bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-slate-700 dark:text-gray-300 font-semibold">
                        Google Maps Link
                      </label>
                      <button
                        type="button"
                        onClick={handleDetectGps}
                        disabled={locatingGps}
                        className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                      >
                        <Navigation className="w-3 h-3" />
                        <span>{locatingGps ? 'Detecting GPS...' : 'Detect GPS & Map Link'}</span>
                      </button>
                    </div>
                    <input
                      type="url"
                      value={mapLink}
                      onChange={(e) => setMapLink(e.target.value)}
                      placeholder="https://www.google.com/maps?q=..."
                      className="w-full bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3.5 py-2.5 font-mono text-[11px] text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 4: PACKAGING EVIDENCE & PHOTOS */}
            {currentStep === 4 && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/[0.08] pb-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Camera className="w-5 h-5 text-emerald-500" />
                      <span>Step 4: Packaging Evidence & Photos ({evidenceItems.length})</span>
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">
                      Attach clear photos of the defective food package, date markings, ingredients, or store receipt.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 border border-emerald-500/20 flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Photos</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => startCamera('environment')}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg text-slate-700 dark:text-gray-200 bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 border border-slate-200 dark:border-white/[0.08] flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Snap Photo</span>
                    </button>

                    {evidenceItems.length > 0 && (
                      <button
                        type="button"
                        onClick={clearAllEvidence}
                        className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                        title="Remove All"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {evidenceItems.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {evidenceItems.map((item, idx) => (
                      <div 
                        key={item.id} 
                        className="relative group rounded-xl overflow-hidden border border-slate-200 dark:border-white/[0.1] bg-slate-900 shadow-sm flex flex-col justify-between"
                      >
                        <div className="aspect-[4/3] w-full bg-black/40 flex items-center justify-center overflow-hidden">
                          <img
                            src={item.previewUrl}
                            alt={`Evidence ${idx + 1}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          />
                        </div>
                        <div className="p-2 bg-white dark:bg-[#1E293B] border-t border-slate-100 dark:border-white/[0.08] flex items-center justify-between text-[11px]">
                          <span className="truncate text-slate-700 dark:text-gray-300 font-medium">
                            Photo {idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeEvidenceItem(item.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                            title="Remove"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-300 dark:border-white/[0.1] rounded-2xl p-8 bg-slate-50/50 dark:bg-white/[0.02] text-center hover:bg-slate-100 dark:hover:bg-white/[0.04] transition-colors cursor-pointer space-y-2"
                  >
                    <Layers className="w-8 h-8 text-emerald-500 mx-auto" />
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-gray-200">
                        Upload or Drag & Drop Multiple Evidence Photos
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-gray-400 mt-0.5">
                        Supports packaging panels, date stamps, expiry details, and store purchase receipts
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STEP 5: VIOLATION SPECIFICS & CONSUMER REMARKS */}
            {currentStep === 5 && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <div className="border-b border-slate-100 dark:border-white/[0.08] pb-3">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <ShieldAlert className="w-5 h-5 text-emerald-500" />
                    <span>Step 5: Grievance Specifics & Consumer Remarks</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">
                    Categorize the statutory breach and enter your specific observations in your own words.
                  </p>
                </div>

                <div className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-700 dark:text-gray-300 font-semibold mb-1.5">
                        Violation / Grievance Category
                      </label>
                      <select
                        value={violationCategory}
                        onChange={(e) => setViolationCategory(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      >
                        <option value="Misleading Claim / Statutory Labelling Defect">Misleading Claim / Labelling Defect</option>
                        <option value="Unpermitted Chemical / Food Additive (INS)">Unpermitted Chemical / Additive</option>
                        <option value="Missing Mandatory Allergen Declaration">Missing Allergen Declaration</option>
                        <option value="Non-Veg Item Marked as Vegetarian">Non-Veg Marked as Veg</option>
                        <option value="Expired / Relabelled Stock Sold">Expired / Relabelled Packaging</option>
                        <option value="Missing FSSAI License or Batch No.">Missing FSSAI License / Batch</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 dark:text-gray-300 font-semibold mb-1.5">
                        Target Regulatory Authority
                      </label>
                      <select
                        value={targetAuthority}
                        onChange={(e) => setTargetAuthority(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      >
                        <option value="FSSAI National Consumer Helpline (NCH)">FSSAI National Consumer Helpline (1915)</option>
                        <option value="State Commissioner of Food Safety">State Commissioner of Food Safety</option>
                        <option value="District Designated Officer (Food Safety)">District Designated Food Safety Officer</option>
                        <option value="National Consumer Disputes Redressal Commission">National Consumer Disputes Commission</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 dark:text-gray-300 font-semibold mb-1.5">
                      Action Requested from Authority
                    </label>
                    <select
                      value={actionRequested}
                      onChange={(e) => setActionRequested(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    >
                      <option value="Formal Inspection & Laboratory Chemical Testing (Sec 38)">Product Seizure & Lab Testing (Sec 38)</option>
                      <option value="Issue Improvement Notice under Section 32">Issue Improvement Notice (Sec 32)</option>
                      <option value="Immediate Recall & Market Prohibition Directive">Immediate Product Recall Directive</option>
                      <option value="Consumer Compensation & Fine">Consumer Compensation & Statutory Penalty</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 dark:text-gray-300 font-semibold mb-1.5 flex items-center justify-between">
                      <span>Consumer Remarks & Detailed Observations *</span>
                      <span className="text-[11px] text-slate-400 font-normal">
                        Empty by default — type your direct notes
                      </span>
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={consumerRemarks}
                      onChange={(e) => setConsumerRemarks(e.target.value)}
                      placeholder="State your observations regarding defective labels, unpermitted ingredients, absence of veg/non-veg symbols, false nutritional claims, or store conditions..."
                      className="w-full bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-xl p-3 text-xs text-slate-900 dark:text-white leading-relaxed focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 6: REVIEW & SUBMIT */}
            {currentStep === 6 && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div className="border-b border-slate-100 dark:border-white/[0.08] pb-3">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Send className="w-5 h-5 text-emerald-500" />
                    <span>Step 6: Review Dossier & Select Sending Channel</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">
                    Review your filed complaint particulars before official transmission.
                  </p>
                </div>

                {/* Review Summary Grid */}
                <div className="bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-xl p-4 space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Store Name:</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{shopName || 'Not specified'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Purchase Date:</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{purchaseDate}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Product Name:</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{productName || 'Not specified'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Brand / Company:</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{companyName || 'Not specified'}</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Location & Maps:</span>
                      <span className="font-semibold text-slate-900 dark:text-white truncate block">
                        {locationAddress} {mapLink ? `(${mapLink})` : ''}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Grievance Category:</span>
                      <span className="font-semibold text-rose-600 dark:text-rose-400">{violationCategory}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Evidence Attached:</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">{evidenceItems.length} photograph(s)</span>
                    </div>
                  </div>

                  <div className="border-t border-slate-200 dark:border-white/[0.06] pt-2">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold mb-1">Consumer Remarks:</span>
                    <p className="text-slate-800 dark:text-gray-200 italic bg-white dark:bg-[#1E293B] p-2.5 rounded-lg border border-slate-200 dark:border-white/[0.06]">
                      {consumerRemarks || 'No remarks entered.'}
                    </p>
                  </div>
                </div>

                {/* Exactly 2 Sending Options */}
                <div className="pt-2 space-y-3">
                  <span className="text-xs font-bold text-slate-700 dark:text-gray-300 block">
                    Choose Official Transmission Channel:
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Channel 1: Send via WhatsApp */}
                    <button
                      type="button"
                      disabled={loading || !isStep5Valid}
                      onClick={() => handleSubmitComplaint('whatsapp')}
                      className="py-3 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm hover:shadow-md transition-all cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>{loading ? 'Submitting...' : 'Send via WhatsApp'}</span>
                    </button>

                    {/* Channel 2: Direct Send (FSSAI Navy Blue) */}
                    <button
                      type="button"
                      disabled={loading || !isStep5Valid}
                      onClick={() => handleSubmitComplaint('direct')}
                      className="py-3 px-4 bg-[#0C2340] hover:bg-[#15325B] disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm hover:shadow-md transition-all cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>{loading ? 'Submitting...' : 'Direct Send'}</span>
                    </button>
                  </div>
                </div>

              </div>
            )}

            {/* Stepped Navigation Controls (Previous / Next) */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-white/[0.08]">
              {currentStep > 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentStep((prev) => Math.max(1, prev - 1))}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-slate-700 dark:text-gray-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous Step</span>
                </button>
              ) : (
                <div />
              )}

              {currentStep < 6 && (
                <button
                  type="button"
                  onClick={() => setCurrentStep((prev) => Math.min(6, prev + 1))}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                >
                  <span>Continue</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>

          </div>
        </div>

        {/* Right Column: Sticky Live Complaint Dossier Summary */}
        <div className="lg:col-span-1">
          <div className="app-card p-5 space-y-4 sticky top-20 border border-slate-200 dark:border-white/[0.08]">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/[0.08] pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400">
                Live Dossier Preview
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                Step {currentStep} of 6
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Target Product</span>
                <span className="font-bold text-slate-900 dark:text-white block truncate">
                  {productName || 'Awaiting product details...'}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-gray-400 block truncate">
                  {companyName ? `by ${companyName}` : 'Manufacturer unassigned'}
                </span>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Point of Sale</span>
                <span className="font-semibold text-slate-800 dark:text-gray-200 block truncate">
                  {shopName || 'Retail shop unassigned'}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-gray-400 block truncate">
                  {locationAddress || 'Store address unassigned'}
                </span>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Photographic Proof</span>
                <span className="font-semibold text-slate-800 dark:text-gray-200 flex items-center gap-1">
                  <Camera className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{evidenceItems.length} photos ready</span>
                </span>
              </div>

              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Authority</span>
                <span className="font-medium text-slate-700 dark:text-gray-300 block truncate text-[11px]">
                  {targetAuthority}
                </span>
              </div>
            </div>

            {/* Checklist items */}
            <div className="border-t border-slate-100 dark:border-white/[0.08] pt-3 space-y-2 text-[11px]">
              <span className="font-bold text-slate-700 dark:text-gray-300 block">
                Readiness Checklist:
              </span>
              <div className="flex items-center gap-2">
                <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] ${
                  shopName ? 'bg-emerald-500 text-white' : 'bg-slate-200 dark:bg-white/[0.08] text-slate-500'
                }`}>
                  {shopName ? '✓' : '•'}
                </span>
                <span className={shopName ? 'text-slate-800 dark:text-gray-200' : 'text-slate-400'}>
                  Store Details
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] ${
                  productName ? 'bg-emerald-500 text-white' : 'bg-slate-200 dark:bg-white/[0.08] text-slate-500'
                }`}>
                  {productName ? '✓' : '•'}
                </span>
                <span className={productName ? 'text-slate-800 dark:text-gray-200' : 'text-slate-400'}>
                  Product Specifics
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] ${
                  consumerRemarks ? 'bg-emerald-500 text-white' : 'bg-slate-200 dark:bg-white/[0.08] text-slate-500'
                }`}>
                  {consumerRemarks ? '✓' : '•'}
                </span>
                <span className={consumerRemarks ? 'text-slate-800 dark:text-gray-200' : 'text-slate-400'}>
                  Consumer Remarks
                </span>
              </div>
            </div>

            {/* Jump to review CTA */}
            {currentStep < 6 && (
              <button
                type="button"
                onClick={() => setCurrentStep(6)}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-slate-800 dark:text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer text-center block"
              >
                Jump to Review & Submit →
              </button>
            )}

          </div>
        </div>

      </div>

    </div>
  );
}
