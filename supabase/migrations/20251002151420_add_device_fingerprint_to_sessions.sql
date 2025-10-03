/*
  # Add Device Fingerprint to User Sessions

  1. Changes
    - Add `device_fingerprint` column to `user_sessions` table
    - Add index on device_fingerprint for faster lookups
    
  2. Purpose
    - Track unique device identifiers for each session
    - Enable detection of multiple simultaneous sessions from different devices
    - Support enforcement of single-session-per-account policy
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_sessions' AND column_name = 'device_fingerprint'
  ) THEN
    ALTER TABLE user_sessions ADD COLUMN device_fingerprint text;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_user_sessions_device_fingerprint 
  ON user_sessions(device_fingerprint);
