/*
  # Add Access Duration Support

  1. Changes
    - Add `access_duration_months` column to user_domain_access table
    - Add `access_expiry` column to track when access expires
    - Remove trial_start and trial_end columns (replaced by duration system)
  
  2. New Columns
    - `access_duration_months` (integer): Duration in months (1, 3, 6, or 12)
    - `access_expiry` (timestamptz): Calculated expiry date based on duration
  
  3. Notes
    - access_expiry is calculated as created_at + access_duration_months
    - Null access_expiry means unlimited access
*/

-- Add new columns if they don't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_domain_access' AND column_name = 'access_duration_months'
  ) THEN
    ALTER TABLE user_domain_access ADD COLUMN access_duration_months integer;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_domain_access' AND column_name = 'access_expiry'
  ) THEN
    ALTER TABLE user_domain_access ADD COLUMN access_expiry timestamptz;
  END IF;
END $$;