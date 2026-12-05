import React, { useState, useEffect, useRef } from 'react';
import { 
  Upload, Camera, RefreshCw, X, ArrowRight, CheckCircle, 
  AlertTriangle, Image as ImageIcon, Video, SwitchCamera, Plus, Trash2, 
  Layers, Sliders, RotateCw, RotateCcw, ZoomIn, ZoomOut, Sun, Contrast, 
  Sparkles, CheckCircle2, Shield, Eye, ScanLine, Tag, Play, Check
} from 'lucide-react';
import { runAuditScan } from '../lib/api';

const SUPPORTED_PANEL_TYPES = [
  { id: 'front', label: 'Front Panel', hint: 'Brand & Veg/Non-Veg emblem' },
  { id: 'back', label: 'Back Panel', hint: 'Statutory declarations & FSSAI license' },
  { id: 'nutrition', label: 'Nutrition Facts', hint: 'Energy, Sugar, Fat, Sodium table' },
  { id: 'ingredients', label: 'Ingredients', hint: 'INS codes & allergen bolding' },
  { id: 'barcode', label: 'Barcode / QR', hint: 'GTIN & verification code' },
  { id: 'dates', label: 'Mfg / Expiry', hint: 'Date of packing & shelf life' }
];

const GUIDED_CAMERA_STEPS = [
  { step: 1, type: 'front', title: 'Capture Front Label', instruction: 'Align product title, brand name, and Veg / Non-Veg logo inside frame.' },
  { step: 2, type: 'back', title: 'Capture Back Packaging', instruction: 'Ensure FSSAI 14-digit license number and manufacturer address are clearly visible.' },
  { step: 3, type: 'nutrition', title: 'Capture Nutrition Facts Table', instruction: 'Frame the complete per-100g nutritional information table.' },
  { step: 4, type: 'ingredients', title: 'Capture Ingredients & Additives', instruction: 'Frame ingredients panel and allergen declaration clearly.' }
];

const PIPELINE_STAGES = [
  { id: 1, name: 'Image Quality Assessment & Calibration', desc: 'Verifying label clarity, orientation, and focus' },
  { id: 2, name: 'Packaging Label & Text Detection', desc: 'Detecting statutory packaging text, symbols, and dietary emblems' },
  { id: 3, name: 'Structured Information Extraction', desc: 'Extracting nutritional values, ingredient list, license, and dates' },
  { id: 4, name: 'Official Safety Standards Verification', desc: 'Matching packaging declarations against official FSSAI Food Safety Standards' },
  { id: 5, name: 'Packaging Compliance Analysis', desc: 'Evaluating mandatory disclosures and statutory packaging requirements' },
  { id: 6, name: 'Nutritional Health & Dietary Risk Profiling', desc: 'Screening sugar, salt, fat, and allergen safety indicators' },
  { id: 7, name: 'Audit Report Generation', desc: 'Formulating complete compliance summary and consumer findings' }
];

