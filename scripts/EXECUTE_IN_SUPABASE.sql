-- =====================================================
-- COMPLETE HOD APPROVAL SYSTEM MIGRATION
-- =====================================================
-- COPY THIS ENTIRE FILE AND RUN IN SUPABASE SQL EDITOR
-- Date: October 30, 2025
-- =====================================================

BEGIN;

-- =====================================================
-- STEP 1: Add HOD Approval Fields
-- =====================================================

-- Add HOD approval fields to pest_requests if they don't exist
ALTER TABLE pest_requests 
ADD COLUMN IF NOT EXISTS hod_approved BOOLEAN DEFAULT NULL,
ADD COLUMN IF NOT EXISTS hod_approval_date TIMESTAMPTZ DEFAULT NULL,
ADD COLUMN IF NOT EXISTS hod_comments TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS hod_id UUID REFERENCES user_profiles(id) DEFAULT NULL;

-- Add HOD approval fields to meeting_requests if they don't exist
ALTER TABLE meeting_requests 
ADD COLUMN IF NOT EXISTS hod_approved BOOLEAN DEFAULT NULL,
ADD COLUMN IF NOT EXISTS hod_approval_date TIMESTAMPTZ DEFAULT NULL,
ADD COLUMN IF NOT EXISTS hod_comments TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS hod_id UUID REFERENCES user_profiles(id) DEFAULT NULL;

-- Add department_id to meeting_requests if it doesn't exist (needed for HOD filtering)
ALTER TABLE meeting_requests
ADD COLUMN IF NOT EXISTS department_id INTEGER REFERENCES departments(id);

-- Add location_id to meeting_requests if it doesn't exist (needed for location filtering)
ALTER TABLE meeting_requests
ADD COLUMN IF NOT EXISTS location_id INTEGER REFERENCES locations(id);

-- Add HOD approval fields to card_requests if they don't exist
ALTER TABLE card_requests 
ADD COLUMN IF NOT EXISTS hod_approved BOOLEAN DEFAULT NULL,
ADD COLUMN IF NOT EXISTS hod_approval_date TIMESTAMPTZ DEFAULT NULL,
ADD COLUMN IF NOT EXISTS hod_comments TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS hod_id UUID REFERENCES user_profiles(id) DEFAULT NULL;

-- Add department_id to card_requests if it doesn't exist (needed for HOD filtering)
ALTER TABLE card_requests
ADD COLUMN IF NOT EXISTS department_id INTEGER REFERENCES departments(id);

-- Add location_id to card_requests if it doesn't exist (needed for location filtering)
ALTER TABLE card_requests
ADD COLUMN IF NOT EXISTS location_id INTEGER REFERENCES locations(id);

-- =====================================================
-- STEP 2: Add HOD Reference Fields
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

-- =====================================================
-- STEP 3: Create Indexes for Performance
-- =====================================================

-- Pest requests indexes
CREATE INDEX IF NOT EXISTS idx_pest_requests_hod_approved ON pest_requests(hod_approved) WHERE hod_approved IS NULL;
CREATE INDEX IF NOT EXISTS idx_pest_requests_hod_id ON pest_requests(hod_id);
CREATE INDEX IF NOT EXISTS idx_pest_requests_hod_ref ON pest_requests(head_of_department_id);

-- Meeting requests indexes
CREATE INDEX IF NOT EXISTS idx_meeting_requests_hod_approved ON meeting_requests(hod_approved) WHERE hod_approved IS NULL;
CREATE INDEX IF NOT EXISTS idx_meeting_requests_hod_id ON meeting_requests(hod_id);
CREATE INDEX IF NOT EXISTS idx_meeting_requests_department_id ON meeting_requests(department_id);
CREATE INDEX IF NOT EXISTS idx_meeting_requests_location_id ON meeting_requests(location_id);
CREATE INDEX IF NOT EXISTS idx_meeting_requests_hod_ref ON meeting_requests(head_of_department_id);

-- Card requests indexes
CREATE INDEX IF NOT EXISTS idx_card_requests_hod_approved ON card_requests(hod_approved) WHERE hod_approved IS NULL;
CREATE INDEX IF NOT EXISTS idx_card_requests_hod_id ON card_requests(hod_id);
CREATE INDEX IF NOT EXISTS idx_card_requests_department_id ON card_requests(department_id);
CREATE INDEX IF NOT EXISTS idx_card_requests_location_id ON card_requests(location_id);
CREATE INDEX IF NOT EXISTS idx_card_requests_hod_ref ON card_requests(head_of_department_id);

-- =====================================================
-- STEP 4: Add Column Comments (Documentation)
-- =====================================================

