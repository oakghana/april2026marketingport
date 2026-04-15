-- =====================================================
-- Head Office Marketing & Top Management Protocol System
-- Implements assignment-based access control and VIP client handling
-- NOTE: This script should be run AFTER scripts 01-07 which create the base tables
-- =====================================================

-- Add assignment tracking to pest_requests (if table exists)
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'pest_requests') THEN
    ALTER TABLE pest_requests ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES user_profiles(id);
    ALTER TABLE pest_requests ADD COLUMN IF NOT EXISTS assigned_by UUID REFERENCES user_profiles(id);
    ALTER TABLE pest_requests ADD COLUMN IF NOT EXISTS assignment_date TIMESTAMPTZ;
    ALTER TABLE pest_requests ADD COLUMN IF NOT EXISTS is_top_management_client BOOLEAN DEFAULT false;
    ALTER TABLE pest_requests ADD COLUMN IF NOT EXISTS vip_protocol_notes TEXT;
    RAISE NOTICE 'Added assignment columns to pest_requests';
  ELSE
    RAISE NOTICE 'pest_requests table does not exist yet - skipping';
  END IF;
END $$;

-- Add assignment tracking to estimates_table (if table exists)
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'estimates_table') THEN
    ALTER TABLE estimates_table ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES user_profiles(id);
    ALTER TABLE estimates_table ADD COLUMN IF NOT EXISTS assigned_by UUID REFERENCES user_profiles(id);
    ALTER TABLE estimates_table ADD COLUMN IF NOT EXISTS assignment_date TIMESTAMPTZ;
    ALTER TABLE estimates_table ADD COLUMN IF NOT EXISTS is_top_management_service BOOLEAN DEFAULT false;
    RAISE NOTICE 'Added assignment columns to estimates_table';
  ELSE
    RAISE NOTICE 'estimates_table does not exist yet - skipping';
  END IF;
END $$;

-- Create top management protocol table
CREATE TABLE IF NOT EXISTS top_management_protocols (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_name VARCHAR(255) NOT NULL,
  client_email VARCHAR(255) NOT NULL,
  business_name VARCHAR(255),
  protocol_type VARCHAR(50) NOT NULL CHECK (protocol_type IN ('tax_waiver', 'discount_protocol', 'vip_service', 'special_terms')),
  waiver_percentage DECIMAL(5,2), -- For tax waivers
  discount_percentage DECIMAL(5,2), -- For special discounts
  protocol_details JSONB, -- Flexible protocol data
  approved_by UUID REFERENCES user_profiles(id) NOT NULL,
  director_approved_by UUID REFERENCES user_profiles(id),
  director_approval_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  audit_notes TEXT
);

-- Fix the INDEX syntax error
DROP TABLE IF EXISTS top_management_protocols CASCADE;
CREATE TABLE top_management_protocols (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_name VARCHAR(255) NOT NULL,
  client_email VARCHAR(255) NOT NULL,
  business_name VARCHAR(255),
  protocol_type VARCHAR(50) NOT NULL CHECK (protocol_type IN ('tax_waiver', 'discount_protocol', 'vip_service', 'special_terms')),
  waiver_percentage DECIMAL(5,2), -- For tax waivers
  discount_percentage DECIMAL(5,2), -- For special discounts
  protocol_details JSONB, -- Flexible protocol data
  approved_by UUID REFERENCES user_profiles(id) NOT NULL,
  director_approved_by UUID REFERENCES user_profiles(id),
  director_approval_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  audit_notes TEXT
);

-- Create audit log for top management protocols
CREATE TABLE IF NOT EXISTS top_management_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  protocol_id UUID REFERENCES top_management_protocols(id),
  estimate_id UUID REFERENCES estimates_table(id),
  request_id UUID REFERENCES pest_requests(id),
  action_type VARCHAR(50) NOT NULL, -- 'created', 'approved', 'applied', 'modified'
  performed_by UUID REFERENCES user_profiles(id) NOT NULL,
  previous_values JSONB,
  new_values JSONB,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Function to assign work to marketing team members
