-- Regional Marketing Request Claiming System
-- Run this in your Supabase SQL Editor

-- ============================================
-- 1. ADD CLAIM FIELDS TO REQUEST TABLES
-- ============================================

-- Pest Requests
ALTER TABLE pest_requests 
ADD COLUMN IF NOT EXISTS claimed_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS claimed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS claim_expires_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS claimed_by_name TEXT;

-- Meeting Requests
ALTER TABLE meeting_requests 
ADD COLUMN IF NOT EXISTS claimed_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS claimed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS claim_expires_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS claimed_by_name TEXT;

-- Card Requests
ALTER TABLE card_requests 
ADD COLUMN IF NOT EXISTS claimed_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS claimed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS claim_expires_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS claimed_by_name TEXT;

-- ============================================
-- 2. CREATE INDEXES FOR PERFORMANCE
-- ============================================

CREATE INDEX IF NOT EXISTS idx_pest_requests_claimed_by ON pest_requests(claimed_by);
CREATE INDEX IF NOT EXISTS idx_pest_requests_claim_expires ON pest_requests(claim_expires_at) WHERE claimed_by IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_meeting_requests_claimed_by ON meeting_requests(claimed_by);
CREATE INDEX IF NOT EXISTS idx_meeting_requests_claim_expires ON meeting_requests(claim_expires_at) WHERE claimed_by IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_card_requests_claimed_by ON card_requests(claimed_by);
CREATE INDEX IF NOT EXISTS idx_card_requests_claim_expires ON card_requests(claim_expires_at) WHERE claimed_by IS NOT NULL;

-- ============================================
-- 3. CREATE FUNCTION TO AUTO-RELEASE EXPIRED CLAIMS
-- ============================================

CREATE OR REPLACE FUNCTION release_expired_claims()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  -- Release expired pest request claims
  UPDATE pest_requests
  SET 
    claimed_by = NULL,
    claimed_at = NULL,
    claim_expires_at = NULL,
    claimed_by_name = NULL
  WHERE 
    claimed_by IS NOT NULL 
    AND claim_expires_at < NOW();

  -- Release expired meeting request claims
  UPDATE meeting_requests
  SET 
    claimed_by = NULL,
    claimed_at = NULL,
    claim_expires_at = NULL,
    claimed_by_name = NULL
  WHERE 
    claimed_by IS NOT NULL 
    AND claim_expires_at < NOW();

  -- Release expired card request claims
  UPDATE card_requests
  SET 
    claimed_by = NULL,
    claimed_at = NULL,
    claim_expires_at = NULL,
    claimed_by_name = NULL
  WHERE 
    claimed_by IS NOT NULL 
    AND claim_expires_at < NOW();

  RAISE NOTICE 'Expired claims released successfully';
END;
$$;

-- ============================================
-- 4. CREATE CRON JOB TO RUN EVERY HOUR
-- ============================================

-- Note: Requires pg_cron extension (available in Supabase Pro+)
-- If you don't have pg_cron, you can call this function manually or from your app

-- Enable pg_cron extension (run once)
-- CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule the function to run every hour
-- SELECT cron.schedule(
--   'release-expired-claims',
--   '0 * * * *', -- Every hour
--   $$SELECT release_expired_claims()$$
-- );

-- ============================================
-- 5. CREATE HELPER FUNCTION TO CHECK IF USER CAN CLAIM
-- ============================================

CREATE OR REPLACE FUNCTION can_claim_request(
  p_table_name TEXT,
  p_request_id UUID,
  p_user_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
  v_claimed_by UUID;
  v_claim_expires_at TIMESTAMPTZ;
BEGIN
  -- Get claim info based on table name
  EXECUTE format(
    'SELECT claimed_by, claim_expires_at FROM %I WHERE id = $1',
    p_table_name
  ) INTO v_claimed_by, v_claim_expires_at
  USING p_request_id;

  -- Request not found
  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  -- Not claimed by anyone
  IF v_claimed_by IS NULL THEN
    RETURN TRUE;
  END IF;

  -- Claimed by current user
  IF v_claimed_by = p_user_id THEN
    RETURN TRUE;
  END IF;

  -- Claimed by someone else but expired
  IF v_claim_expires_at < NOW() THEN
    RETURN TRUE;
  END IF;

  -- Claimed by someone else and not expired
  RETURN FALSE;
END;
$$;

-- ============================================
-- 6. UPDATE RLS POLICIES FOR REGIONAL MARKETING
-- ============================================

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "regional_marketing_update_own_claims_pest" ON pest_requests;
DROP POLICY IF EXISTS "regional_marketing_update_own_claims_meeting" ON meeting_requests;
DROP POLICY IF EXISTS "regional_marketing_update_own_claims_card" ON card_requests;

CREATE POLICY "regional_marketing_update_own_claims_pest" 
ON pest_requests
FOR UPDATE
USING (
  (
    -- Head office marketing: user must be assigned
    EXISTS (
      SELECT 1
      FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('marketing-head-office', 'marketing-head')
    )
    AND assigned_to = auth.uid()
  )
  OR
  (
    -- Regional marketing: must have active claim
    EXISTS (
      SELECT 1
      FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name = 'regional-marketing'
    )
    AND claimed_by = auth.uid()
    AND claim_expires_at > NOW()
  )
  OR
  (
    -- Admin/HOD can update any record
    EXISTS (
      SELECT 1
      FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'hod', 'regional-hod')
    )
  )
);