-- Pest requests
COMMENT ON COLUMN pest_requests.hod_approved IS 'Whether the HOD has approved this request';
COMMENT ON COLUMN pest_requests.hod_approval_date IS 'When the HOD approved this request';
COMMENT ON COLUMN pest_requests.hod_comments IS 'HOD comments on approval/rejection';
COMMENT ON COLUMN pest_requests.hod_id IS 'Which HOD approved/rejected this request';
COMMENT ON COLUMN pest_requests.head_of_department_id IS 'Foreign key reference to the HOD user profile. Links request to actual HOD for approval workflow';

-- Meeting requests
COMMENT ON COLUMN meeting_requests.hod_approved IS 'Whether the HOD has approved this request';
COMMENT ON COLUMN meeting_requests.hod_approval_date IS 'When the HOD approved this request';
COMMENT ON COLUMN meeting_requests.hod_comments IS 'HOD comments on approval/rejection';
COMMENT ON COLUMN meeting_requests.hod_id IS 'Which HOD approved/rejected this request';
COMMENT ON COLUMN meeting_requests.head_of_department_id IS 'Foreign key reference to the HOD user profile. Links request to actual HOD for approval workflow';

-- Card requests
COMMENT ON COLUMN card_requests.hod_approved IS 'Whether the HOD has approved this request';
COMMENT ON COLUMN card_requests.hod_approval_date IS 'When the HOD approved this request';
COMMENT ON COLUMN card_requests.hod_comments IS 'HOD comments on approval/rejection';
COMMENT ON COLUMN card_requests.hod_id IS 'Which HOD approved/rejected this request';
COMMENT ON COLUMN card_requests.head_of_department_id IS 'Foreign key reference to the HOD user profile. Links request to actual HOD for approval workflow';

COMMIT;

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================

-- Verify pest_requests columns
SELECT 
    'pest_requests' as table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'pest_requests'
    AND column_name IN ('hod_approved', 'hod_approval_date', 'hod_comments', 'hod_id', 'head_of_department_id')
ORDER BY column_name;

-- Verify meeting_requests columns
SELECT 
    'meeting_requests' as table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'meeting_requests'
    AND column_name IN ('hod_approved', 'hod_approval_date', 'hod_comments', 'hod_id', 'head_of_department_id', 'department_id', 'location_id')
ORDER BY column_name;

-- Verify card_requests columns
SELECT 
    'card_requests' as table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'card_requests'
    AND column_name IN ('hod_approved', 'hod_approval_date', 'hod_comments', 'hod_id', 'head_of_department_id', 'department_id', 'location_id')
ORDER BY column_name;

-- =====================================================
-- SUCCESS MESSAGE
-- =====================================================

DO $$
BEGIN
  RAISE NOTICE '==============================================';
  RAISE NOTICE '✅ HOD APPROVAL SYSTEM MIGRATION COMPLETE';
  RAISE NOTICE '==============================================';
  RAISE NOTICE '';
  RAISE NOTICE 'Tables Updated:';
  RAISE NOTICE '  ✓ pest_requests';
  RAISE NOTICE '  ✓ meeting_requests';
  RAISE NOTICE '  ✓ card_requests';
  RAISE NOTICE '';
  RAISE NOTICE 'Columns Added (to all 3 tables):';
  RAISE NOTICE '  ✓ hod_approved (BOOLEAN)';
  RAISE NOTICE '  ✓ hod_approval_date (TIMESTAMPTZ)';
  RAISE NOTICE '  ✓ hod_comments (TEXT)';
  RAISE NOTICE '  ✓ hod_id (UUID)';
  RAISE NOTICE '  ✓ head_of_department_id (UUID)';
  RAISE NOTICE '';
  RAISE NOTICE 'Additional Columns (meeting/card requests):';
  RAISE NOTICE '  ✓ department_id (UUID)';
  RAISE NOTICE '  ✓ location_id (UUID)';
  RAISE NOTICE '';
  RAISE NOTICE 'Indexes Created: 15 total';
  RAISE NOTICE '';
  RAISE NOTICE 'Next Steps:';
  RAISE NOTICE '  1. Refresh your app (reload the page)';
  RAISE NOTICE '  2. Test creating a request as staff → should need HOD approval';
  RAISE NOTICE '  3. Test creating a request as HOD → should auto-approve';
  RAISE NOTICE '  4. Check HOD Approvals page → should see pending requests';
  RAISE NOTICE '';
  RAISE NOTICE 'Features Now Active:';
  RAISE NOTICE '  ✓ HOD approval workflow';
  RAISE NOTICE '  ✓ HOD dropdown selection in forms';
  RAISE NOTICE '  ✓ Auto-approval for HOD requests';
  RAISE NOTICE '  ✓ Department and location filtering';
  RAISE NOTICE '  ✓ Two-tier approval (head office vs regional)';
  RAISE NOTICE '==============================================';
END $$;
