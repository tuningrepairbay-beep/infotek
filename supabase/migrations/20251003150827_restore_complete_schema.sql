/*
  # Restore Complete User Management System

  1. New Tables
    - `users` - User accounts with admin flags and expiry tracking
    - `domains` - Available domains/services
    - `user_domain_access` - Maps users to domains with access control
    - `user_sessions` - Active user sessions with device tracking

  2. Security
    - Enable RLS on all tables
    - Custom authentication using app.current_user_id context
    - Granular policies for users, admins, and super admins

  3. Features
    - Trial account management
    - Account-level expiry dates
    - User blocking/unblocking
    - Session tracking with device fingerprints
    - Creator tracking for audit trails
*/

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text UNIQUE NOT NULL,
  password text NOT NULL,
  is_admin boolean DEFAULT false,
  is_super_admin boolean DEFAULT false,
  is_blocked boolean DEFAULT false NOT NULL,
  created_by uuid,
  account_expiry timestamptz,
  account_duration_months integer,
  trial_expires_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Add foreign key for created_by after table creation
ALTER TABLE users ADD CONSTRAINT users_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;

-- Create domains table
CREATE TABLE IF NOT EXISTS domains (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  domain_name text UNIQUE NOT NULL,
  display_name text,
  description text DEFAULT '',
  image_url text,
  created_at timestamptz DEFAULT now()
);

-- Create user_domain_access table
CREATE TABLE IF NOT EXISTS user_domain_access (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  domain_id uuid NOT NULL REFERENCES domains(id) ON DELETE CASCADE,
  has_access boolean DEFAULT false,
  trial_start timestamptz,
  trial_end timestamptz,
  access_duration_months integer,
  access_expiry timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, domain_id)
);

-- Create user_sessions table
CREATE TABLE IF NOT EXISTS user_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_fingerprint text,
  last_active timestamptz DEFAULT now(),
  ip_address text,
  user_agent text,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_domain_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users table
CREATE POLICY "Users can read own data"
  ON users FOR SELECT
  TO authenticated
  USING (id = (current_setting('app.current_user_id', true))::uuid OR 
         (SELECT is_admin FROM users WHERE id = (current_setting('app.current_user_id', true))::uuid));

CREATE POLICY "Admins can insert users"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT is_admin FROM users WHERE id = (current_setting('app.current_user_id', true))::uuid));

CREATE POLICY "Admins can update users"
  ON users FOR UPDATE
  TO authenticated
  USING ((SELECT is_admin FROM users WHERE id = (current_setting('app.current_user_id', true))::uuid))
  WITH CHECK ((SELECT is_admin FROM users WHERE id = (current_setting('app.current_user_id', true))::uuid));

CREATE POLICY "Admins can delete users"
  ON users FOR DELETE
  TO authenticated
  USING ((SELECT is_admin FROM users WHERE id = (current_setting('app.current_user_id', true))::uuid));

-- RLS Policies for domains table
CREATE POLICY "Authenticated users can view domains"
  ON domains FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert domains"
  ON domains FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT is_admin FROM users WHERE id = (current_setting('app.current_user_id', true))::uuid));

CREATE POLICY "Admins can update domains"
  ON domains FOR UPDATE
  TO authenticated
  USING ((SELECT is_admin FROM users WHERE id = (current_setting('app.current_user_id', true))::uuid))
  WITH CHECK ((SELECT is_admin FROM users WHERE id = (current_setting('app.current_user_id', true))::uuid));

CREATE POLICY "Admins can delete domains"
  ON domains FOR DELETE
  TO authenticated
  USING ((SELECT is_admin FROM users WHERE id = (current_setting('app.current_user_id', true))::uuid));

-- RLS Policies for user_domain_access table
CREATE POLICY "Users can view own access"
  ON user_domain_access FOR SELECT
  TO authenticated
  USING (user_id = (current_setting('app.current_user_id', true))::uuid OR 
         (SELECT is_admin FROM users WHERE id = (current_setting('app.current_user_id', true))::uuid));

CREATE POLICY "Admins can insert access"
  ON user_domain_access FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT is_admin FROM users WHERE id = (current_setting('app.current_user_id', true))::uuid));

CREATE POLICY "Admins can update access"
  ON user_domain_access FOR UPDATE
  TO authenticated
  USING ((SELECT is_admin FROM users WHERE id = (current_setting('app.current_user_id', true))::uuid))
  WITH CHECK ((SELECT is_admin FROM users WHERE id = (current_setting('app.current_user_id', true))::uuid));

CREATE POLICY "Admins can delete access"
  ON user_domain_access FOR DELETE
  TO authenticated
  USING ((SELECT is_admin FROM users WHERE id = (current_setting('app.current_user_id', true))::uuid));

-- RLS Policies for user_sessions table
CREATE POLICY "Admins can view all sessions"
  ON user_sessions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (current_setting('app.current_user_id', true))::uuid
      AND users.is_admin = true
    )
  );

CREATE POLICY "Users can view own sessions"
  ON user_sessions FOR SELECT
  TO authenticated
  USING (user_id = (current_setting('app.current_user_id', true))::uuid);

CREATE POLICY "Users can insert own sessions"
  ON user_sessions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (current_setting('app.current_user_id', true))::uuid);

CREATE POLICY "Users can update own sessions"
  ON user_sessions FOR UPDATE
  TO authenticated
  USING (user_id = (current_setting('app.current_user_id', true))::uuid)
  WITH CHECK (user_id = (current_setting('app.current_user_id', true))::uuid);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_user_domain_access_user_id ON user_domain_access(user_id);
CREATE INDEX IF NOT EXISTS idx_user_domain_access_domain_id ON user_domain_access(domain_id);
CREATE INDEX IF NOT EXISTS idx_domains_domain_name ON domains(domain_name);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_last_active ON user_sessions(last_active);
CREATE INDEX IF NOT EXISTS idx_user_sessions_device_fingerprint ON user_sessions(device_fingerprint);

-- Create set_user_context function
CREATE OR REPLACE FUNCTION set_user_context(user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  PERFORM set_config('app.current_user_id', user_id::text, false);
END;
$$;

-- Create function to check and block expired trial accounts
CREATE OR REPLACE FUNCTION check_and_block_expired_trials()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE users
  SET is_blocked = true
  WHERE trial_expires_at IS NOT NULL
    AND trial_expires_at < NOW()
    AND is_blocked = false;
END;
$$;

-- Create a trigger function that runs on user validation
CREATE OR REPLACE FUNCTION validate_trial_status()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  -- Check if trial has expired
  IF NEW.trial_expires_at IS NOT NULL AND NEW.trial_expires_at < NOW() THEN
    NEW.is_blocked := true;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger to validate trial status on any user update
DROP TRIGGER IF EXISTS validate_trial_on_update ON users;
CREATE TRIGGER validate_trial_on_update
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION validate_trial_status();
