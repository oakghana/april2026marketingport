-- =====================================================
-- MARKETING ESTIMATE PERMISSION SYSTEM
-- Implements secure role-aware workflow for pest control estimates
-- Run this in Supabase SQL Editor
-- =====================================================

-- Step 1: Add tracking columns for estimate generation permissions
ALTER TABLE pest_control_estimates 
  ADD COLUMN IF NOT EXISTS generated_by UUID REFERENCES user_profiles(id),
  ADD COLUMN IF NOT EXISTS generated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS is_self_assigned BOOLEAN DEFAULT FALSE;

-- Step 2: Create function to check if user can generate estimate
CREATE OR REPLACE FUNCTION can_generate_estimate(
  p_pest_request_id INTEGER,
  p_user_id UUID
) RETURNS TABLE (
  can_generate BOOLEAN,
  reason TEXT,
  is_module_head BOOLEAN,
  is_assigned BOOLEAN
) AS $$
DECLARE
  v_request RECORD;
  v_user RECORD;
  v_is_module_head BOOLEAN := FALSE;
  v_is_assigned BOOLEAN := FALSE;
  v_can_generate BOOLEAN := FALSE;
  v_reason TEXT := '';
BEGIN
  -- Get user profile and role
  SELECT up.id, up.role_id, r.name as role_name, up.location_id
  INTO v_user
  FROM user_profiles up
  JOIN roles r ON up.role_id = r.id
  WHERE up.id = p_user_id;

  IF NOT FOUND THEN
    RETURN QUERY SELECT FALSE, 'User profile not found', FALSE, FALSE;
    RETURN;
  END IF;

  -- Check if user is module head (marketing-head or marketing-head-office)
  v_is_module_head := v_user.role_name IN ('marketing-head', 'marketing-head-office');

  -- Get pest request details
  SELECT pr.id, pr.status, pr.assigned_to, pr.requested_by
  INTO v_request
  FROM pest_requests pr
  WHERE pr.id = p_pest_request_id;

  IF NOT FOUND THEN
    RETURN QUERY SELECT FALSE, 'Pest request not found', v_is_module_head, FALSE;
    RETURN;
  END IF;

  -- Check if user is assigned via marketing_team_assignments
  SELECT EXISTS(
    SELECT 1 
    FROM marketing_team_assignments mta
    WHERE mta.pest_request_id = p_pest_request_id
    AND mta.assigned_to = p_user_id
  ) INTO v_is_assigned;

  -- Permission logic:
  -- 1. Module head can always generate estimates
  -- 2. Assigned head office staff can generate estimates
  -- 3. Others cannot
  IF v_is_module_head THEN
    v_can_generate := TRUE;
    v_reason := 'Module head has override privileges';
  ELSIF v_is_assigned THEN
    v_can_generate := TRUE;
    v_reason := 'User is assigned to this request';
  ELSE
    v_can_generate := FALSE;
    v_reason := 'You are not assigned to this request and therefore cannot generate an estimate';
  END IF;

  RETURN QUERY SELECT v_can_generate, v_reason, v_is_module_head, v_is_assigned;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- Step 3: Create function to lock request to module head
CREATE OR REPLACE FUNCTION assign_request_to_self(
  p_pest_request_id INTEGER,
  p_user_id UUID
) RETURNS TABLE (
  success BOOLEAN,
  message TEXT
) AS $$
DECLARE
  v_user RECORD;
  v_is_module_head BOOLEAN;
  v_existing_assignment INTEGER;
BEGIN
  -- Get user profile
  SELECT up.id, r.name as role_name
  INTO v_user
  FROM user_profiles up
  JOIN roles r ON up.role_id = r.id
  WHERE up.id = p_user_id;

  IF NOT FOUND THEN
    RETURN QUERY SELECT FALSE, 'User not found';
    RETURN;
  END IF;

  -- Verify user is module head
  v_is_module_head := v_user.role_name IN ('marketing-head', 'marketing-head-office');
  
  IF NOT v_is_module_head THEN
    RETURN QUERY SELECT FALSE, 'Only module heads can self-assign requests';
    RETURN;
  END IF;

  -- Check if already assigned
  SELECT COUNT(*) INTO v_existing_assignment
  FROM marketing_team_assignments
  WHERE pest_request_id = p_pest_request_id
  AND assigned_to = p_user_id;

  IF v_existing_assignment > 0 THEN
    RETURN QUERY SELECT TRUE, 'Already assigned to you';
    RETURN;
  END IF;

  -- Create assignment
  INSERT INTO marketing_team_assignments (
    pest_request_id,
    assigned_to,
    assigned_by,
    request_type,
    notes
  ) VALUES (
    p_pest_request_id,
    p_user_id,
    p_user_id,
    'pest',
    'Self-assigned by module head for estimate generation'
  );

  -- Update pest request status
  UPDATE pest_requests
  SET 
    status = 'assigned',
    assigned_to = p_user_id,
    updated_at = NOW()
  WHERE id = p_pest_request_id;

  RETURN QUERY SELECT TRUE, 'Request assigned to you successfully';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 4: Create RLS policies for edit/delete restrictions
