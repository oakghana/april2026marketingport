-- Add Regional Marketing Head Role for Regional Locations
-- This allows each region (Tema, Kumasi, Takoradi, etc.) to have their own marketing head
-- who can approve ALL draft estimates from regional marketing staff before they add JCR

-- Step 1: Add the new role to the roles table
INSERT INTO roles (name, display_name, description, is_active)
VALUES (
  'regional-marketing-head',
  'Regional Marketing Head',
  'Marketing head for regional offices who approves all draft estimates from regional staff',
  true
)
ON CONFLICT (name) DO NOTHING;

-- Step 2: Create audit table for regional approval tracking
CREATE TABLE IF NOT EXISTS regional_marketing_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  estimate_id INTEGER NOT NULL REFERENCES pest_control_estimates(id) ON DELETE CASCADE,
  approved_by UUID NOT NULL REFERENCES user_profiles(id),
  location_id UUID,
  approval_status VARCHAR(50) NOT NULL CHECK (approval_status IN ('approved', 'rejected')),
  approval_comments TEXT,
  approved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Step 3: Add indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_regional_approvals_estimate_id 
ON regional_marketing_approvals(estimate_id);

CREATE INDEX IF NOT EXISTS idx_regional_approvals_location_id 
ON regional_marketing_approvals(location_id);

CREATE INDEX IF NOT EXISTS idx_regional_approvals_approved_by 
ON regional_marketing_approvals(approved_by);

-- Step 4: Update pest_control_estimates to add regional approval tracking
ALTER TABLE pest_control_estimates
ADD COLUMN IF NOT EXISTS regional_marketing_approval_status VARCHAR(50) DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS regional_marketing_approved_by UUID,
ADD COLUMN IF NOT EXISTS regional_marketing_approved_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS requires_regional_marketing_approval BOOLEAN DEFAULT false;

-- Step 5: Create helper function to determine if estimate needs DIRECTOR escalation (>11%)
CREATE OR REPLACE FUNCTION check_if_director_escalation_needed(
  p_discount_rate NUMERIC,
  p_commission_rate NUMERIC
)
RETURNS BOOLEAN
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  -- Director escalation needed if EITHER discount or commission > 11%
  IF COALESCE(p_discount_rate, 0) > 11 OR COALESCE(p_commission_rate, 0) > 11 THEN
    RETURN TRUE;
  END IF;
  RETURN FALSE;
END;
$$;

-- Step 6: Auto-set regional approval requirement on insert
-- ALL regional marketing staff estimates require regional marketing head approval
CREATE OR REPLACE FUNCTION auto_set_regional_approval_requirement()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_location_type TEXT;
  v_created_by_role TEXT;
BEGIN
  -- Get location type - location_id is UUID in pest_control_estimates
  SELECT type INTO v_location_type 
  FROM locations 
  WHERE id = (NEW.location_id::TEXT::INTEGER);

  -- Get the role of the user who created the estimate
  SELECT r.name INTO v_created_by_role
  FROM user_profiles up
  JOIN roles r ON up.role_id = r.id
  WHERE up.id = NEW.created_by;

  -- Set requires_regional_marketing_approval:
  -- TRUE for ALL regional marketing staff estimates (not head office, not heads)
  -- FALSE for head office estimates and estimates created by regional marketing heads
  IF v_location_type != 'head-office' AND v_created_by_role = 'marketing-regional' THEN
    NEW.requires_regional_marketing_approval := TRUE;
  ELSE
    NEW.requires_regional_marketing_approval := FALSE;
  END IF;

  RETURN NEW;
END;
$$;

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS trigger_set_regional_approval_requirement ON pest_control_estimates;
DROP TRIGGER IF EXISTS trigger_update_regional_approval_requirement ON pest_control_estimates;

-- Trigger to automatically set approval requirement on insert
CREATE TRIGGER trigger_set_regional_approval_requirement
BEFORE INSERT ON pest_control_estimates
FOR EACH ROW
EXECUTE FUNCTION auto_set_regional_approval_requirement();

-- Trigger to automatically set approval requirement on update (no longer needed since role doesn't change)
-- But keep for safety if rates change and director escalation logic is added
CREATE TRIGGER trigger_update_regional_approval_requirement
BEFORE UPDATE ON pest_control_estimates
FOR EACH ROW
WHEN (
  OLD.discount_rate IS DISTINCT FROM NEW.discount_rate OR
  OLD.commission_rate IS DISTINCT FROM NEW.commission_rate
)
EXECUTE FUNCTION auto_set_regional_approval_requirement();

-- Step 7: Create a view for regional marketing heads to see their pending approvals
DROP VIEW IF EXISTS v_regional_marketing_approvals_pending;

CREATE VIEW v_regional_marketing_approvals_pending AS
SELECT 
  e.id,
  e.estimate_number,
  e.client_name,
  e.discount_rate,
  e.commission_rate,
  e.total_amount,
  e.location_id,
  l.name AS location_name,
  up.full_name AS prepared_by_name,
  e.created_at,
  e.requires_regional_marketing_approval,
  e.regional_marketing_approval_status
FROM pest_control_estimates e
JOIN locations l ON e.location_id::TEXT::INTEGER = l.id
JOIN user_profiles up ON e.created_by = up.id
WHERE e.requires_regional_marketing_approval = true
  AND e.regional_marketing_approval_status = 'pending'
  AND l.type != 'head-office'
ORDER BY e.created_at ASC;
