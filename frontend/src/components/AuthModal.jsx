import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  X, Lock, Mail, User, ShieldCheck, Shield, CheckCircle, 
  AlertCircle, Building
} from 'lucide-react';

export default function AuthModal() {
  const { 
    authModalOpen, setAuthModalOpen, 
    authMode, setAuthMode, 
    activePortalTab, setActivePortalTab,
    login, signup 
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!authModalOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    const assignedRole = activePortalTab === 'officer' ? 'officer' : 'consumer';
    const org = organization.trim() || (activePortalTab === 'officer' ? 'Food Safety Regulatory Cell' : 'Citizen Consumer');

    try {
      if (authMode === 'login') {
        const res = await login(email, password);
        if (res.error) {
          setErrorMsg(res.error.message || 'Invalid email or password.');
        } else {
          setSuccessMsg('Signed in successfully!');
        }
      } else {
        if (!fullName.trim()) {
          setErrorMsg('Please enter your full name.');
          setLoading(false);
          return;
        }
        const res = await signup(email, password, fullName, org, assignedRole);
        if (res.error) {
          setErrorMsg(res.error.message || 'Registration failed.');
        } else {
          setSuccessMsg('Account created successfully!');
        }
      }
    } catch (err) {
      setErrorMsg(err.message || 'An authentication error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-md">
      <div className="app-card max-w-md w-full p-6 sm:p-7 space-y-5 shadow-2xl border border-slate-200 dark:border-white/[0.1] relative">
        
        {/* Close Button */}
        <button
          onClick={() => { setAuthModalOpen(false); setErrorMsg(''); setSuccessMsg(''); }}
          className="absolute right-4 top-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:text-gray-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Brand & Portal Header */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2.5">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold border ${
              activePortalTab === 'officer' 
                ? 'bg-amber-500/10 text-amber-600 border-amber-500/30' 
                : 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
            }`}>
              {activePortalTab === 'officer' ? <Shield className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
            </div>
            <div>
              <span className="font-bold text-base tracking-tight text-slate-900 dark:text-white block leading-tight">
                LabelLens
              </span>
              <span className="text-[11px] text-slate-500 dark:text-gray-400">
                {activePortalTab === 'officer' ? 'Food Safety Officer Portal (Admin)' : 'Consumer Verification Portal'}
              </span>
            </div>
          </div>

          {/* Two Clean Tabs: Consumer vs Officer */}
          <div className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-black/30 rounded-xl text-xs font-semibold border border-slate-200 dark:border-white/[0.06]">
            <button
              type="button"
              onClick={() => { setActivePortalTab('consumer'); setErrorMsg(''); setSuccessMsg(''); }}
              className={`py-2 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activePortalTab === 'consumer'
                  ? 'bg-white dark:bg-[#1E293B] text-emerald-600 dark:text-emerald-400 shadow-sm font-bold'
                  : 'text-slate-500 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Consumer</span>
            </button>
            <button
              type="button"
              onClick={() => { setActivePortalTab('officer'); setErrorMsg(''); setSuccessMsg(''); }}
              className={`py-2 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activePortalTab === 'officer'
                  ? 'bg-amber-600 text-white shadow-sm font-bold'
                  : 'text-slate-500 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Officer (Admin)</span>
            </button>
          </div>
        </div>

        {/* Notifications */}
        {errorMsg && (
          <div className="p-2.5 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/30 rounded-lg text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/30 rounded-lg text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Clean Login / Register Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          {authMode === 'signup' && (
            <>
              <div>
                <label className="block text-slate-700 dark:text-gray-300 font-medium mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400 dark:text-gray-400" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {activePortalTab === 'officer' && (
                <div>
                  <label className="block text-slate-700 dark:text-gray-300 font-medium mb-1">
                    Regulatory Department / Jurisdiction
                  </label>
                  <div className="relative">
                    <Building className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400 dark:text-gray-400" />
                    <input
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="e.g. Food Safety Authority, District Enforcement"
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                </div>
              )}
            </>
          )}

          <div>
            <label className="block text-slate-700 dark:text-gray-300 font-medium mb-1">
              Email Address *
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400 dark:text-gray-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-700 dark:text-gray-300 font-medium mb-1">
              Password *
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400 dark:text-gray-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-2.5 text-white font-bold rounded-lg text-xs transition-colors shadow-sm cursor-pointer mt-1 ${
              activePortalTab === 'officer'
                ? 'bg-amber-600 hover:bg-amber-700'
                : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            {loading 
              ? 'Authenticating...' 
              : (authMode === 'login' 
                  ? (activePortalTab === 'officer' ? 'Sign In as Officer (Admin)' : 'Sign In as Consumer') 
                  : (activePortalTab === 'officer' ? 'Register Officer Account' : 'Create Consumer Account'))}
          </button>
        </form>

        {/* Toggle Mode */}
        <div className="pt-1 text-center text-xs text-slate-500 dark:text-gray-400 border-t border-slate-100 dark:border-white/[0.06]">
          {authMode === 'login' ? (
            <span>
              Don't have an account yet?{' '}
              <button
                type="button"
                onClick={() => { setAuthMode('signup'); setErrorMsg(''); setSuccessMsg(''); }}
                className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline cursor-pointer"
              >
                Create Account
              </button>
            </span>
          ) : (
            <span>
              Already registered?{' '}
              <button
                type="button"
                onClick={() => { setAuthMode('login'); setErrorMsg(''); setSuccessMsg(''); }}
                className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline cursor-pointer"
              >
                Sign In
              </button>
            </span>
          )}
        </div>

      </div>
    </div>
  );
}
