import { createClient } from '@supabase/supabase-js';

// Retrieve credentials from environment
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Verify configuration validity
export const isSupabaseConfigured = Boolean(
  SUPABASE_URL && 
  SUPABASE_ANON_KEY && 
  SUPABASE_URL.startsWith('https://') &&
  SUPABASE_ANON_KEY.length > 20
);

// Instantiate Supabase client safely
export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;

// Local registered accounts helper
function getLocalUsers() {
  try {
    return JSON.parse(localStorage.getItem('labellens_registered_users') || '{}');
  } catch {
    return {};
  }
}

function saveLocalUser(userData) {
  const users = getLocalUsers();
  users[userData.email.toLowerCase()] = userData;
  localStorage.setItem('labellens_registered_users', JSON.stringify(users));
}

/**
 * Register a new user with real credentials
 */
export async function signUpWithEmail(email, password, fullName = '', organization = '', userRole = 'consumer') {
  const normalizedRole = userRole.toLowerCase().includes('officer') ? 'officer' : 'consumer';
  const displayName = fullName.trim() || email.split('@')[0];
  const cleanEmail = email.trim().toLowerCase();

  // 1. Try Supabase registration
  if (supabase) {
    try {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: displayName,
            organization: organization.trim(),
            role: normalizedRole
          }
        }
      });

      if (!error && data?.user) {
        const authedUser = {
          ...data.user,
          user_metadata: {
            ...data.user.user_metadata,
            full_name: displayName,
            organization: organization.trim(),
            role: normalizedRole
          }
        };
        saveLocalUser({
          id: data.user.id,
          email: cleanEmail,
          password,
          full_name: displayName,
          organization: organization.trim(),
          role: normalizedRole
        });
        localStorage.setItem('labellens_auth_user', JSON.stringify(authedUser));
        return { data: { user: authedUser }, error: null };
      }
    } catch (err) {
      console.warn('Supabase signup notice:', err);
    }
  }

  // 2. Real local registration store
  const newUserId = 'usr_' + Date.now().toString(36);
  const newUser = {
    id: newUserId,
    email: cleanEmail,
    password,
    user_metadata: {
      full_name: displayName,
      organization: organization.trim() || (normalizedRole === 'officer' ? 'FSSAI Regulatory Cell' : 'Citizen Consumer'),
      role: normalizedRole
    }
  };

  saveLocalUser({
    id: newUserId,
    email: cleanEmail,
    password,
    full_name: displayName,
    organization: organization.trim() || (normalizedRole === 'officer' ? 'FSSAI Regulatory Cell' : 'Citizen Consumer'),
    role: normalizedRole
  });

  localStorage.setItem('labellens_auth_user', JSON.stringify(newUser));
  return { data: { user: newUser }, error: null };
}

/**
 * Sign in an existing registered user
 */
export async function signInWithEmail(email, password, roleHint = 'consumer') {
  const cleanEmail = email.trim().toLowerCase();
  const normalizedRole = roleHint.toLowerCase().includes('officer') ? 'officer' : 'consumer';

  // 1. Try Supabase sign in
  if (supabase) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password
      });

      if (!error && data?.user) {
        const authedUser = {
          ...data.user,
          user_metadata: {
            ...data.user.user_metadata,
            full_name: data.user.user_metadata?.full_name || cleanEmail.split('@')[0],
            role: data.user.user_metadata?.role || normalizedRole
          }
        };
        localStorage.setItem('labellens_auth_user', JSON.stringify(authedUser));
        return { data: { user: authedUser }, error: null };
      }
    } catch (err) {
      console.warn('Supabase signin notice:', err);
    }
  }

  // 2. Check local registered accounts
  const localUsers = getLocalUsers();
  const existing = localUsers[cleanEmail];

  if (existing) {
    if (existing.password === password) {
      const authedUser = {
        id: existing.id || 'usr_' + Date.now().toString(36),
        email: existing.email,
        user_metadata: {
          full_name: existing.full_name || existing.email.split('@')[0],
          organization: existing.organization || '',
          role: existing.role || normalizedRole
        }
      };
      localStorage.setItem('labellens_auth_user', JSON.stringify(authedUser));
      return { data: { user: authedUser }, error: null };
    } else {
      return { data: { user: null }, error: { message: 'Incorrect password for this account.' } };
    }
  }

  // If user has not registered yet, require them to create an account
  return { 
    data: { user: null }, 
    error: { message: 'Account not found. Please click "Create Account" below to register.' } 
  };
}

/**
 * Sign out user
 */
export async function signOutUser() {
  localStorage.removeItem('labellens_auth_user');
  localStorage.removeItem('labellens_demo_user');
  if (supabase) {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn('Supabase signout notice:', err);
    }
  }
  return { error: null };
}

/**
 * Sync audit record to Supabase audits table
 */
export async function syncAuditToSupabase(auditData, userId = null) {
  if (!supabase) return { data: null, error: null };

  try {
    const payload = {
      user_id: userId,
      product_name: auditData.parsed_label?.product_information?.product_name || 'Packaged Product',
      brand: auditData.parsed_label?.product_information?.brand_name || '',
      compliance_score: auditData.compliance_result?.score || 0,
      compliance_status: auditData.compliance_result?.status || 'Unknown',
      health_score: auditData.health_report?.health_score || 0,
      hazard_tier: auditData.health_report?.hazard_tier || 'Low Risk',
      violations_count: auditData.compliance_result?.violations?.length || 0,
      parsed_json: auditData.parsed_label || {},
      compliance_json: auditData.compliance_result || {},
      health_json: auditData.health_report || {}
    };

    const { data, error } = await supabase.from('audits').insert([payload]).select();
    if (error) throw error;
    return { data, error: null };
  } catch (err) {
    console.warn('Supabase audit sync notice:', err.message);
    return { data: null, error: err };
  }
}

/**
 * Sync complaint record to Supabase complaints table
 */
export async function syncComplaintToSupabase(complaintObj, auditId = null, userId = null) {
  if (!supabase) return { data: null, error: null };

  try {
    const payload = {
      user_id: userId,
      complaint_id: complaintObj.complaint_id,
      product_name: complaintObj.product_details?.product_name || 'Packaged Food',
      brand: complaintObj.product_details?.brand || '',
      shop_name: complaintObj.shop_name || '',
      location_address: complaintObj.location_address || '',
      map_link: complaintObj.map_link || '',
      status: complaintObj.status || 'Under Active Investigation',
      severity_level: complaintObj.severity_level || 'Medium Priority',
      complaint_json: complaintObj
    };

    const { data, error } = await supabase.from('complaints').insert([payload]).select();
    if (error) throw error;
    return { data, error: null };
  } catch (err) {
    console.warn('Supabase complaint sync notice:', err.message);
    return { data: null, error: err };
  }
}
