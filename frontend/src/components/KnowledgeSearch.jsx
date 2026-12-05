import React, { useState } from 'react';
import { Search, Database, Filter, BookOpen, ExternalLink, Sparkles, Copy, Check, Table as TableIcon, FileText } from 'lucide-react';
import { searchKnowledge } from '../lib/api';

const PRESET_QUERIES = [
  'Allergen declaration bold font requirements',
  'Table 1 Antifoaming agents permitted residual limits',
  'Veg and Non-Veg symbol brown triangle dimensions',
  'Trans fat 0.2g nutritional claim conditions',
  'Added sugar declaration per 100g or per serving',
  'Microbiological requirements fish and fishery products'
];

const SOURCE_OPTIONS = [
  'All',
  'labelling_display.pdf',
  'appendix_a.pdf',
  'appendix_b.pdf',
  'appendix_c.pdf',
  'nutraceuticals_regulations.pdf',
  'food_recall_regulations.pdf',
  'organic_food_regulations.pdf',
  'alcoholic_beverages_regulations.pdf'
];

export default function KnowledgeSearch() {
  const [query, setQuery] = useState('');
  const [topK, setTopK] = useState(5);
  const [filterSource, setFilterSource] = useState('All');
  const [filterType, setFilterType] = useState('All');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchStats, setSearchStats] = useState(null);
  const [results, setResults] = useState([]);
  const [copiedIndex, setCopiedIndex] = useState(null);

  const handleSearch = async (searchQuery = query) => {
    const q = searchQuery.trim();
    if (!q) return;
    setLoading(true);
    setError(null);

    try {
      const data = await searchKnowledge({
        query: q,
        topK: Number(topK),
        filterSource: filterSource === 'All' ? null : filterSource,
        filterChunkType: filterType === 'All' ? null : filterType
      });

      setResults(data.results || []);
      setSearchStats(data.search_stats || null);
    } catch (err) {
      setError(err.message || 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const copyChunk = (text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* 1. Search Header Banner */}
      <div className="enterprise-card p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 rounded-lg bg-[#3B82F6]/10 text-[#3B82F6] border border-[#3B82F6]/20">
                <Database className="w-4 h-4" />
              </span>
              <h2 className="text-base font-bold text-white tracking-tight">FSSAI Regulatory Knowledge Explorer</h2>
            </div>
            <p className="text-xs text-gray-400">
              Dense semantic vector search across 2,241 indexed clauses, statutory standards, and gazette tables
            </p>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-gray-300 bg-white/[0.03] px-3 py-1.5 rounded-lg border border-white/[0.06]">
            <div>
              <span className="text-gray-400">Embedding:</span> BAAI/bge-small-en-v1.5
            </div>
            <div className="h-3 w-px bg-white/[0.1]"></div>
            <div>
              <span className="text-gray-400">Library:</span> Official FSSAI Standards
            </div>
          </div>
        </div>

        {/* Search Bar Input */}
        <form onSubmit={(e) => { e.preventDefault(); handleSearch(); }} className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search regulations, e.g., 'trans fat free claim conditions' or 'antifoaming residual limits'..."
              className="w-full pl-10 pr-28 py-3 bg-[#111827] border border-white/[0.08] rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-[#00D084]"
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="absolute right-2 top-2 px-4 py-1.5 bg-[#00D084] hover:bg-[#00B371] disabled:bg-gray-700 text-[#0B1120] font-bold rounded-lg text-xs transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              {loading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-[#0B1120]/30 border-t-[#0B1120] rounded-full animate-spin" />
                  <span>Searching...</span>
                </>
              ) : (
                <>
                  <Search className="w-3.5 h-3.5" />
                  <span>Search</span>
                </>
              )}
            </button>
          </div>

          {/* Quick Preset Queries */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] font-semibold text-gray-400 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-400" />
              Suggested Queries:
            </span>
            {PRESET_QUERIES.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setQuery(preset);
                  handleSearch(preset);
                }}
                className="text-[11px] px-2.5 py-1 bg-white/[0.04] hover:bg-white/[0.08] text-gray-300 rounded-lg border border-white/[0.06] transition-colors cursor-pointer text-left"
              >
                {preset}
              </button>
            ))}
          </div>

          {/* Filters Bar */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-white/[0.08] text-xs">
            <div>
              <label className="block text-gray-400 font-medium mb-1">Gazette Document</label>
              <select
                value={filterSource}
                onChange={(e) => setFilterSource(e.target.value)}
                className="w-full bg-[#111827] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-white font-mono text-xs focus:outline-none focus:ring-1 focus:ring-[#00D084]"
              >
                {SOURCE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-gray-400 font-medium mb-1">Content Type</label>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="w-full bg-[#111827] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-white text-xs focus:outline-none focus:ring-1 focus:ring-[#00D084]"
              >
                <option value="All">All Types (Clauses + Structured Tables)</option>
                <option value="clause">Statutory Legal Clauses</option>
                <option value="table">Tabular Standards (Markdown Tables)</option>
              </select>
            </div>

            <div>
              <label className="block text-gray-400 font-medium mb-1">Top-K Results: {topK}</label>
              <input
                type="range"
                min="1"
                max="15"
                value={topK}
                onChange={(e) => setTopK(e.target.value)}
                className="w-full accent-[#00D084] mt-2"
              />
            </div>
          </div>
        </form>
      </div>

      {/* 2. Search Stats Bar */}
      {searchStats && (
        <div className="flex items-center justify-between bg-white/[0.03] border border-white/[0.06] px-4 py-2.5 rounded-xl text-xs text-gray-400">
          <div className="flex items-center gap-4">
            <span>
              Retrieved <strong className="text-white">{results.length}</strong> matching clauses
            </span>
            <span className="text-white/[0.1]">|</span>
            <span>
              Total indexed: <strong className="text-white">{searchStats.total_chunks_in_db?.toLocaleString()}</strong>
            </span>
            <span className="text-white/[0.1]">|</span>
            <span>
              Average similarity: <strong className="text-[#00D084]">{(searchStats.avg_similarity * 100).toFixed(1)}%</strong>
            </span>
          </div>
          <div className="font-mono text-gray-400">
            Latency: {searchStats.search_time_ms ? `${searchStats.search_time_ms.toFixed(1)} ms` : '< 10 ms'}
          </div>
        </div>
      )}

      {/* 3. Results List */}
      <div className="space-y-4">
        {results.length > 0 ? (
          results.map((res, idx) => {
            const meta = res.metadata || {};
            const simPct = (res.similarity_score * 100).toFixed(1);
            const isTable = meta.chunk_type === 'table' || (res.chunk_text && res.chunk_text.includes('|---'));

            return (
              <div key={idx} className="enterprise-card overflow-hidden space-y-0">
                {/* Result Card Header */}
                <div className="bg-[#111827] border-b border-white/[0.08] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-gray-300 bg-white/[0.06] px-2 py-0.5 rounded border border-white/[0.08]">
                      #{idx + 1}
                    </span>
                    <span className="text-xs font-medium text-white flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-gray-400" />
                      {meta.source || 'FSSAI Gazette'}
                    </span>
                    {meta.page && (
                      <span className="text-xs text-gray-400">
                        Page {meta.page}
                      </span>
                    )}
                    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded ${
                      isTable ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                    }`}>
                      {isTable ? <TableIcon className="w-3 h-3" /> : <FileText className="w-3 h-3" />}
                      {meta.chunk_type || (isTable ? 'table' : 'clause')}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded border ${
                      Number(simPct) >= 80 ? 'bg-emerald-500/10 text-[#00D084] border-emerald-500/20' :
                      Number(simPct) >= 70 ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                      'bg-white/[0.06] text-gray-400 border-white/[0.08]'
                    }`}>
                      {simPct}% Cosine Match
                    </span>

                    <button
                      type="button"
                      onClick={() => copyChunk(res.chunk_text, idx)}
                      className="p-1 hover:bg-white/[0.08] text-gray-400 hover:text-white rounded transition-colors text-xs flex items-center gap-1 cursor-pointer"
                      title="Copy chunk text"
                    >
                      {copiedIndex === idx ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#00D084]" />
                          <span className="text-[#00D084] text-[11px]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span className="text-[11px]">Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Result Card Body */}
                <div className="p-4">
                  {meta.section_title && (
                    <div className="text-xs font-semibold text-gray-200 mb-2 pb-1.5 border-b border-white/[0.06]">
                      Section Header: {meta.section_title}
                    </div>
                  )}

                  <pre className="bg-[#0B1120] border border-white/[0.08] rounded-xl p-3.5 text-xs font-mono text-gray-300 leading-relaxed whitespace-pre-wrap overflow-x-auto max-h-72">
                    {res.chunk_text}
                  </pre>
                </div>
              </div>
            );
          })
        ) : !loading ? (
          <div className="enterprise-card p-12 text-center space-y-2 text-gray-400">
            <BookOpen className="w-10 h-10 mx-auto text-gray-500 mb-2" />
            <h3 className="text-sm font-semibold text-gray-200">No Regulations Queried Yet</h3>
            <p className="text-xs text-gray-400 max-w-sm mx-auto">
              Type any query above or select a preset to search through all 2,241 official FSSAI gazette chunks.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
