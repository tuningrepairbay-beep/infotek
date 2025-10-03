/*
  # Add Creator Tracking to Users

  1. Changes
    - Add `created_by` column to users table (references users.id)
    - Tracks which admin created each user
    - Nullable for existing users and self-created accounts

  2. Notes
    - Foreign key relationship to users table
    - Allows tracking user creation history
    - NULL value indicates system-created or legacy user
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'created_by'
  ) THEN
    ALTER TABLE users ADD COLUMN created_by uuid REFERENCES users(id) ON DELETE SET NULL;
  END IF;
END $$;