-- Meeting Requests: Regional marketing can only update their own claims
CREATE POLICY "regional_marketing_update_own_claims_meeting" 
ON meeting_requests
FOR UPDATE
USING (
  (
    -- Head office marketing: can update meetings
    EXISTS (
      SELECT 1
      FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('marketing-head-office', 'marketing-head')
    )
  )
  OR
  (
    -- Regional marketing: must have active claim
    EXISTS (
      SELECT 1
      FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name = 'regional-marketing'
    )
    AND claimed_by = auth.uid()
    AND claim_expires_at > NOW()
  )
  OR
  (
    -- Admin/HOD can update any record
    EXISTS (
      SELECT 1
      FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'hod', 'regional-hod')
    )
  )
);

-- Card Requests: Regional marketing can only update their own claims
CREATE POLICY "regional_marketing_update_own_claims_card" 
ON card_requests
FOR UPDATE
USING (
  (
    -- Head office marketing: can update card requests
    EXISTS (
      SELECT 1
      FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('marketing-head-office', 'marketing-head')
    )
  )
  OR
  (
    -- Regional marketing: must have active claim
    EXISTS (
      SELECT 1
      FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name = 'regional-marketing'
    )
    AND claimed_by = auth.uid()
    AND claim_expires_at > NOW()
  )
  OR
  (
    -- Admin/HOD can update any record
    EXISTS (
      SELECT 1
      FROM user_profiles up
      JOIN roles r ON r.id = up.role_id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'hod', 'regional-hod')
    )
  )
);

-- ============================================
-- 7. VERIFICATION QUERIES
-- ============================================

-- Check if columns were added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'pest_requests' 
  AND column_name IN ('claimed_by', 'claimed_at', 'claim_expires_at', 'claimed_by_name');

-- Check indexes
SELECT indexname, indexdef 
FROM pg_indexes 
WHERE tablename IN ('pest_requests', 'meeting_requests', 'card_requests')
  AND indexname LIKE '%claim%';

-- Example: Uncomment and replace with real UUIDs to test manually
-- SELECT can_claim_request('pest_requests', '00000000-0000-4000-8000-000000000000', '11111111-1111-4111-8111-111111111111');

-- ============================================
-- ROLLBACK (if needed)
-- ============================================

-- To rollback these changes:
/*
-- Drop policies
DROP POLICY IF EXISTS "regional_marketing_update_own_claims_pest" ON pest_requests;
DROP POLICY IF EXISTS "regional_marketing_update_own_claims_meeting" ON meeting_requests;
DROP POLICY IF EXISTS "regional_marketing_update_own_claims_card" ON card_requests;

-- Drop functions
DROP FUNCTION IF EXISTS can_claim_request(TEXT, UUID, UUID);
DROP FUNCTION IF EXISTS release_expired_claims();

-- Drop indexes
DROP INDEX IF EXISTS idx_pest_requests_claimed_by;
DROP INDEX IF EXISTS idx_pest_requests_claim_expires;
DROP INDEX IF EXISTS idx_meeting_requests_claimed_by;
DROP INDEX IF EXISTS idx_meeting_requests_claim_expires;
DROP INDEX IF EXISTS idx_card_requests_claimed_by;
DROP INDEX IF EXISTS idx_card_requests_claim_expires;

-- Drop columns
ALTER TABLE pest_requests DROP COLUMN IF EXISTS claimed_by, DROP COLUMN IF EXISTS claimed_at, DROP COLUMN IF EXISTS claim_expires_at, DROP COLUMN IF EXISTS claimed_by_name;
ALTER TABLE meeting_requests DROP COLUMN IF EXISTS claimed_by, DROP COLUMN IF EXISTS claimed_at, DROP COLUMN IF EXISTS claim_expires_at, DROP COLUMN IF EXISTS claimed_by_name;
ALTER TABLE card_requests DROP COLUMN IF EXISTS claimed_by, DROP COLUMN IF EXISTS claimed_at, DROP COLUMN IF EXISTS claim_expires_at, DROP COLUMN IF EXISTS claimed_by_name;
*/
