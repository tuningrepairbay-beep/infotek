/*
  # Add User Sessions Table

  1. New Tables
    - `user_sessions`
      - `id` (uuid, primary key) - Unique session identifier
      - `user_id` (uuid, foreign key) - Reference to users table
      - `last_active` (timestamptz) - Last activity timestamp
      - `ip_address` (text, nullable) - User's IP address
      - `user_agent` (text, nullable) - Browser/device information
      - `created_at` (timestamptz) - Session creation time

  2. Security
    - Enable RLS on `user_sessions` table
    - Add policy for admins to view all sessions
    - Add policy for users to view their own sessions

  3. Indexes
    - Add index on user_id for faster queries
    - Add index on last_active for session cleanup
*/

CREATE TABLE IF NOT EXISTS user_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  last_active timestamptz DEFAULT now(),
  ip_address text,
  user_agent text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view all sessions"
  ON user_sessions
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = (SELECT id FROM users WHERE id = auth.uid())
      AND users.is_admin = true
    )
  );

CREATE POLICY "Users can view own sessions"
  ON user_sessions
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT id FROM users WHERE id = auth.uid()));

CREATE POLICY "Users can insert own sessions"
  ON user_sessions
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT id FROM users WHERE id = auth.uid()));

CREATE POLICY "Users can update own sessions"
  ON user_sessions
  FOR UPDATE
  TO authenticated
  USING (user_id = (SELECT id FROM users WHERE id = auth.uid()))
  WITH CHECK (user_id = (SELECT id FROM users WHERE id = auth.uid()));

CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_last_active ON user_sessions(last_active);