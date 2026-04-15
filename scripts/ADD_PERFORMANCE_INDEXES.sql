-- =====================================================
-- ADD PERFORMANCE INDEXES FOR MARKETING MODULE
-- Run this in Supabase SQL Editor
-- =====================================================

-- CRITICAL: These indexes significantly improve query performance for marketing staff lookups

-- 1. Index on user_profiles.role_id (used in marketing staff filtering)
CREATE INDEX IF NOT EXISTS idx_user_profiles_role_id 
ON user_profiles(role_id) 
WHERE is_active = true;

-- 2. Composite index for location + role filtering (regional marketing)
CREATE INDEX IF NOT EXISTS idx_user_profiles_location_role 
ON user_profiles(location_id, role_id) 
WHERE is_active = true;

-- 3. Index on user_profiles.is_active for faster active user queries
CREATE INDEX IF NOT EXISTS idx_user_profiles_is_active 
ON user_profiles(is_active);

-- 4. Index on marketing_team_assignments for faster assignment lookups
CREATE INDEX IF NOT EXISTS idx_marketing_assignments_assigned_to 
ON marketing_team_assignments(assigned_to);

CREATE INDEX IF NOT EXISTS idx_marketing_assignments_request_type 
ON marketing_team_assignments(request_type, assigned_to);

-- 5. Composite index for pest requests - marketing module queries
CREATE INDEX IF NOT EXISTS idx_pest_requests_status_marketing 
ON pest_requests(status, marketing_approved) 
WHERE is_from_non_staff = false;

-- 6. Composite index for meeting requests - marketing module queries
CREATE INDEX IF NOT EXISTS idx_meeting_requests_status_marketing 
ON meeting_requests(status, marketing_approved);

-- 7. Composite index for card requests - marketing module queries
CREATE INDEX IF NOT EXISTS idx_card_requests_status_marketing 
ON card_requests(status, marketing_approved);

-- 8. Index on roles.name for faster role lookups
CREATE INDEX IF NOT EXISTS idx_roles_name 
ON roles(name);

-- Verification
SELECT 
    '✅ PERFORMANCE INDEXES CREATED!' as status,
    'Marketing module queries should now be significantly faster' as message;

-- Show all indexes on user_profiles table
SELECT 
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename = 'user_profiles'
ORDER BY indexname;
