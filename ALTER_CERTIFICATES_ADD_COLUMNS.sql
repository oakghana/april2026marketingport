-- Add missing columns to existing certificates table
-- Run this if you already created the basic certificates table

-- Add approval tracking columns
ALTER TABLE certificates 
ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES user_profiles(id),
ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;

-- Add discount and commission columns
ALTER TABLE certificates 
ADD COLUMN IF NOT EXISTS discount_percentage DECIMAL(5,2) DEFAULT 0 CHECK (discount_percentage >= 0 AND discount_percentage <= 100),
ADD COLUMN IF NOT EXISTS commission_percentage DECIMAL(5,2) DEFAULT 0 CHECK (commission_percentage >= 0 AND commission_percentage <= 100),
ADD COLUMN IF NOT EXISTS discount_approved BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS commission_approved BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS discount_approved_by UUID REFERENCES user_profiles(id),
ADD COLUMN IF NOT EXISTS commission_approved_by UUID REFERENCES user_profiles(id),
ADD COLUMN IF NOT EXISTS discount_approved_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS commission_approved_at TIMESTAMPTZ;

-- Update status constraint to include new statuses
ALTER TABLE certificates DROP CONSTRAINT IF EXISTS certificates_status_check;
ALTER TABLE certificates ADD CONSTRAINT certificates_status_check 
  CHECK (status IN ('draft', 'pending_approval', 'approved', 'generated', 'issued', 'expired', 'revoked'));

-- Create additional indexes
CREATE INDEX IF NOT EXISTS idx_certificates_approved_by 
  ON certificates(approved_by);

CREATE INDEX IF NOT EXISTS idx_certificates_discount_approval 
  ON certificates(discount_percentage) WHERE discount_percentage > 10;

CREATE INDEX IF NOT EXISTS idx_certificates_commission_approval 
  ON certificates(commission_percentage) WHERE commission_percentage > 10;

-- Add comments for new columns
COMMENT ON COLUMN certificates.approved_by IS 'Marketing Head who approved the certificate';
COMMENT ON COLUMN certificates.approved_at IS 'Timestamp when Marketing Head approved the certificate';
COMMENT ON COLUMN certificates.discount_percentage IS 'Discount rate applied (requires Marketing Head approval if > 10%)';
COMMENT ON COLUMN certificates.commission_percentage IS 'Commission rate applied (requires Marketing Head approval if > 10%)';
COMMENT ON COLUMN certificates.discount_approved IS 'True if discount > 10% and approved by Marketing Head';
COMMENT ON COLUMN certificates.commission_approved IS 'True if commission > 10% and approved by Marketing Head';
COMMENT ON COLUMN certificates.discount_approved_by IS 'Marketing Head who approved discount above 10% threshold';
COMMENT ON COLUMN certificates.commission_approved_by IS 'Marketing Head who approved commission above 10% threshold';

-- Update status comment
COMMENT ON COLUMN certificates.status IS 'Workflow: draft → pending_approval → approved → generated → issued';

-- Recreate RLS policies with correct references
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

DROP POLICY IF EXISTS "HO Marketing can update certificates" ON certificates;
CREATE POLICY "HO Marketing can update certificates" ON certificates
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
      AND (
        r.name = 'marketing-head'
        OR (r.name = 'marketing-staff-ho' AND certificates.created_by = up.id AND certificates.status = 'draft')
        OR r.name = 'admin'
      )
    )
  );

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

-- Add validation trigger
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

-- Success message
SELECT 'Certificates table successfully updated with approval columns!' as message;
