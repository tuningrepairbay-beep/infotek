/*
  # Add User Block Status

  1. Changes
    - Add `is_blocked` column to users table (boolean, default false)
    - Users can be blocked/unblocked by administrators
    - Blocked users cannot log in

  2. Notes
    - Default is false (not blocked)
    - This allows granular access control beyond just deleting users
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'is_blocked'
  ) THEN
    ALTER TABLE users ADD COLUMN is_blocked boolean DEFAULT false NOT NULL;
  END IF;
END $$;