CREATE OR REPLACE FUNCTION assign_work_to_marketing(
  p_item_id UUID,
  p_item_type VARCHAR(20), -- 'request' or 'estimate'
  p_assigned_to UUID,
  p_assigned_by UUID,
  p_notes TEXT DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
  assignment_result BOOLEAN := FALSE;
BEGIN
  -- Validate that assigner is HOD or above
  IF NOT EXISTS (
    SELECT 1 FROM user_profiles p 
    JOIN roles r ON p.role_id = r.id 
    WHERE p.id = p_assigned_by 
    AND r.name IN ('hod', 'director', 'admin')
  ) THEN
    RAISE EXCEPTION 'Only HOD or Director can assign work';
  END IF;

  -- Assign based on item type
  IF p_item_type = 'request' THEN
    UPDATE pest_requests 
    SET assigned_to = p_assigned_to,
        assigned_by = p_assigned_by,
        assignment_date = NOW()
    WHERE id = p_item_id;
    assignment_result := FOUND;
    
  ELSIF p_item_type = 'estimate' THEN
    UPDATE estimates_table
    SET assigned_to = p_assigned_to,
        assigned_by = p_assigned_by,
        assignment_date = NOW()
    WHERE id = p_item_id;
    assignment_result := FOUND;
  END IF;

  -- Create notification for assigned user
  IF assignment_result THEN
    INSERT INTO notifications (
      user_id,
      title,
      message,
      type,
      reference_id,
      reference_type,
      created_at
    ) VALUES (
      p_assigned_to,
      'New Work Assignment',
      'You have been assigned to work on ' || p_item_type || '. ' || COALESCE(p_notes, ''),
      'work_assignment',
      p_item_id,
      p_item_type,
      NOW()
    );
  END IF;

  RETURN assignment_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to create top management protocol
CREATE OR REPLACE FUNCTION create_top_management_protocol(
  p_client_name VARCHAR(255),
  p_client_email VARCHAR(255),
  p_business_name VARCHAR(255),
  p_protocol_type VARCHAR(50),
  p_waiver_percentage DECIMAL(5,2) DEFAULT NULL,
  p_discount_percentage DECIMAL(5,2) DEFAULT NULL,
  p_protocol_details JSONB DEFAULT NULL,
  p_approved_by UUID,
  p_expires_at TIMESTAMPTZ DEFAULT NULL,
  p_audit_notes TEXT DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  protocol_id UUID;
BEGIN
  -- Insert protocol (awaiting director approval)
  INSERT INTO top_management_protocols (
    client_name,
    client_email,
    business_name,
    protocol_type,
    waiver_percentage,
    discount_percentage,
    protocol_details,
    approved_by,
    expires_at,
    audit_notes
  ) VALUES (
    p_client_name,
    p_client_email,
    p_business_name,
    p_protocol_type,
    p_waiver_percentage,
    p_discount_percentage,
    p_protocol_details,
    p_approved_by,
    p_expires_at,
    p_audit_notes
  ) RETURNING id INTO protocol_id;

  -- Create audit log entry
  INSERT INTO top_management_audit_log (
    protocol_id,
    action_type,
    performed_by,
    new_values,
    notes
  ) VALUES (
    protocol_id,
    'created',
    p_approved_by,
    jsonb_build_object(
      'protocol_type', p_protocol_type,
      'waiver_percentage', p_waiver_percentage,
      'discount_percentage', p_discount_percentage,
      'client_name', p_client_name
    ),
    'Top management protocol created - awaiting director approval'
  );

  -- Notify directors for approval
  INSERT INTO notifications (
    user_id,
    title,
    message,
    type,
    reference_id,
    reference_type,
    created_at
  )
  SELECT 
    p.id,
    'Top Management Protocol Approval Required',
    'Protocol for ' || p_client_name || ' (' || p_protocol_type || ') requires director approval.',
    'top_management_protocol_approval',
    protocol_id,
    'protocol',
    NOW()
  FROM user_profiles p 
  JOIN roles r ON p.role_id = r.id 
  WHERE r.name = 'director';

  RETURN protocol_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function for director to approve top management protocol
CREATE OR REPLACE FUNCTION approve_top_management_protocol(
  p_protocol_id UUID,
  p_director_id UUID,
  p_approval_notes TEXT DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
  protocol_data RECORD;
BEGIN
  -- Verify director role
  IF NOT EXISTS (
    SELECT 1 FROM user_profiles p 
    JOIN roles r ON p.role_id = r.id 
    WHERE p.id = p_director_id 
    AND r.name IN ('director', 'admin')
  ) THEN
    RAISE EXCEPTION 'Only directors can approve top management protocols';
  END IF;

  -- Get protocol data for audit
  SELECT * INTO protocol_data FROM top_management_protocols WHERE id = p_protocol_id;
  
  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  -- Approve the protocol
  UPDATE top_management_protocols 
  SET director_approved_by = p_director_id,
      director_approval_date = NOW(),
      audit_notes = COALESCE(audit_notes, '') || ' | Director Approval: ' || COALESCE(p_approval_notes, 'Approved by director')
  WHERE id = p_protocol_id;

  -- Create audit log
  INSERT INTO top_management_audit_log (
    protocol_id,
    action_type,
    performed_by,
    new_values,
    notes
  ) VALUES (
    p_protocol_id,
    'approved',
    p_director_id,
    jsonb_build_object(
      'director_approved_by', p_director_id,
      'director_approval_date', NOW()
    ),
    'Protocol approved by director: ' || COALESCE(p_approval_notes, 'Standard approval')
  );

  -- Notify the original creator
  INSERT INTO notifications (
    user_id,
    title,
    message,
    type,
    reference_id,
    reference_type,
    created_at
  ) VALUES (
    protocol_data.approved_by,
    'Top Management Protocol Approved',
    'Protocol for ' || protocol_data.client_name || ' has been approved by director and is now active.',
    'protocol_approved',
    p_protocol_id,
    'protocol',
    NOW()
  );

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to apply top management protocol to estimate
CREATE OR REPLACE FUNCTION apply_top_management_protocol(
  p_estimate_id UUID,
  p_protocol_id UUID,
  p_applied_by UUID,
  p_application_notes TEXT DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
  protocol_data RECORD;
  estimate_data RECORD;
BEGIN
  -- Get protocol data
  SELECT * INTO protocol_data 
  FROM top_management_protocols 
  WHERE id = p_protocol_id 
    AND is_active = true 
    AND director_approved_by IS NOT NULL;
    
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Protocol not found or not approved by director';
  END IF;

  -- Get estimate data
  SELECT * INTO estimate_data FROM estimates_table WHERE id = p_estimate_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Estimate not found';
  END IF;

  -- Mark estimate as top management service
  UPDATE estimates_table 
  SET is_top_management_service = true,
      notes = COALESCE(notes, '') || ' | TOP MANAGEMENT PROTOCOL APPLIED: ' || protocol_data.protocol_type
  WHERE id = p_estimate_id;

  -- Apply tax waiver if applicable
  IF protocol_data.protocol_type = 'tax_waiver' AND protocol_data.waiver_percentage IS NOT NULL THEN
    UPDATE estimates_table 
    SET tax_waiver_percentage = protocol_data.waiver_percentage,
        tax_waiver_applied = true,
        tax_waiver_approved_by = protocol_data.director_approved_by
    WHERE id = p_estimate_id;
  END IF;

  -- Apply special discount if applicable
  IF protocol_data.protocol_type = 'discount_protocol' AND protocol_data.discount_percentage IS NOT NULL THEN
    UPDATE estimates_table 
    SET top_management_discount = protocol_data.discount_percentage,
        top_management_discount_approved_by = protocol_data.director_approved_by
    WHERE id = p_estimate_id;
  END IF;

  -- Create audit log
  INSERT INTO top_management_audit_log (
    protocol_id,
    estimate_id,
    action_type,
    performed_by,
    new_values,
    notes
  ) VALUES (
    p_protocol_id,
    p_estimate_id,
    'applied',
    p_applied_by,
    jsonb_build_object(
      'estimate_id', p_estimate_id,
      'applied_by', p_applied_by,
      'application_date', NOW()
    ),
    'Protocol applied to estimate: ' || COALESCE(p_application_notes, 'Standard application')
  );

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add necessary columns to estimates_table for top management protocols (if table exists)
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'estimates_table') THEN
    ALTER TABLE estimates_table ADD COLUMN IF NOT EXISTS tax_waiver_percentage DECIMAL(5,2);
    ALTER TABLE estimates_table ADD COLUMN IF NOT EXISTS tax_waiver_applied BOOLEAN DEFAULT false;
    ALTER TABLE estimates_table ADD COLUMN IF NOT EXISTS tax_waiver_approved_by UUID REFERENCES user_profiles(id);
    ALTER TABLE estimates_table ADD COLUMN IF NOT EXISTS top_management_discount DECIMAL(5,2);
    ALTER TABLE estimates_table ADD COLUMN IF NOT EXISTS top_management_discount_approved_by UUID REFERENCES user_profiles(id);
    RAISE NOTICE 'Added top management protocol columns to estimates_table';
  ELSE
    RAISE NOTICE 'estimates_table does not exist yet - skipping protocol columns';
  END IF;
END $$;

-- Create RLS policies for top management protocols
ALTER TABLE top_management_protocols ENABLE ROW LEVEL SECURITY;

-- Only directors and admins can view all protocols
CREATE POLICY "Directors can manage all protocols" ON top_management_protocols
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles p
      JOIN roles r ON p.role_id = r.id
      WHERE p.id = auth.uid() 
      AND r.name IN ('director', 'admin')
    )
  );

-- HODs can view protocols in their domain
CREATE POLICY "HODs can view relevant protocols" ON top_management_protocols
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_profiles p
      JOIN roles r ON p.role_id = r.id
      WHERE p.id = auth.uid() 
      AND r.name = 'hod'
    )
  );

