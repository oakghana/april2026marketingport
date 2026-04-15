-- =====================================================
-- Fix service_certificates.client_id column type mismatch
-- The clients table uses INTEGER ids, but service_certificates expects UUID
-- Solution: Make client_id nullable and use client_name instead
-- Run this in Supabase SQL editor
-- =====================================================

-- Drop the client_id column (it's trying to store integer in UUID field)
ALTER TABLE service_certificates
DROP COLUMN IF EXISTS client_id;

-- Add it back as nullable UUID (not enforced, just for future UUID clients if needed)
ALTER TABLE service_certificates
ADD COLUMN client_id UUID NULL;

-- Add index on client_name for searching
CREATE INDEX IF NOT EXISTS idx_service_certificates_client_name 
ON service_certificates(client_name);

-- Verify the change
SELECT 
  column_name, 
  data_type, 
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'service_certificates' 
  AND column_name = 'client_id';

-- Show current columns
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'service_certificates'
ORDER BY ordinal_position;
