/*
  # Fix Storage Policies for Custom Auth

  1. Changes
    - Drop existing policies that use authenticated role
    - Create new policies that allow all operations
    - Since we use custom auth, we manage access at application level
    
  2. Security
    - Bucket is public for reads
    - All users can upload (controlled by application logic)
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Authenticated users can upload domain images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update domain images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete domain images" ON storage.objects;
DROP POLICY IF EXISTS "Public can view domain images" ON storage.objects;

-- Allow anyone to upload images (controlled by application)
CREATE POLICY "Allow uploads to domain-images"
ON storage.objects
FOR INSERT
TO public
WITH CHECK (bucket_id = 'domain-images');

-- Allow anyone to update images (controlled by application)
CREATE POLICY "Allow updates to domain-images"
ON storage.objects
FOR UPDATE
TO public
USING (bucket_id = 'domain-images');

-- Allow anyone to delete images (controlled by application)
CREATE POLICY "Allow deletes from domain-images"
ON storage.objects
FOR DELETE
TO public
USING (bucket_id = 'domain-images');

-- Allow public read access to domain images
CREATE POLICY "Allow public reads from domain-images"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'domain-images');
