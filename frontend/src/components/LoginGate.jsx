import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  ShieldCheck, Shield, User, Lock, Mail, Building, 
  AlertCircle, CheckCircle, ArrowRight
} from 'lucide-react';

export default function LoginGate() {
  const { login, signup, activePortalTab, setActivePortalTab } = useAuth();

  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const isOfficer = activePortalTab === 'officer';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    const assignedRole = isOfficer ? 'officer' : 'consumer';
    const org = organization.trim() || (isOfficer ? 'Food Safety Regulatory Cell' : 'Citizen Consumer');

    try {
      if (mode === 'login') {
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
    <div className="min-h-screen bg-slate-50 dark:bg-[#08172B] text-slate-900 dark:text-gray-100 flex flex-col justify-center items-center p-4 sm:p-6 transition-colors font-sans">
      
      {/* Container */}
      <div className="w-full max-w-md space-y-6">
        
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shadow-sm mb-1">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            LabelLens
          </h1>
          <p className="text-sm text-slate-600 dark:text-gray-400 max-w-xs mx-auto">
            Food Label Compliance & Consumer Safety Platform
          </p>
        </div>

        {/* Portal Selection Card */}
        <div className="app-card p-6 sm:p-8 space-y-6 shadow-xl border border-slate-200 dark:border-white/[0.08]">
          
          {/* Consumer vs Officer Tabs */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400">
              Select Your Portal
            </label>
            <div className="grid grid-cols-2 p-1.5 bg-slate-100 dark:bg-black/30 rounded-xl text-sm font-semibold border border-slate-200 dark:border-white/[0.06]">
              <button
                type="button"
                onClick={() => { setActivePortalTab('consumer'); setErrorMsg(''); setSuccessMsg(''); }}
                className={`py-2.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  !isOfficer
                    ? 'bg-white dark:bg-[#1E293B] text-emerald-600 dark:text-emerald-400 shadow-sm font-bold'
                    : 'text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <User className="w-4 h-4" />
                <span>Consumer</span>
              </button>
              <button
                type="button"
                onClick={() => { setActivePortalTab('officer'); setErrorMsg(''); setSuccessMsg(''); }}
                className={`py-2.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  isOfficer
                    ? 'bg-orange-600 text-white shadow-sm font-bold'
                    : 'text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Shield className="w-4 h-4" />
                <span>Officer (Admin)</span>
              </button>
            </div>
          </div>

          {/* Form Header */}
          <div className="border-t border-slate-100 dark:border-white/[0.06] pt-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {isOfficer
                ? (mode === 'login' ? 'Food Safety Officer Sign In' : 'Register Officer Account')
                : (mode === 'login' ? 'Consumer Sign In' : 'Create Consumer Account')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">
              {isOfficer
                ? 'Sign in to access citizen complaints and enforcement dockets.'
                : 'Sign in to scan food labels, view your history, and file complaints.'}
            </p>
          </div>

          {/* Alerts */}
          {errorMsg && (
            <div className="p-3 bg-orange-50 dark:bg-orange-950/60 border border-orange-200 dark:border-orange-500/30 rounded-xl text-xs sm:text-sm text-orange-800 dark:text-orange-300 flex items-center gap-2.5 animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 shrink-0 text-orange-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/30 rounded-xl text-xs sm:text-sm text-emerald-800 dark:text-emerald-300 flex items-center gap-2.5 animate-in fade-in duration-150">
              <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-gray-300 mb-1.5">
                    Full Legal Name *
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                    />
                  </div>
                </div>

                {isOfficer && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-gray-300 mb-1.5">
                      Regulatory Department / Jurisdiction
                    </label>
                    <div className="relative">
                      <Building className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        placeholder="e.g. Food Safety Authority, District Enforcement"
                        className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-gray-300 mb-1.5">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-gray-300 mb-1.5">
                Password *
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-white/[0.08] rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3 px-4 rounded-xl text-sm font-bold text-white shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 mt-2 ${
                isOfficer
                  ? 'bg-orange-600 hover:bg-orange-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              <span>
                {loading 
                  ? 'Verifying...' 
                  : (mode === 'login' 
                      ? (isOfficer ? 'Sign In as Officer' : 'Sign In to LabelLens') 
                      : (isOfficer ? 'Register Officer' : 'Create Account & Enter'))}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Toggle Login vs Signup */}
          <div className="pt-3 text-center text-xs sm:text-sm text-slate-500 dark:text-gray-400 border-t border-slate-100 dark:border-white/[0.06]">
            {mode === 'login' ? (
              <span>
                Don't have an account yet?{' '}
                <button
                  type="button"
                  onClick={() => { setMode('signup'); setErrorMsg(''); setSuccessMsg(''); }}
                  className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline cursor-pointer ml-1"
                >
                  Create Account
                </button>
              </span>
            ) : (
              <span>
                Already registered?{' '}
                <button
                  type="button"
                  onClick={() => { setMode('login'); setErrorMsg(''); setSuccessMsg(''); }}
                  className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline cursor-pointer ml-1"
                >
                  Sign In
                </button>
              </span>
            )}
          </div>

        </div>

        {/* Minimal Footer */}
        <p className="text-center text-xs text-slate-400 dark:text-gray-500">
          Official FSSAI Food Safety Standards & Regulatory Compliance
        </p>

      </div>
    </div>
  );
}

