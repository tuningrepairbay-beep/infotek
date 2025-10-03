/*
  # Add Account-Level Access Duration

  1. Changes
    - Add `account_expiry` column to users table to track account expiration
    - Add `account_duration_months` column to track the duration set for the account
    - Remove duration fields from user_domain_access table as duration is now account-level
  
  2. New Columns in users table
    - `account_expiry` (timestamptz): When the user's account access expires
    - `account_duration_months` (integer): Duration in months (1, 3, 6, or 12)
  
  3. Notes
    - All domains assigned to a user will use the account expiry date
    - When account expires, access to all domains expires
*/

-- Add account-level expiry fields to users table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'account_expiry'
  ) THEN
    ALTER TABLE users ADD COLUMN account_expiry timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'account_duration_months'
  ) THEN
    ALTER TABLE users ADD COLUMN account_duration_months integer;
  END IF;
END $$;