export default function ScannerStation({ onAuditComplete, currentAudit, onNavigateToCompliance }) {
  // Multi-panel packaging images state: Array of { id, file, previewUrl, name, size, type }
  const [panels, setPanels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [currentPipelineStage, setCurrentPipelineStage] = useState(0);

  // Active Panel for Image Editing Studio
  const [editingPanelId, setEditingPanelId] = useState(null);
  const [rotation, setRotation] = useState(0);
  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(0);
  const [sharpen, setSharpen] = useState(false);
  const [autoEnhanced, setAutoEnhanced] = useState(false);
  const [removeShadows, setRemoveShadows] = useState(false);
  const canvasRef = useRef(null);

  // Guided Live Camera Stream State
  const [cameraActive, setCameraActive] = useState(false);
  const [guidedStepIndex, setGuidedStepIndex] = useState(0);
  const [facingMode, setFacingMode] = useState('environment');
  const [cameraFlash, setCameraFlash] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const fileInputRef = useRef(null);
  const nativeCameraRef = useRef(null);

  // Global Clipboard Paste Listener (Ctrl+V)
  useEffect(() => {
    const handlePaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const pastedFiles = [];
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) pastedFiles.push(file);
        }
      }
      if (pastedFiles.length > 0) {
        addFiles(pastedFiles);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [panels.length]);

  // Clean up camera stream and object URLs on unmount
  useEffect(() => {
    return () => {
      stopCameraStream();
      panels.forEach((p) => {
        if (p.previewUrl && p.previewUrl.startsWith('blob:')) {
          try { URL.revokeObjectURL(p.previewUrl); } catch (e) {}
        }
      });
    };
  }, []);

  // Set default editing panel when panels change
  useEffect(() => {
    if (panels.length > 0 && !editingPanelId) {
      setEditingPanelId(panels[0].id);
    } else if (panels.length === 0) {
      setEditingPanelId(null);
    }
  }, [panels, editingPanelId]);

  // Render canvas in editing studio
  useEffect(() => {
    if (!editingPanelId) return;
    const panel = panels.find(p => p.id === editingPanelId);
    if (!panel) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = panel.previewUrl;
    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');

      const isRotated90 = Math.abs(rotation % 180) === 90;
      canvas.width = isRotated90 ? img.height : img.width;
      canvas.height = isRotated90 ? img.width : img.height;

      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Apply transformations
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      
      // CSS filters for brightness and contrast
      const bVal = 100 + brightness;
      const cVal = 100 + contrast;
      ctx.filter = `brightness(${bVal}%) contrast(${cVal}%)${removeShadows ? ' drop-shadow(0 0 10px rgba(255,255,255,0.4))' : ''}`;

      ctx.drawImage(img, -img.width / 2, -img.height / 2);
      ctx.restore();
    };
  }, [editingPanelId, rotation, brightness, contrast, sharpen, autoEnhanced, removeShadows, panels]);

  // Add multiple files into panel state
  const addFiles = (fileList, defaultType = 'front') => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    const newItems = Array.from(fileList).map((file, idx) => {
      const assignedType = idx === 0 ? defaultType : idx === 1 ? 'back' : idx === 2 ? 'nutrition' : 'ingredients';
      return {
        id: `${Date.now()}-${Math.random().toString(36).substring(2, 8)}-${idx}`,
        file,
        previewUrl: URL.createObjectURL(file),
        name: file.name || `Packaging_Panel_${panels.length + idx + 1}.jpg`,
        size: file.size || 0,
        type: assignedType
      };
    });

    setPanels((prev) => [...prev, ...newItems]);
    if (!editingPanelId && newItems.length > 0) {
      setEditingPanelId(newItems[0].id);
    }
  };

  // Remove individual panel
  const removePanel = (idToRemove) => {
    setPanels((prev) => {
      const target = prev.find((p) => p.id === idToRemove);
      if (target?.previewUrl && target.previewUrl.startsWith('blob:')) {
        try { URL.revokeObjectURL(target.previewUrl); } catch (e) {}
      }
      return prev.filter((p) => p.id !== idToRemove);
    });
    if (editingPanelId === idToRemove) {
      setEditingPanelId(null);
    }
  };

  // Update a panel's tag
  const setPanelType = (id, type) => {
    setPanels(prev => prev.map(p => p.id === id ? { ...p, type } : p));
  };

  // Clear all panels
  const clearAllPanels = () => {
    panels.forEach((p) => {
      if (p.previewUrl && p.previewUrl.startsWith('blob:')) {
        try { URL.revokeObjectURL(p.previewUrl); } catch (e) {}
      }
    });
    setPanels([]);
    setEditingPanelId(null);
  };

  // Apply auto-enhance filter
  const handleAutoEnhance = () => {
    if (!autoEnhanced) {
      setBrightness(15);
      setContrast(25);
      setSharpen(true);
      setRemoveShadows(true);
      setAutoEnhanced(true);
    } else {
      handleResetEditor();
    }
  };

  const handleResetEditor = () => {
    setRotation(0);
    setBrightness(0);
    setContrast(0);
    setSharpen(false);
    setAutoEnhanced(false);
    setRemoveShadows(false);
  };

  // Save edited canvas back into active panel
  const handleSaveEditedImage = () => {
    const canvas = canvasRef.current;
    if (!canvas || !editingPanelId) return;

    canvas.toBlob((blob) => {
      if (blob) {
        const updatedFile = new File([blob], `enhanced_panel_${Date.now()}.jpg`, { type: 'image/jpeg' });
        const newUrl = URL.createObjectURL(blob);
        setPanels(prev => prev.map(p => {
          if (p.id === editingPanelId) {
            return {
              ...p,
              file: updatedFile,
              previewUrl: newUrl
            };
          }
          return p;
        }));
      }
    }, 'image/jpeg', 0.95);
  };

  // Drag and drop handlers
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      addFiles(e.dataTransfer.files);
    }
  };

  // Camera Management
  const startCamera = async (mode = facingMode) => {
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 1920 }, height: { ideal: 1080 } }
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

  const captureGuidedStep = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    setCameraFlash(true);
    setTimeout(() => setCameraFlash(false), 200);

    const currentStepObj = GUIDED_CAMERA_STEPS[guidedStepIndex];

    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File(
          [blob], 
          `${currentStepObj.type}_panel_${Date.now()}.jpg`, 
          { type: 'image/jpeg' }
        );
        addFiles([file], currentStepObj.type);

        if (guidedStepIndex < GUIDED_CAMERA_STEPS.length - 1) {
          setGuidedStepIndex(prev => prev + 1);
        } else {
          stopCameraStream();
          setGuidedStepIndex(0);
        }
      }
    }, 'image/jpeg', 0.95);
  };

  // Run audit across all captured panels
  const handleRunAudit = async () => {
    if (panels.length === 0) {
      setError('Please upload or capture at least one packaging panel photo first.');
      return;
    }

    setLoading(true);
    setError(null);
    setCurrentPipelineStage(1);

    // Multi-stage pipeline progression animation
    const stageTimer = setInterval(() => {
      setCurrentPipelineStage((prev) => {
        if (prev < 6) return prev + 1;
        return prev;
      });
    }, 700);

    try {
      const filesToSubmit = panels.map((p) => p.file);
      const data = await runAuditScan({ files: filesToSubmit });
      clearInterval(stageTimer);
      setCurrentPipelineStage(7);
      
      setTimeout(() => {
        setLoading(false);
        onAuditComplete(data);
      }, 600);
    } catch (err) {
      clearInterval(stageTimer);
      setLoading(false);
      setError(err.message || 'Audit failed. Please verify packaging images and try again.');
    }
  };

  const activeEditingPanel = panels.find(p => p.id === editingPanelId) || panels[0];

  return (
    <div className="w-full space-y-6 pb-10">

      {/* 1. Header & Live Status Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-white/[0.08] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 uppercase tracking-wider">
              Packaging Scanner & Inspection Hub
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs text-slate-500 dark:text-gray-400">
              Multi-Panel Food Packaging Audit
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-1">
            Scan & Inspect Food Packaging
          </h1>
          <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">
            Upload Front, Back, Nutrition Table, and Expiry panels. Adjust contrast or deskew before running the 7-stage FSSAI statutory analysis.
          </p>
        </div>

        {panels.length > 0 && (
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-xs font-semibold text-slate-600 dark:text-gray-300">
              {panels.length} Panel{panels.length > 1 ? 's' : ''} Ready
            </span>
            <button
              type="button"
              onClick={clearAllPanels}
              className="px-2.5 py-1 text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer font-medium"
            >
              Clear All
            </button>
          </div>
        )}
      </div>

      {/* Hidden File & Camera Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            addFiles(e.target.files);
            e.target.value = '';
          }
        }}
      />
      <input
        ref={nativeCameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            addFiles(e.target.files);
            e.target.value = '';
          }
        }}
      />

      {/* SECTION 1: Centered Scan & Upload Station (Green, Orange, Navy Palette) */}
      <div className="max-w-4xl mx-auto w-full space-y-5">
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`w-full min-h-[260px] rounded-3xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center p-8 sm:p-12 text-center relative overflow-hidden group shadow-sm ${
            isDragging
              ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-500/10 scale-[0.99]'
              : 'border-slate-300 dark:border-white/[0.15] bg-white dark:bg-[#0C2340]/60 hover:border-emerald-500 dark:hover:border-emerald-400'
          }`}
        >
          {/* Centered Emblem Icon */}
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-sm">
            <Upload className="w-8 h-8" />
          </div>

          <h2 className="text-lg sm:text-2xl font-extrabold text-[#0C2340] dark:text-white">
            Upload & Scan Food Packaging Panels
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-gray-300 max-w-lg mt-1.5 leading-relaxed">
            Drag and drop food label photos here, paste from clipboard (Ctrl+V), or select your preferred capture mode below.
          </p>

          {/* Centered Action Buttons (Green, Orange, Navy) */}
          <div className="flex flex-wrap items-center justify-center gap-3 mt-6" onClick={(e) => e.stopPropagation()}>
            {/* 1. Green Button: Browse Files */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs sm:text-sm flex items-center gap-2 shadow-sm hover:shadow-md transition-all cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Browse Packaging Files</span>
            </button>

            {/* 2. Orange Button: Guided Camera Scan */}
            <button
              type="button"
              onClick={() => {
                setGuidedStepIndex(0);
                startCamera('environment');
              }}
              className="px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white font-extrabold rounded-xl text-xs sm:text-sm flex items-center gap-2 shadow-sm hover:shadow-md transition-all cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>Guided Live Camera Scan</span>
            </button>

            {/* 3. Navy Blue Button: Device Snap */}
            <button
              type="button"
              onClick={() => nativeCameraRef.current?.click()}
              className="px-5 py-3 bg-[#0C2340] hover:bg-[#15325B] text-white font-bold rounded-xl text-xs sm:text-sm flex items-center gap-2 shadow-sm hover:shadow-md transition-all cursor-pointer"
            >
              <Video className="w-4 h-4" />
              <span>Snap from Device</span>
            </button>
          </div>

          {/* Centered Panel Badge Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-5">
            {SUPPORTED_PANEL_TYPES.map((t) => (
              <span 
                key={t.id} 
                className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-white/[0.08] text-[#0C2340] dark:text-gray-200 border border-slate-200 dark:border-white/[0.08]"
              >
                {t.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION 2: Interactive Uploaded Panels Strip & Category Tagging */}
      {panels.length > 0 && (
        <div className="app-card p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/[0.06] pb-3">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-500" />
              <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Uploaded Packaging Panels ({panels.length})
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Another Panel</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {panels.map((panel, idx) => {
              const isSelected = panel.id === editingPanelId;
              return (
                <div 
                  key={panel.id}
                  className={`group rounded-xl border p-2 flex flex-col justify-between transition-all cursor-pointer ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50/30 dark:bg-emerald-500/10 shadow-sm ring-2 ring-emerald-500/20'
                      : 'border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.02] hover:border-slate-300 dark:hover:border-white/[0.16]'
                  }`}
                  onClick={() => setEditingPanelId(panel.id)}
                >
                  {/* Thumbnail */}
                  <div className="relative aspect-[4/3] w-full rounded-lg overflow-hidden bg-black/40 mb-2">
                    <img 
                      src={panel.previewUrl} 
                      alt={`Panel ${idx + 1}`} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removePanel(panel.id);
                      }}
                      className="absolute top-1 right-1 p-1 rounded-md bg-black/60 text-white hover:bg-rose-600 transition-colors cursor-pointer"
                      title="Remove panel"
                    >
                      <X className="w-3 h-3" />
                    </button>
                    {isSelected && (
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500 text-white">
                        Active
                      </span>
                    )}
                  </div>

                  {/* Panel Details & Tag Selector */}
                  <div className="space-y-1.5 text-[11px]">
                    <span className="font-bold text-slate-900 dark:text-white truncate block">
                      Panel {idx + 1}
                    </span>
                    <select
                      value={panel.type || 'front'}
                      onChange={(e) => {
                        e.stopPropagation();
                        setPanelType(panel.id, e.target.value);
                      }}
                      className="w-full bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-white/[0.1] rounded-md px-1.5 py-1 text-[10px] font-semibold text-slate-700 dark:text-gray-300 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    >
                      {SUPPORTED_PANEL_TYPES.map((t) => (
                        <option key={t.id} value={t.id}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 3: In-Browser Image Editing & Calibration Studio */}
      {panels.length > 0 && activeEditingPanel && (
        <div className="app-card p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-white/[0.06] pb-3">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-500" />
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Image Calibration Studio
                </h3>
                <span className="text-[11px] text-slate-400">
                  Editing: {activeEditingPanel.name} ({activeEditingPanel.type?.toUpperCase()})
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleAutoEnhance}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  autoEnhanced
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 hover:bg-emerald-100'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{autoEnhanced ? 'Auto Enhanced (Active)' : 'Auto Enhance Image'}</span>
              </button>

              <button
                type="button"
                onClick={handleResetEditor}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/[0.08] text-xs font-medium text-slate-600 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
              >
                Reset
              </button>

              <button
                type="button"
                onClick={handleSaveEditedImage}
                className="px-4 py-2 rounded-xl bg-[#0C2340] hover:bg-[#15325B] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Apply & Save</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Live Canvas Viewport (7 cols) */}
            <div className="lg:col-span-7 bg-slate-950 rounded-2xl p-4 flex items-center justify-center min-h-[300px] max-h-[420px] overflow-hidden relative shadow-inner">
              <canvas
                ref={canvasRef}
                className="max-h-[380px] max-w-full object-contain rounded-lg shadow-lg"
              />
              {autoEnhanced && (
                <span className="absolute top-3 left-3 px-2 py-0.5 rounded-md text-xs font-bold bg-emerald-500/90 text-white shadow-sm backdrop-blur-sm">
                  Enhanced
                </span>
              )}
            </div>

            {/* Editing Controls Palette (5 cols) */}
            <div className="lg:col-span-5 space-y-4 text-xs">
              
              {/* Rotation */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-gray-300 block">
                  Rotate Orientation ({rotation}°)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRotation(prev => prev - 90)}
                    className="flex-1 py-2 px-3 rounded-lg border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.02] hover:bg-slate-100 font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Rotate Left</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRotation(prev => prev + 90)}
                    className="flex-1 py-2 px-3 rounded-lg border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.02] hover:bg-slate-100 font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>Rotate Right</span>
                  </button>
                </div>
              </div>

              {/* Brightness Slider */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-slate-700 dark:text-gray-300">
                  <span className="font-semibold flex items-center gap-1.5">
                    <Sun className="w-3.5 h-3.5 text-amber-500" />
                    <span>Brightness</span>
                  </span>
                  <span className="font-mono">{brightness > 0 ? `+${brightness}` : brightness}</span>
                </div>
                <input
                  type="range"
                  min="-50"
                  max="50"
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>

              {/* Contrast Slider */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-slate-700 dark:text-gray-300">
                  <span className="font-semibold flex items-center gap-1.5">
                    <Contrast className="w-3.5 h-3.5 text-blue-500" />
                    <span>Contrast & Text Sharpen</span>
                  </span>
                  <span className="font-mono">{contrast > 0 ? `+${contrast}` : contrast}</span>
                </div>
                <input
                  type="range"
                  min="-50"
                  max="50"
                  value={contrast}
                  onChange={(e) => setContrast(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>

              {/* Toggle Switches */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => setRemoveShadows(!removeShadows)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    removeShadows
                      ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-gray-400'
                  }`}
                >
                  <span className="font-bold block text-[11px]">Shadow Reducer</span>
                  <span className="text-[10px] text-slate-400">Flattens lighting gradients</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSharpen(!sharpen)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    sharpen
                      ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-gray-400'
                  }`}
                >
                  <span className="font-bold block text-[11px]">Edge Sharpening</span>
                  <span className="text-[10px] text-slate-400">Optimizes fine print text</span>
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* SECTION 4: Centered Large Primary Analyze CTA & Error Display */}
      <div className="space-y-4 pt-2 text-center">
        {error && (
          <div className="p-3.5 max-w-xl mx-auto bg-orange-50 dark:bg-orange-950/50 border border-orange-200 dark:border-orange-500/30 rounded-xl text-xs text-orange-800 dark:text-orange-200 flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 text-orange-600" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleRunAudit}
          disabled={loading || panels.length === 0}
          className="w-full max-w-xl mx-auto py-4 px-8 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 dark:disabled:bg-slate-800 text-white font-extrabold rounded-2xl text-base flex items-center justify-center gap-2.5 shadow-lg hover:shadow-xl transition-all cursor-pointer disabled:cursor-not-allowed group"
        >
          <ScanLine className="w-5 h-5 group-hover:rotate-45 transition-transform" />
          <span>
            {panels.length === 0 
              ? 'Upload or Capture Packaging Panels to Begin Analysis' 
              : `Analyze ${panels.length} Packaging Panel${panels.length > 1 ? 's' : ''}`}
          </span>
        </button>
      </div>

      {/* GUIDED LIVE CAMERA MODAL */}
      {cameraActive && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-150">
          <div className="app-card max-w-xl w-full p-5 space-y-4 shadow-2xl relative bg-slate-900 border border-white/[0.1] text-white">
            
            {/* Header with Step Indicator */}
            <div className="flex items-center justify-between border-b border-white/[0.1] pb-3">
              <div className="space-y-0.5">
                <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider">
                  Step {guidedStepIndex + 1} of 4: {GUIDED_CAMERA_STEPS[guidedStepIndex]?.type.toUpperCase()}
                </span>
                <h3 className="text-sm font-bold">
                  {GUIDED_CAMERA_STEPS[guidedStepIndex]?.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={stopCameraStream}
                className="p-1 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Video Viewport with Overlay Framing */}
            <div className="relative aspect-[4/3] bg-black rounded-xl overflow-hidden flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />

              {/* Flash effect */}
              {cameraFlash && (
                <div className="absolute inset-0 bg-white opacity-80 transition-opacity duration-200" />
              )}

              {/* Reticle Overlay */}
              <div className="absolute inset-6 border-2 border-dashed border-emerald-400/70 rounded-xl pointer-events-none flex flex-col justify-between p-3">
                <div className="flex justify-between text-[10px] text-emerald-400 font-mono">
                  <span>[FSSAI ALIGNMENT]</span>
                  <span>720p HD</span>
                </div>
                <div className="text-center">
                  <span className="px-3 py-1 rounded-full bg-black/70 text-[11px] font-medium text-emerald-300 backdrop-blur-sm">
                    {GUIDED_CAMERA_STEPS[guidedStepIndex]?.instruction}
                  </span>
                </div>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={switchCameraFacing}
                className="p-2.5 rounded-xl bg-white/[0.1] hover:bg-white/[0.15] text-white transition-colors cursor-pointer"
                title="Switch Camera"
              >
                <SwitchCamera className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={captureGuidedStep}
                className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-xs flex items-center gap-2 shadow-lg transition-all cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Capture Panel {guidedStepIndex + 1}</span>
              </button>

              <button
                type="button"
                onClick={stopCameraStream}
                className="px-3 py-2 text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>

          </div>
        </div>
      )}

      {/* MULTI-STAGE PIPELINE ANIMATION MODAL */}
      {loading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="app-card max-w-lg w-full p-6 sm:p-7 space-y-6 shadow-2xl border border-slate-200 dark:border-white/[0.1]">
            
            <div className="text-center space-y-1">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-2 animate-bounce">
                <RefreshCw className="w-6 h-6 animate-spin" />
              </div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Statutory Packaging Verification ({panels.length} Panels)
              </h3>
              <p className="text-xs text-slate-500 dark:text-gray-400">
                Verifying mandatory disclosures and packaging standards
              </p>
            </div>

            {/* Stepped Pipeline Stages */}
            <div className="space-y-2.5">
              {PIPELINE_STAGES.map((stg) => {
                const isPassed = currentPipelineStage > stg.id;
                const isCurrent = currentPipelineStage === stg.id;
                return (
                  <div 
                    key={stg.id}
                    className={`p-3 rounded-xl border text-xs flex items-center justify-between transition-all ${
                      isPassed
                        ? 'bg-emerald-50/60 dark:bg-emerald-500/10 border-emerald-300 dark:border-emerald-500/30 text-emerald-900 dark:text-emerald-300'
                        : isCurrent
                        ? 'bg-orange-50/60 dark:bg-orange-500/10 border-orange-300 dark:border-orange-500/30 text-orange-900 dark:text-orange-300 font-bold shadow-sm'
                        : 'bg-slate-50 dark:bg-white/[0.02] border-slate-200 dark:border-white/[0.06] text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                        isPassed 
                          ? 'bg-emerald-600 text-white' 
                          : isCurrent 
                          ? 'bg-orange-600 text-white animate-pulse' 
                          : 'bg-slate-200 dark:bg-white/[0.1] text-slate-500'
                      }`}>
                        {isPassed ? '✓' : stg.id}
                      </div>
                      <span className="truncate">{stg.name}</span>
                    </div>

                    <span className="text-[10px] font-mono shrink-0">
                      {isPassed ? '100%' : isCurrent ? 'Active...' : 'Waiting'}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Total Progress Bar */}
            <div className="space-y-1 pt-1">
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Total Verification Progress</span>
                <span className="font-mono font-bold text-emerald-600">
                  {Math.round((currentPipelineStage / 7) * 100)}%
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 dark:bg-white/[0.08] rounded-full overflow-hidden">
                <div 
                  className="h-full bg-emerald-500 transition-all duration-300 ease-out"
                  style={{ width: `${(currentPipelineStage / 7) * 100}%` }}
                />
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
