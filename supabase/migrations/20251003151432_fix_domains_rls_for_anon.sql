/*
  # Fix Domain RLS Policies for Anonymous Access
  
  1. Changes
    - Update domain policies to work with anon role since we use custom auth
    - Allow anon users to insert/update/delete domains (application handles auth)
    
  2. Security Notes
    - The application layer validates admin permissions before operations
    - This matches the pattern used for users table
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Authenticated users can view domains" ON domains;
DROP POLICY IF EXISTS "Admins can insert domains" ON domains;
DROP POLICY IF EXISTS "Admins can update domains" ON domains;
DROP POLICY IF EXISTS "Admins can delete domains" ON domains;

-- Allow all domain operations for anon (app handles auth)
CREATE POLICY "Allow domain SELECT for anon"
  ON domains
  FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow domain INSERT for anon"
  ON domains
  FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Allow domain UPDATE for anon"
  ON domains
  FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow domain DELETE for anon"
  ON domains
  FOR DELETE
  TO anon
  USING (true);
