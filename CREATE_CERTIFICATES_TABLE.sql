-- Create certificates table for Head Office Marketing
-- Tracks certificates generated from approved estimates
-- 
-- Head Office Marketing Roles & Workflow:
-- 1. marketing-staff-ho: Head Office Marketing Staff
--    - Creates DRAFT estimates and certificates
--    - Can apply discount/commission up to 10% (normal threshold)
--    - Generates final JCR estimates after approval
--    - Submits to Accounts module
-- 
-- 2. marketing-head: Head Office Marketing Head
--    - Approves draft estimates from Marketing Staff
--    - Can create and manage all certificates
--    - Final approval authority
--    - Can approve discount > 10% (above normal threshold)
--    - Can approve commission > 10% (above normal threshold)

CREATE TABLE IF NOT EXISTS certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  certificate_number VARCHAR(50) UNIQUE NOT NULL,
  estimate_id UUID NOT NULL REFERENCES estimates_table(id) ON DELETE CASCADE,
  
  -- Certificate details
  issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
  expiry_date DATE NOT NULL,
  client_name VARCHAR(255) NOT NULL,
  location VARCHAR(500),
  gps_coordinates VARCHAR(100),
  house_number VARCHAR(100),
  
  -- Services covered
  services_description TEXT,
  job_types JSONB DEFAULT '[]'::jsonb,
  
  -- Authorization
  managing_director_signature_url TEXT,
  authorized_by UUID REFERENCES user_profiles(id),
  authorized_at TIMESTAMPTZ,
  
  -- Status tracking
  status VARCHAR(50) DEFAULT 'draft' CHECK (status IN ('draft', 'pending_approval', 'approved', 'generated', 'issued', 'expired', 'revoked')),
  approved_by UUID REFERENCES user_profiles(id),
  approved_at TIMESTAMPTZ,
  
  -- Discount & Commission (requires Marketing Head approval if > 10%)
  discount_percentage DECIMAL(5,2) DEFAULT 0 CHECK (discount_percentage >= 0 AND discount_percentage <= 100),
  commission_percentage DECIMAL(5,2) DEFAULT 0 CHECK (commission_percentage >= 0 AND commission_percentage <= 100),
  discount_approved BOOLEAN DEFAULT false,
  commission_approved BOOLEAN DEFAULT false,
  discount_approved_by UUID REFERENCES user_profiles(id),
  commission_approved_by UUID REFERENCES user_profiles(id),
  discount_approved_at TIMESTAMPTZ,
  commission_approved_at TIMESTAMPTZ,
  
  -- Metadata
  created_by UUID NOT NULL REFERENCES user_profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- PDF storage
  pdf_url TEXT,
  generated_at TIMESTAMPTZ
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_certificates_estimate 
  ON certificates(estimate_id);

CREATE INDEX IF NOT EXISTS idx_certificates_status 
  ON certificates(status);

CREATE INDEX IF NOT EXISTS idx_certificates_created_by 
  ON certificates(created_by);

CREATE INDEX IF NOT EXISTS idx_certificates_issue_date 
  ON certificates(issue_date DESC);

CREATE INDEX IF NOT EXISTS idx_certificates_expiry_date 
  ON certificates(expiry_date);

CREATE INDEX IF NOT EXISTS idx_certificates_certificate_number 
  ON certificates(certificate_number);

CREATE INDEX IF NOT EXISTS idx_certificates_approved_by 
  ON certificates(approved_by);

CREATE INDEX IF NOT EXISTS idx_certificates_discount_approval 
  ON certificates(discount_percentage) WHERE discount_percentage > 10;

CREATE INDEX IF NOT EXISTS idx_certificates_commission_approval 
  ON certificates(commission_percentage) WHERE commission_percentage > 10;

-- Add comments
COMMENT ON TABLE certificates IS 'Certificates generated from approved estimates by Head Office Marketing';
COMMENT ON COLUMN certificates.certificate_number IS 'Unique certificate identifier (e.g., CERT-2025-001)';
COMMENT ON COLUMN certificates.expiry_date IS 'Certificate expiration date (typically 1 year from issue)';
COMMENT ON COLUMN certificates.managing_director_signature_url IS 'URL to uploaded MD signature image';
COMMENT ON COLUMN certificates.job_types IS 'Array of services: SPRAYING, FOGGING, FUMIGATION, DERRATING, TERMITE CONTROL';
COMMENT ON COLUMN certificates.status IS 'Workflow: draft → pending_approval → approved → generated → issued';
COMMENT ON COLUMN certificates.approved_by IS 'Marketing Head who approved the certificate';
COMMENT ON COLUMN certificates.approved_at IS 'Timestamp when Marketing Head approved the certificate';
COMMENT ON COLUMN certificates.discount_percentage IS 'Discount rate applied (requires Marketing Head approval if > 10%)';
COMMENT ON COLUMN certificates.commission_percentage IS 'Commission rate applied (requires Marketing Head approval if > 10%)';
COMMENT ON COLUMN certificates.discount_approved IS 'True if discount > 10% and approved by Marketing Head';
COMMENT ON COLUMN certificates.commission_approved IS 'True if commission > 10% and approved by Marketing Head';
COMMENT ON COLUMN certificates.discount_approved_by IS 'Marketing Head who approved discount above 10% threshold';
COMMENT ON COLUMN certificates.commission_approved_by IS 'Marketing Head who approved commission above 10% threshold';