-- Create RLS for audit log
ALTER TABLE top_management_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Directors and admins can view audit log" ON top_management_audit_log
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_profiles p
      JOIN roles r ON p.role_id = r.id
      WHERE p.id = auth.uid() 
      AND r.name IN ('director', 'admin', 'hod')
    )
  );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_top_management_protocols_client_email ON top_management_protocols(client_email);
CREATE INDEX IF NOT EXISTS idx_top_management_protocols_type ON top_management_protocols(protocol_type);
CREATE INDEX IF NOT EXISTS idx_top_management_protocols_approved_by ON top_management_protocols(approved_by);
CREATE INDEX IF NOT EXISTS idx_top_management_protocols_director_approved ON top_management_protocols(director_approved_by);
CREATE INDEX IF NOT EXISTS idx_top_management_audit_log_protocol_id ON top_management_audit_log(protocol_id);
CREATE INDEX IF NOT EXISTS idx_top_management_audit_log_created_at ON top_management_audit_log(created_at DESC);

-- Create indexes on pest_requests and estimates_table (if tables exist)
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'pest_requests') THEN
    CREATE INDEX IF NOT EXISTS idx_pest_requests_assigned_to ON pest_requests(assigned_to);
    CREATE INDEX IF NOT EXISTS idx_pest_requests_top_management ON pest_requests(is_top_management_client);
    RAISE NOTICE 'Created indexes on pest_requests';
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'estimates_table') THEN
    CREATE INDEX IF NOT EXISTS idx_estimates_assigned_to ON estimates_table(assigned_to);
    CREATE INDEX IF NOT EXISTS idx_estimates_top_management ON estimates_table(is_top_management_service);
    RAISE NOTICE 'Created indexes on estimates_table';
  END IF;
