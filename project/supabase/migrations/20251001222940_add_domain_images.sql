/*
  # Add Domain Image Support

  1. Schema Changes
    - Add `image_url` column to `domains` table
      - Nullable text field to store image URLs
      - Can be a direct image URL or data URL
    
  2. Security
    - No RLS changes needed - uses existing policies
*/

-- Add image_url column to domains table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'domains' AND column_name = 'image_url'
  ) THEN
    ALTER TABLE domains ADD COLUMN image_url text DEFAULT NULL;
  END IF;
END $$;
