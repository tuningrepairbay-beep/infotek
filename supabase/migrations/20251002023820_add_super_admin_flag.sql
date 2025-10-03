/*
  # Add Super Admin Flag
  
  1. Changes
    - Add `is_super_admin` column to users table to distinguish the main admin
    - Set the first admin user as super admin
  
  2. Notes
    - Only super admins can manage domains
    - Regular admins can only manage users
*/

ALTER TABLE users ADD COLUMN IF NOT EXISTS is_super_admin boolean DEFAULT false;

-- Set the first admin as super admin
UPDATE users 
SET is_super_admin = true 
WHERE id = '463dbdcb-a71d-4a01-b5a4-519be253c83e';