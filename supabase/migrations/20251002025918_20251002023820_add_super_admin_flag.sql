/*
  # Add Super Admin Flag
  
  1. Changes
    - Add `is_super_admin` column to users table to distinguish the main admin
  
  2. Notes
    - Only super admins can manage domains
    - Regular admins can only manage users
    - The first admin will need to be manually set as super admin
*/

ALTER TABLE users ADD COLUMN IF NOT EXISTS is_super_admin boolean DEFAULT false;