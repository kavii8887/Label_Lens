import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured, signInWithEmail, signUpWithEmail, signOutUser } from '../lib/supabase';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [activePortalTab, setActivePortalTab] = useState('consumer'); // 'consumer' | 'officer'

  useEffect(() => {
    async function initAuth() {
      // Clean out any legacy demo user
      localStorage.removeItem('labellens_demo_user');

      // 1. Check real saved user session in localStorage
      const stored = localStorage.getItem('labellens_auth_user');
      if (stored) {
        try {
          setUser(JSON.parse(stored));
        } catch (e) {
          localStorage.removeItem('labellens_auth_user');
        }
      }

      // 2. Check Supabase session if configured
      if (isSupabaseConfigured && supabase) {
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (session) {
            setSession(session);
            setUser(session.user);
            localStorage.setItem('labellens_auth_user', JSON.stringify(session.user));
          }

          const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            if (session) {
              setSession(session);
              setUser(session.user);
              localStorage.setItem('labellens_auth_user', JSON.stringify(session.user));
            }
          });

          setLoading(false);
          return () => subscription.unsubscribe();
        } catch (err) {
          console.warn('Supabase auth initialization:', err);
        }
      }
      setLoading(false);
    }

    initAuth();
  }, []);

  // Determine active role based strictly on actual logged in user
  const rawRole = (user?.user_metadata?.role || '').toLowerCase();
  const isOfficer = !!user && (rawRole === 'officer' || rawRole.includes('auditor') || rawRole.includes('inspector') || rawRole.includes('officer') || rawRole.includes('admin'));
  const isConsumer = !isOfficer;
  const role = isOfficer ? 'officer' : (user ? 'consumer' : 'guest');

  const login = async (email, password) => {
    const res = await signInWithEmail(email, password);
    if (!res.error && res.data?.user) {
      setUser(res.data.user);
      localStorage.setItem('labellens_auth_user', JSON.stringify(res.data.user));
      setAuthModalOpen(false);
    }
    return res;
  };

  const signup = async (email, password, fullName, organization, userRole) => {
    const res = await signUpWithEmail(email, password, fullName, organization, userRole);
    if (!res.error && res.data?.user) {
      setUser(res.data.user);
      localStorage.setItem('labellens_auth_user', JSON.stringify(res.data.user));
      setAuthModalOpen(false);
    }
    return res;
  };

  const logout = async () => {
    await signOutUser();
    localStorage.removeItem('labellens_auth_user');
    localStorage.removeItem('labellens_demo_user');
    setUser(null);
    setSession(null);
  };

  const openAuth = (mode = 'login', portal = 'consumer') => {
    setAuthMode(mode);
    setActivePortalTab(portal);
    setAuthModalOpen(true);
  };

  const value = {
    user,
    session,
    role,
    isOfficer,
    isConsumer,
    loading,
    isSupabaseConfigured,
    authModalOpen,
    authMode,
    activePortalTab,
    setActivePortalTab,
    setAuthModalOpen,
    setAuthMode,
    openAuth,
    login,
    signup,
    logout
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