-- Enable RLS
ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;

-- Policy: HO Marketing can view all certificates
DROP POLICY IF EXISTS "HO Marketing can view certificates" ON certificates;
CREATE POLICY "HO Marketing can view certificates" ON certificates
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
      AND r.name IN ('marketing-head', 'marketing-staff-ho', 'admin', 'director')
    )
  );

-- Policy: HO Marketing Staff can create draft certificates
DROP POLICY IF EXISTS "HO Marketing can create certificates" ON certificates;
CREATE POLICY "HO Marketing can create certificates" ON certificates
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
      AND r.name IN ('marketing-head', 'marketing-staff-ho')
    )
  );

-- Policy: HO Marketing Staff can update draft certificates, Marketing Head can update all
DROP POLICY IF EXISTS "HO Marketing can update certificates" ON certificates;
CREATE POLICY "HO Marketing can update certificates" ON certificates
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
      AND (
        -- Marketing Head can update all certificates
        r.name = 'marketing-head'
        -- Marketing Staff can only update their own draft certificates
        OR (r.name = 'marketing-staff-ho' AND certificates.created_by = up.id AND certificates.status = 'draft')
        -- Admin can update all
        OR r.name = 'admin'
      )
    )
  );

-- Policy: Admin can delete certificates
DROP POLICY IF EXISTS "Admin can delete certificates" ON certificates;
CREATE POLICY "Admin can delete certificates" ON certificates
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
      AND r.name = 'admin'
    )
  );

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_certificates_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_certificates_updated_at_trigger ON certificates;
CREATE TRIGGER update_certificates_updated_at_trigger
  BEFORE UPDATE ON certificates
  FOR EACH ROW
  EXECUTE FUNCTION update_certificates_updated_at();

-- Trigger to validate discount/commission approval requirements
CREATE OR REPLACE FUNCTION validate_certificate_approval()
RETURNS TRIGGER AS $$
BEGIN
  -- Auto-approve discount if <= 10%
  IF NEW.discount_percentage <= 10 THEN
    NEW.discount_approved := true;
  END IF;
  
  -- Auto-approve commission if <= 10%
  IF NEW.commission_percentage <= 10 THEN
    NEW.commission_approved := true;
  END IF;
  
  -- Validate discount > 10% requires approval
  IF NEW.discount_percentage > 10 AND NOT NEW.discount_approved THEN
    RAISE EXCEPTION 'Discount above 10%% requires Marketing Head approval';
  END IF;
  
  -- Validate commission > 10% requires approval
  IF NEW.commission_percentage > 10 AND NOT NEW.commission_approved THEN
    RAISE EXCEPTION 'Commission above 10%% requires Marketing Head approval';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS validate_certificate_approval_trigger ON certificates;
CREATE TRIGGER validate_certificate_approval_trigger
  BEFORE INSERT OR UPDATE ON certificates
  FOR EACH ROW
  EXECUTE FUNCTION validate_certificate_approval();

-- Function to generate certificate number
CREATE OR REPLACE FUNCTION generate_certificate_number()
RETURNS TEXT AS $$
DECLARE
  year_part TEXT;
  sequence_num INTEGER;
  cert_number TEXT;
BEGIN
  year_part := TO_CHAR(CURRENT_DATE, 'YYYY');
  
  SELECT COALESCE(MAX(
    CAST(SUBSTRING(certificate_number FROM 'CERT-' || year_part || '-(\d+)') AS INTEGER)
  ), 0) + 1
  INTO sequence_num
  FROM certificates
  WHERE certificate_number LIKE 'CERT-' || year_part || '-%';
  
  cert_number := 'CERT-' || year_part || '-' || LPAD(sequence_num::TEXT, 4, '0');
  
  RETURN cert_number;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION generate_certificate_number() IS 'Generates unique certificate numbers like CERT-2025-0001';
