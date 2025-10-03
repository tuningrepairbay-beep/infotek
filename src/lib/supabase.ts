import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface User {
  id: string;
  username: string;
  password: string;
  is_admin: boolean;
  is_super_admin: boolean;
  is_blocked: boolean;
  created_at: string;
  updated_at: string;
  account_duration_months?: number;
  account_expiry?: string;
  created_by?: string;
  trial_expires_at?: string;
}

export interface Domain {
  id: string;
  domain_name: string;
  display_name?: string;
  description: string;
  created_at: string;
  image_url?: string;
}

export interface UserDomainAccess {
  id: string;
  user_id: string;
  domain_id: string;
  has_access: boolean;
  trial_start: string | null;
  trial_end: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserSession {
  id: string;
  user_id: string;
  last_active: string;
  ip_address: string | null;
  user_agent: string | null;
  device_fingerprint: string | null;
  created_at: string;
}
