-- Add managing_director_signature_url column to service_certificates table
-- This column stores the URL to the uploaded Managing Director signature image

ALTER TABLE service_certificates 
ADD COLUMN IF NOT EXISTS managing_director_signature_url TEXT;

-- Add comment to document the column
COMMENT ON COLUMN service_certificates.managing_director_signature_url 
IS 'URL to uploaded Managing Director signature image for certificate signing';
