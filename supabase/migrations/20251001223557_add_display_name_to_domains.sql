/*
  # Add Display Name to Domains

  1. Schema Changes
    - Add `display_name` column to `domains` table
      - Text field for customer-facing domain name
      - Nullable initially, can be filled in later
    
  2. Security
    - No RLS changes needed - uses existing policies
*/

-- Add display_name column to domains table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'domains' AND column_name = 'display_name'
  ) THEN
    ALTER TABLE domains ADD COLUMN display_name text DEFAULT NULL;
  END IF;
END $$;
