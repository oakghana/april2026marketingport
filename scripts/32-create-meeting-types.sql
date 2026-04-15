-- =====================================================
-- QCC Marketing App - Create Meeting Types Lookup Table
-- Script 32: Create and populate meeting_types table
-- =====================================================

-- Create meeting_types table
CREATE TABLE IF NOT EXISTS meeting_types (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index on name for faster lookups
CREATE INDEX IF NOT EXISTS idx_meeting_types_name ON meeting_types(name);
CREATE INDEX IF NOT EXISTS idx_meeting_types_active ON meeting_types(is_active);

-- Insert default meeting types
INSERT INTO meeting_types (name, description) VALUES
('Initial Consultation', 'First meeting with potential or new client to discuss needs'),
('Follow-up Meeting', 'Subsequent meeting to continue discussions or review progress'),
('Service Presentation', 'Formal presentation of QCC services and capabilities'),
('Quarterly Review', 'Regular quarterly business review with existing client'),
('Contract Discussion', 'Meeting to discuss contract terms, renewals, or amendments'),
('Site Visit', 'Visit to client location for inspection or service assessment'),
('Training Session', 'Educational meeting to train client staff on services'),
('Problem Resolution', 'Meeting to address and resolve service issues or complaints'),
('Strategic Planning', 'High-level meeting to discuss long-term partnership strategy'),
('Emergency Meeting', 'Urgent meeting to address immediate concerns or issues')
ON CONFLICT (name) DO NOTHING;

-- Enable RLS
ALTER TABLE meeting_types ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for meeting_types
DROP POLICY IF EXISTS "Anyone can view active meeting types" ON meeting_types;
CREATE POLICY "Anyone can view active meeting types"
  ON meeting_types
  FOR SELECT
  USING (is_active = true);

DROP POLICY IF EXISTS "Admin can manage meeting types" ON meeting_types;
CREATE POLICY "Admin can manage meeting types"
  ON meeting_types
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE user_profiles.user_id = auth.uid()
      AND user_profiles.role_name IN ('Admin', 'Super Admin')
    )
  );

-- Display success message
DO $$
DECLARE
  type_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO type_count FROM meeting_types;
  
  RAISE NOTICE '==============================================';
  RAISE NOTICE 'Meeting Types Table Setup Complete!';
  RAISE NOTICE '==============================================';
  RAISE NOTICE 'Total meeting types: %', type_count;
  RAISE NOTICE '';
  RAISE NOTICE 'Meeting types created:';
  RAISE NOTICE '  - Initial Consultation';
  RAISE NOTICE '  - Follow-up Meeting';
  RAISE NOTICE '  - Service Presentation';
  RAISE NOTICE '  - Quarterly Review';
  RAISE NOTICE '  - Contract Discussion';
  RAISE NOTICE '  - Site Visit';
  RAISE NOTICE '  - Training Session';
  RAISE NOTICE '  - Problem Resolution';
  RAISE NOTICE '  - Strategic Planning';
  RAISE NOTICE '  - Emergency Meeting';
  RAISE NOTICE '';
  RAISE NOTICE 'Next Steps:';
  RAISE NOTICE '1. Verify: SELECT * FROM meeting_types ORDER BY name;';
  RAISE NOTICE '2. Create API endpoint: /api/lookup/meeting-types';
  RAISE NOTICE '3. Update meeting form to fetch from this table';
  RAISE NOTICE '==============================================';
END $$;
