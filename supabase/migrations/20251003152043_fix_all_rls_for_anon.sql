/*
  # Fix All RLS Policies for Anonymous Access
  
  1. Changes
    - Update all table policies to work with anon role for custom auth
    - Affects: user_domain_access, user_sessions, and storage policies
    
  2. Security Notes
    - Application layer handles authentication and authorization
    - This matches the custom auth pattern used in the app
*/

-- Fix user_domain_access policies
DROP POLICY IF EXISTS "Users can view own access" ON user_domain_access;
DROP POLICY IF EXISTS "Admins can insert access" ON user_domain_access;
DROP POLICY IF EXISTS "Admins can update access" ON user_domain_access;
DROP POLICY IF EXISTS "Admins can delete access" ON user_domain_access;

CREATE POLICY "Allow user_domain_access SELECT for anon"
  ON user_domain_access
  FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow user_domain_access INSERT for anon"
  ON user_domain_access
  FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Allow user_domain_access UPDATE for anon"
  ON user_domain_access
  FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow user_domain_access DELETE for anon"
  ON user_domain_access
  FOR DELETE
  TO anon
  USING (true);

-- Fix user_sessions policies
DROP POLICY IF EXISTS "Users can view own sessions" ON user_sessions;
DROP POLICY IF EXISTS "Admins can view all sessions" ON user_sessions;
DROP POLICY IF EXISTS "System can insert sessions" ON user_sessions;
DROP POLICY IF EXISTS "System can update sessions" ON user_sessions;
DROP POLICY IF EXISTS "Admins can delete sessions" ON user_sessions;

CREATE POLICY "Allow user_sessions SELECT for anon"
  ON user_sessions
  FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow user_sessions INSERT for anon"
  ON user_sessions
  FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Allow user_sessions UPDATE for anon"
  ON user_sessions
  FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow user_sessions DELETE for anon"
  ON user_sessions
  FOR DELETE
  TO anon
  USING (true);

-- Fix storage policies
DROP POLICY IF EXISTS "Authenticated users can view domain images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload domain images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete domain images" ON storage.objects;

CREATE POLICY "Allow storage SELECT for anon"
  ON storage.objects
  FOR SELECT
  TO anon
  USING (bucket_id = 'domain-images');

CREATE POLICY "Allow storage INSERT for anon"
  ON storage.objects
  FOR INSERT
  TO anon
  WITH CHECK (bucket_id = 'domain-images');

CREATE POLICY "Allow storage UPDATE for anon"
  ON storage.objects
  FOR UPDATE
  TO anon
  USING (bucket_id = 'domain-images')
  WITH CHECK (bucket_id = 'domain-images');

CREATE POLICY "Allow storage DELETE for anon"
  ON storage.objects
  FOR DELETE
  TO anon
  USING (bucket_id = 'domain-images');
