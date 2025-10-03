/*
  # User Management System with Domain Access and Free Trial

  1. New Tables
    - `users`
      - `id` (uuid, primary key): Unique user identifier
      - `username` (text, unique): Username for login (NOT email)
      - `password` (text): Hashed password
      - `is_admin` (boolean): Admin flag
      - `created_at` (timestamptz): Account creation timestamp
      - `updated_at` (timestamptz): Last update timestamp
    
    - `domains`
      - `id` (uuid, primary key): Unique domain identifier
      - `domain_name` (text, unique): Domain name/URL
      - `description` (text): Domain description
      - `created_at` (timestamptz): Domain creation timestamp
    
    - `user_domain_access`
      - `id` (uuid, primary key): Unique access record identifier
      - `user_id` (uuid): Reference to users table
      - `domain_id` (uuid): Reference to domains table
      - `has_access` (boolean): Access permission flag
      - `trial_start` (timestamptz): Free trial start time (nullable)
      - `trial_end` (timestamptz): Free trial end time (nullable)
      - `created_at` (timestamptz): Access record creation timestamp
      - `updated_at` (timestamptz): Last update timestamp

  2. Security
    - Enable RLS on all tables
    - Users can read their own user record
    - Admins can read all users and manage everything
    - Users can view their own domain access
    - Admins can manage all domain access records
    
  3. Important Notes
    - Passwords should be hashed before storage (application layer responsibility)
    - Trial duration is 1 hour from trial_start
    - Admin users have full access to manage users, domains, and access
*/

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text UNIQUE NOT NULL,
  password text NOT NULL,
  is_admin boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create domains table
CREATE TABLE IF NOT EXISTS domains (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  domain_name text UNIQUE NOT NULL,
  description text DEFAULT '',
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
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, domain_id)
);

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_domain_access ENABLE ROW LEVEL SECURITY;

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

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_user_domain_access_user_id ON user_domain_access(user_id);
CREATE INDEX IF NOT EXISTS idx_user_domain_access_domain_id ON user_domain_access(domain_id);
CREATE INDEX IF NOT EXISTS idx_domains_domain_name ON domains(domain_name);