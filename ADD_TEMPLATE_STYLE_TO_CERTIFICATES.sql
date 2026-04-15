-- =====================================================
-- ADD TEMPLATE_STYLE TO CERTIFICATES
-- Adds template_style column to support multiple certificate designs
-- Run this in Supabase SQL editor
-- =====================================================

-- Add template_style column
ALTER TABLE certificates 
  ADD COLUMN IF NOT EXISTS template_style VARCHAR(20) DEFAULT 'classic' 
  CHECK (template_style IN ('classic', 'modern', 'formal'));

-- Create index for common queries
CREATE INDEX IF NOT EXISTS idx_certificates_template_style 
  ON certificates(template_style);

-- Update existing certificates to use classic template
UPDATE certificates 
SET template_style = 'classic' 
WHERE template_style IS NULL;

SELECT '✅ template_style column added to certificates table!' as status;
