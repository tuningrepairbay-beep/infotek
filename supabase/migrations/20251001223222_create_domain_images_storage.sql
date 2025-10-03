/*
  # Create Storage Bucket for Domain Images

  1. Storage Setup
    - Create a public storage bucket named 'domain-images'
    - Set up RLS policies to allow authenticated admins to upload
    - Allow public read access for all users
    
  2. Security
    - Only authenticated users can upload
    - Everyone can view images
*/

-- Create storage bucket for domain images
INSERT INTO storage.buckets (id, name, public)
VALUES ('domain-images', 'domain-images', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload images
CREATE POLICY "Authenticated users can upload domain images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'domain-images');

-- Allow authenticated users to update their uploads
CREATE POLICY "Authenticated users can update domain images"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'domain-images');

-- Allow authenticated users to delete domain images
CREATE POLICY "Authenticated users can delete domain images"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'domain-images');

-- Allow public read access to domain images
CREATE POLICY "Public can view domain images"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'domain-images');
