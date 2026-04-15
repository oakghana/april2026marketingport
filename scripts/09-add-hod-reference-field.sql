-- =====================================================
-- Script 09: Add Head of Department Reference Field
-- =====================================================
-- Purpose: Add a foreign key reference to link requests
--          to the actual HOD user profile
-- Date: October 2025
-- =====================================================

-- Add head_of_department_id to pest_requests
-- This links to the actual HOD user, while hod_name remains for display/legacy
ALTER TABLE pest_requests 
ADD COLUMN IF NOT EXISTS head_of_department_id UUID REFERENCES user_profiles(id);

-- Add head_of_department_id to meeting_requests
ALTER TABLE meeting_requests 
ADD COLUMN IF NOT EXISTS head_of_department_id UUID REFERENCES user_profiles(id);

-- Add head_of_department_id to card_requests
ALTER TABLE card_requests 
ADD COLUMN IF NOT EXISTS head_of_department_id UUID REFERENCES user_profiles(id);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_pest_requests_hod_ref 
ON pest_requests(head_of_department_id);

CREATE INDEX IF NOT EXISTS idx_meeting_requests_hod_ref 
ON meeting_requests(head_of_department_id);

CREATE INDEX IF NOT EXISTS idx_card_requests_hod_ref 
ON card_requests(head_of_department_id);

-- Add comments to document the field
COMMENT ON COLUMN pest_requests.head_of_department_id IS 
'Foreign key reference to the HOD user profile. Links request to actual HOD for approval workflow';

COMMENT ON COLUMN meeting_requests.head_of_department_id IS 
'Foreign key reference to the HOD user profile. Links request to actual HOD for approval workflow';

COMMENT ON COLUMN card_requests.head_of_department_id IS 
'Foreign key reference to the HOD user profile. Links request to actual HOD for approval workflow';

-- =====================================================
-- Script Completion
-- =====================================================
DO $$
BEGIN
  RAISE NOTICE '==============================================';
  RAISE NOTICE 'Script 09: HOD reference field added successfully';
  RAISE NOTICE '==============================================';
  RAISE NOTICE 'New columns added:';
  RAISE NOTICE '  - head_of_department_id (UUID, references user_profiles)';
  RAISE NOTICE '';
  RAISE NOTICE 'Benefits:';
  RAISE NOTICE '  ✓ Requests now linked to actual HOD user profiles';
  RAISE NOTICE '  ✓ HOD approval workflow can use proper user references';
  RAISE NOTICE '  ✓ Better data integrity and reporting';
  RAISE NOTICE '  ✓ hod_name field retained for backward compatibility';
  RAISE NOTICE '';
  RAISE NOTICE 'Usage:';
  RAISE NOTICE '  - Form now shows HOD dropdown based on department';
  RAISE NOTICE '  - Users can still enter HOD name manually as fallback';
  RAISE NOTICE '  - API endpoint: /api/lookup/hods?department_id=<id>';
  RAISE NOTICE '==============================================';
END $$;
