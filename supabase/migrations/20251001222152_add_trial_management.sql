/*
  # Add Trial Management System

  1. Schema Changes
    - Add `trial_expires_at` column to `users` table
      - Nullable timestamp field
      - When set, user account becomes a trial account
      - When null, user has no trial restrictions
    
  2. Functionality
    - Admins can set a trial expiration time when creating/editing users
    - System automatically blocks users when trial expires
    - Uses existing `is_blocked` field for enforcement

  3. Security
    - No RLS changes needed - uses existing policies
*/

-- Add trial_expires_at column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'trial_expires_at'
  ) THEN
    ALTER TABLE users ADD COLUMN trial_expires_at timestamptz DEFAULT NULL;
  END IF;
END $$;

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
