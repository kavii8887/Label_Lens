import React from 'react';
import { HeartPulse, AlertTriangle, Users, Activity, CheckCircle2 } from 'lucide-react';

export default function HealthView({ auditData }) {
  if (!auditData) {
    return (
      <div className="app-card max-w-2xl mx-auto p-12 text-center space-y-3">
        <HeartPulse className="w-10 h-10 mx-auto text-slate-400" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-gray-200">No Food Label Analyzed Yet</h3>
        <p className="text-xs text-slate-500 dark:text-gray-400 max-w-sm mx-auto">
          Upload a food package photo in the Scan Label tab to see its health and nutrition analysis.
        </p>
      </div>
    );
  }

  const health = auditData.health_report || {};
  const score = health.health_score ?? 0;
  const tier = health.hazard_tier || 'Low Risk';
  const highNutrients = health.high_nutrients || [];
  const cohorts = health.demographic_alerts || [];
  const nutrition = auditData.parsed_label?.nutrition_facts || {};
  const pName = auditData.parsed_label?.product_information?.product_name || 'Food Product';

  return (
    <div className="max-w-3xl mx-auto space-y-6 py-4">

      {/* 1. Header Health Score Card */}
      <div className="app-card p-6 md:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
            Health & Nutritional Analysis
          </span>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
            {pName}
          </h2>
          <p className="text-xs text-slate-500 dark:text-gray-400 mt-1">
            Evaluated against WHO nutritional guidelines and Indian dietary standards.
          </p>
        </div>

        <div className="text-right">
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white">
            {score}%
          </div>
          <span className={`text-xs font-semibold ${
            score >= 70 ? 'text-emerald-600 dark:text-emerald-400' : score >= 40 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'
          }`}>
            {tier}
          </span>
        </div>
      </div>

      {/* 2. Critical Nutrients Summary */}
      <div className="app-card p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Activity className="w-4 h-4 text-amber-500" />
          <span>Nutrient Risk Evaluation</span>
        </h3>

        {highNutrients.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {highNutrients.map((item, idx) => (
              <div 
                key={idx}
                className="bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/[0.08] rounded-xl p-4 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800 dark:text-gray-200">{item.nutrient}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                    High
                  </span>
                </div>
                <div className="text-lg font-bold text-slate-900 dark:text-white font-mono">
                  {item.value}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-gray-400">
                  Recommended cutoff: {item.threshold}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>No critical nutrients exceed high-risk intake levels.</span>
          </div>
        )}
      </div>

      {/* 3. Consumer Demographic Warnings */}
      {cohorts.length > 0 && (
        <div className="app-card p-6 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-500" />
            <span>Target Consumer Warnings</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-gray-400">
            Certain consumer groups should exercise caution with this product:
          </p>

          <div className="space-y-2 pt-1 text-xs">
            {cohorts.map((c, idx) => (
              <div 
                key={idx}
                className="bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/[0.06] rounded-xl p-3.5 space-y-1"
              >
                <span className="font-bold text-slate-900 dark:text-white">
                  {c.group || c.demographic || 'Consumer Advisory'}
                </span>
                <p className="text-slate-600 dark:text-gray-300">
                  {c.reason || c.recommendation || c.message}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Full Extracted Nutrition Facts Table */}
      {Object.keys(nutrition).length > 0 && (
        <div className="app-card p-6 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Extracted Nutrition Facts
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/[0.08] text-slate-500 dark:text-gray-400 text-[11px]">
                  <th className="pb-2 font-semibold">Nutrient</th>
                  <th className="pb-2 font-semibold text-right">Value per 100g / ml</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04] text-slate-700 dark:text-gray-300">
                {Object.entries(nutrition).map(([k, v], idx) => (
                  <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                    <td className="py-2 capitalize">{k.replace(/_/g, ' ')}</td>
                    <td className="py-2 text-right font-mono font-medium text-slate-900 dark:text-white">
                      {typeof v === 'object' ? `${v.value || ''} ${v.unit || ''}` : String(v)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