-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Head office staff can only edit own requests" ON pest_requests;
DROP POLICY IF EXISTS "Head office staff can only delete own requests" ON pest_requests;

-- Policy: Head office staff can only edit requests they created
CREATE POLICY "Head office staff can only edit own requests"
ON pest_requests
FOR UPDATE
USING (
  -- Allow if user is the creator
  requested_by = auth.uid()
  OR
  -- OR if user has elevated privileges (admin, director, HOD)
  EXISTS (
    SELECT 1 FROM user_profiles up
    JOIN roles r ON up.role_id = r.id
    WHERE up.id = auth.uid()
    AND r.name IN ('admin', 'director', 'hod', 'marketing-head', 'marketing-head-office')
  )
);

-- Policy: Head office staff can only delete requests they created
CREATE POLICY "Head office staff can only delete own requests"
ON pest_requests
FOR DELETE
USING (
  -- Allow if user is the creator AND request not yet approved by HOD
  (requested_by = auth.uid() AND (hod_approved IS NULL OR hod_approved = FALSE))
  OR
  -- OR if user has elevated privileges
  EXISTS (
    SELECT 1 FROM user_profiles up
    JOIN roles r ON up.role_id = r.id
    WHERE up.id = auth.uid()
    AND r.name IN ('admin', 'director', 'hod', 'marketing-head', 'marketing-head-office')
  )
);

-- Step 5: Create view for HOD approval history
CREATE OR REPLACE VIEW hod_approval_history AS
SELECT
  'pest' as request_type,
  pr.id,
  'PEST-' || pr.id::text as request_number,
  pr.description,
  pr.status,
  COALESCE(pr.priority, 'medium') as priority,
  pr.hod_approved,
  pr.hod_approval_date,
  pr.hod_comments,
  pr.hod_name,
  pr.created_at,
  pr.updated_at,
  pr.requested_by,
  up.full_name as requester_name,
  up.email as requester_email,
  up.department_id,
  d.name as department_name,
  up.location_id,
  l.name as location_name,
  l.region
FROM pest_requests pr
JOIN user_profiles up ON pr.requested_by = up.id
LEFT JOIN departments d ON up.department_id = d.id
LEFT JOIN locations l ON up.location_id = l.id
WHERE pr.hod_approved IS NOT NULL

UNION ALL

SELECT
  'meeting' as request_type,
  mr.id,
  'MTG-' || mr.id::text as request_number,
  mr.title as description,
  mr.status,
  'medium' as priority,
  mr.hod_approved,
  COALESCE(mr.hod_approval_date, mr.updated_at) as hod_approval_date,
  COALESCE(mr.hod_comments, 'No comments') as hod_comments,
  'Meeting Request' as hod_name,
  mr.created_at,
  mr.updated_at,
  mr.requested_by,
  up.full_name as requester_name,
  up.email as requester_email,
  up.department_id,
  d.name as department_name,
  up.location_id,
  l.name as location_name,
  l.region
FROM meeting_requests mr
JOIN user_profiles up ON mr.requested_by = up.id
LEFT JOIN departments d ON up.department_id = d.id
LEFT JOIN locations l ON up.location_id = l.id
WHERE mr.hod_approved IS NOT NULL

UNION ALL

SELECT
  'card' as request_type,
  cr.id,
  'CARD-' || cr.id::text as request_number,
  cr.card_type as description,
  cr.status,
  'medium' as priority,
  cr.hod_approved,
  COALESCE(cr.hod_approval_date, cr.updated_at) as hod_approval_date,
  COALESCE(cr.hod_comments, 'No comments') as hod_comments,
  'Card Request' as hod_name,
  cr.created_at,
  cr.updated_at,
  cr.requested_by,
  up.full_name as requester_name,
  up.email as requester_email,
  up.department_id,
  d.name as department_name,
  up.location_id,
  l.name as location_name,
  l.region
FROM card_requests cr
JOIN user_profiles up ON cr.requested_by = up.id
LEFT JOIN departments d ON up.department_id = d.id
LEFT JOIN locations l ON up.location_id = l.id
WHERE cr.hod_approved IS NOT NULL;

-- Grant access to authenticated users
GRANT SELECT ON hod_approval_history TO authenticated;

-- Step 6: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_pest_requests_requested_by ON pest_requests(requested_by);
CREATE INDEX IF NOT EXISTS idx_pest_requests_assigned_to ON pest_requests(assigned_to);
CREATE INDEX IF NOT EXISTS idx_pest_requests_hod_approved ON pest_requests(hod_approved) WHERE hod_approved IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_marketing_team_assignments_pest ON marketing_team_assignments(pest_request_id, assigned_to);

-- Verification queries
SELECT 
    '✅ ESTIMATE PERMISSION SYSTEM CONFIGURED!' as status,
    'Run the queries below to test the system' as message;

-- Test permission check
SELECT * FROM can_generate_estimate(
  1, -- Replace with actual pest_request_id
  '00000000-0000-0000-0000-000000000000'::UUID -- Replace with actual user_id
);

-- View HOD approval history
SELECT * FROM hod_approval_history
ORDER BY hod_approval_date DESC
LIMIT 10;