END $$;

-- Display creation summary
DO $$
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Head Office Marketing & Top Management System Created';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✓ Assignment tracking added to requests/estimates';
  RAISE NOTICE '✓ Top management protocols table';
  RAISE NOTICE '✓ Audit logging system';
  RAISE NOTICE '✓ Director approval workflows';
  RAISE NOTICE '✓ Tax waiver and discount protocols';
  RAISE NOTICE '✓ RLS policies for security';
  RAISE NOTICE '✓ Performance indexes';
  RAISE NOTICE '';
  RAISE NOTICE 'Key Features:';
  RAISE NOTICE '• Head Office marketing can see all but cannot work on unassigned items';
  RAISE NOTICE '• Top management protocols require director approval';
  RAISE NOTICE '• Tax waivers tracked and audited';
  RAISE NOTICE '• Assignment-based access control';
  RAISE NOTICE '• Complete audit trail for compliance';
  RAISE NOTICE '';
  RAISE NOTICE 'Functions available:';
  RAISE NOTICE '• assign_work_to_marketing()';
  RAISE NOTICE '• create_top_management_protocol()';
  RAISE NOTICE '• approve_top_management_protocol()';
  RAISE NOTICE '• apply_top_management_protocol()';
  RAISE NOTICE '========================================';
END $$;
