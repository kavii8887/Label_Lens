import React from 'react';
import { 
  ShieldCheck, Cpu, Database, Eye, Terminal, Layers, 
  Workflow, CheckCircle2, AlertTriangle, BookOpen, ExternalLink, 
  Sparkles, Code2, Server, Globe2, Shield, HeartPulse, FileText, 
  ArrowRight, Github, Mail, User, Info, Lock, Zap
} from 'lucide-react';

export default function AboutView({ onNavigateToScanner }) {
  const techStack = [
    {
      category: 'Computer Vision & OCR',
      items: [
        { name: 'OpenCV (cv2)', role: 'Image Enhancement, deskewing, perspective correction & symbol preprocessing', icon: Eye, color: 'text-blue-500' },
        { name: 'PaddleOCR v2.8', role: 'Dual-pass angle-classified text detection and recognition across Indian packaging', icon: Terminal, color: 'text-amber-500' },
        { name: 'Barcode / QR Decoder', role: 'ZXing & pyzbar decoders for GTIN validation & batch serialization', icon: Layers, color: 'text-emerald-500' },
      ]
    },
    {
      category: 'AI Reasoning & Statutory Intelligence',
      items: [
        { name: 'ChromaDB Vector Store', role: 'Dense semantic vector database indexing 2,241 FSSAI Gazette regulations', icon: Database, color: 'text-purple-500' },
        { name: 'BAAI/bge-small-en-v1.5', role: '384-dimensional dense semantic sentence embeddings for clause matching', icon: Cpu, color: 'text-indigo-500' },
        { name: 'Statutory Reasoning Engine', role: 'Multimodal zero-hallucination statutory grounding & compliance reasoning', icon: Sparkles, color: 'text-emerald-500' },
        { name: 'Local Offline Engine', role: 'Fallback inference engine supporting fully offline deployments', icon: Server, color: 'text-rose-500' },
      ]
    },
    {
      category: 'Full-Stack & Cloud Infrastructure',
      items: [
        { name: 'FastAPI / Starlette', role: 'Asynchronous Python backend with sub-second audit dispatch & pipeline routing', icon: Zap, color: 'text-cyan-500' },
        { name: 'React 18 + Vite', role: 'Ultra-fast responsive SaaS frontend with zero-latency client state', icon: Code2, color: 'text-sky-500' },
        { name: 'Tailwind CSS v3.4', role: 'Enterprise UI design system inspired by Linear, Stripe, and Vercel', icon: Globe2, color: 'text-teal-500' },
        { name: 'Supabase & SQLite', role: 'Dual-layer persistence for cloud audit synchronization & offline local history', icon: Lock, color: 'text-emerald-500' },
      ]
    }
  ];

  const regulations = [
    {
      title: 'FSSAI (Labelling & Display) Regulations, 2020',
      description: 'Mandates 14-digit license display, Veg/Non-Veg color-coded emblems, date marking (Mfg/Expiry), Net Quantity, and allergen disclosures in bold.',
      clauses: ['Clause 5(4)(c) License Display', 'Clause 5(4)(b) Veg/Non-Veg Logo', 'Clause 8 Net Quantity Declaration', 'Clause 10 Date Marking & Shelf Life']
    },
    {
      title: 'FSSAI (Advertising & Claims) Regulations, 2019',
      description: 'Governs truthfulness of front-of-pack claims ("100% Natural", "No Added Sugar", "Low Sodium") and prohibits deceptive product descriptions.',
      clauses: ['Section 4 Truthful Labelling', 'Section 6 Comparative Claims', 'Schedule II Nutrient Disclosures']
    },
    {
      title: 'FSSAI Food Additives & INS Regulations',
      description: 'Regulates Permitted Food Additives under Good Manufacturing Practice (GMP) and enforces statutory ceilings on preservatives, colorants, and emulsifiers.',
      clauses: ['Schedule I Permitted Additives (GMP)', 'INS 322 Lecithin Standards', 'INS 500/503 Raising Agents']
    }
  ];

  const pipelineStages = [
    { stage: '1', title: 'Image Acquisition & Quality Check', desc: 'Accepts front, back, nutrition and expiry panels. Evaluates blur, glare, lighting, and resolution.' },
    { stage: '2', title: 'CV Preprocessing & Enhancement', desc: 'Applies OpenCV bilateral filtering, deskewing, adaptive thresholding, and perspective calibration.' },
    { stage: '3', title: 'Text & Symbol Detection', desc: 'Extracts textual tokens while computer vision isolates logos, dietary symbols, and barcodes.' },
    { stage: '4', title: 'Official Standards Retrieval', desc: 'Transforms product text into queries against 2,241 official FSSAI gazette regulations.' },
    { stage: '5', title: 'AI Reasoning & Grounding', desc: 'Evaluates declared ingredients against statutory ceilings and WHO nutritional benchmarks with zero hallucination.' },
    { stage: '6', title: 'Dual Reporting & Grievance Docket', desc: 'Generates consumer-friendly summaries, officer dossiers, official PDFs, and one-click WhatsApp grievances.' },
  ];

  return (
    <div className="w-full space-y-8 pb-10">

      {/* 1. Hero Banner */}
      <div className="app-card p-8 sm:p-10 bg-gradient-to-br from-white via-slate-50 to-emerald-50/40 dark:from-[#111827] dark:via-[#131D31] dark:to-[#0B1A24] border border-slate-200/80 dark:border-white/[0.08] relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="max-w-4xl space-y-4 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
            <Sparkles className="w-3.5 h-3.5" />
            <span>LabelLens AI • Version 2.0 Enterprise</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
            Autonomous Food Label Compliance & Citizen Health Intelligence
          </h1>

          <p className="text-sm sm:text-base text-slate-600 dark:text-gray-300 leading-relaxed">
            LabelLens is an end-to-end Computer Vision and Retrieval-Augmented Generation (RAG) system built to audit packaged food products against official Food Safety and Standards Authority of India (FSSAI) statutory regulations, formulate clinical nutritional risk assessments, and empower citizen-driven grievance enforcement.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={onNavigateToScanner}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-2 shadow-md hover:shadow-lg transition-all cursor-pointer"
            >
              <span>Launch Label Scanner</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <a
              href="https://www.fssai.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-white/[0.1] text-slate-700 dark:text-gray-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
              <span>Official FSSAI Portal</span>
            </a>
          </div>
        </div>
      </div>

      {/* 2. Mission & Core Objectives Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="app-card p-6 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            1. Statutory FSSAI Compliance
          </h3>
          <p className="text-xs text-slate-600 dark:text-gray-400 leading-relaxed">
            Eliminates non-compliant and misleading packaged food from the Indian market by verifying mandatory FSSAI particulars: 14-digit license validity, date marking, veg/non-veg symbols, net weight, batch numbers, and allergen bolding.
          </p>
        </div>

        <div className="app-card p-6 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
            <HeartPulse className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            2. Clinical Health & Dietary Screen
          </h3>
          <p className="text-xs text-slate-600 dark:text-gray-400 leading-relaxed">
            Cross-checks nutrition tables against Indian Council of Medical Research (ICMR) and WHO benchmarks. Flags dangerous concentrations of added sugars, saturated fats, and sodium for diabetic, hypertensive, and vulnerable consumers.
          </p>
        </div>

        <div className="app-card p-6 space-y-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
            <FileText className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            3. Citizen Grievance Enforcement
          </h3>
          <p className="text-xs text-slate-600 dark:text-gray-400 leading-relaxed">
            Provides a seamless bridge between consumers and Food Safety Officers. Enables one-click GPS-tagged grievance filing with photographic evidence directly to the officer enforcement queue and via WhatsApp.
          </p>
        </div>
      </div>

      {/* 3. 6-Stage AI & Computer Vision Pipeline */}
      <div className="app-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-white/[0.08] pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Workflow className="w-5 h-5 text-emerald-500" />
              <span>Multi-Stage Autonomous AI Pipeline Architecture</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">
              How packaging images travel from the camera lens to statutory legal verification
            </p>
          </div>
          <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-md border border-emerald-500/20 font-bold self-start sm:self-auto">
            Zero Hallucination Policy
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {pipelineStages.map((stg) => (
            <div 
              key={stg.stage} 
              className="p-4 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/[0.06] hover:border-emerald-500/40 transition-all space-y-2"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-emerald-500 text-white font-bold text-xs flex items-center justify-center">
                  {stg.stage}
                </span>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  {stg.title}
                </h4>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-gray-400 leading-relaxed">
                {stg.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Complete Technology Stack Matrix */}
      <div className="app-card p-6 sm:p-8 space-y-6">
        <div className="border-b border-slate-100 dark:border-white/[0.08] pb-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Cpu className="w-5 h-5 text-blue-500" />
            <span>Enterprise Technology Stack</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">
            Production-grade open-source and cloud technologies powering LabelLens
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {techStack.map((group, gIdx) => (
            <div key={gIdx} className="space-y-3">
              <span className="text-xs font-bold text-slate-500 dark:text-gray-400 uppercase tracking-wider block">
                {group.category}
              </span>
              <div className="space-y-2.5">
                {group.items.map((it, iIdx) => {
                  const Icon = it.icon;
                  return (
                    <div 
                      key={iIdx}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/[0.06] space-y-1"
                    >
                      <div className="flex items-center gap-2">
                        <Icon className={`w-4 h-4 ${it.color}`} />
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {it.name}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-gray-400 leading-relaxed">
                        {it.role}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 5. FSSAI Regulations Indexed in Vector Database */}
      <div className="app-card p-6 sm:p-8 space-y-6">
        <div className="border-b border-slate-100 dark:border-white/[0.08] pb-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-orange-500" />
            <span>FSSAI Regulatory Knowledge Base (2,241 Vector Chunks)</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">
            Statutory legal standards indexed within ChromaDB for precise clause retrieval
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {regulations.map((reg, idx) => (
            <div 
              key={idx}
              className="p-4 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/[0.06] space-y-3"
            >
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                {reg.title}
              </h3>
              <p className="text-[11px] text-slate-600 dark:text-gray-400 leading-relaxed">
                {reg.description}
              </p>
              <div className="pt-2 border-t border-slate-200/60 dark:border-white/[0.06] space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                  Key Clauses Verified:
                </span>
                {reg.clauses.map((c, cIdx) => (
                  <div key={cIdx} className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <span>✓</span>
                    <span>{c}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 6. System & Developer Information */}
      <div className="app-card p-6 sm:p-8 space-y-4 bg-[#0C2340] text-white rounded-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.1] pb-4">
          <div>
            <h3 className="text-base font-bold flex items-center gap-2">
              <Shield className="w-5 h-5 text-emerald-400" />
              <span>LabelLens Engineering & Deployment Dossier</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Final Year Engineering Project • Food Safety AI System
            </p>
          </div>
          <span className="text-xs font-mono bg-white/[0.1] px-3 py-1 rounded-full text-emerald-400 font-bold self-start sm:self-auto">
            Build 2.0.4 - Production
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-1">
          <div className="space-y-1">
            <span className="text-[11px] text-slate-400 block">Project Lead & Developer:</span>
            <span className="font-bold text-white block">Final Year Engineering Team</span>
            <span className="text-[11px] text-slate-400">Department of Computer Science & AI</span>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] text-slate-400 block">Backend Engine:</span>
            <span className="font-mono text-emerald-400 block">FastAPI + Computer Vision + FSSAI Standards</span>
            <span className="text-[11px] text-slate-400">Port 8000 (Local Uvicorn Server)</span>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] text-slate-400 block">Regulatory Compliance:</span>
            <span className="font-semibold text-white block">FSSAI Packaging Act 2006</span>
            <span className="text-[11px] text-slate-400">Statutory Sections 32 & 38 Enforcement</span>
          </div>
        </div>
      </div>

    </div>
  );
}

