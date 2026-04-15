-- =====================================================
-- SAFETY SCRIPT: ENSURE marketing_approved COLUMNS EXIST
-- Run this before ADD_PERFORMANCE_INDEXES.sql if the column is missing
-- =====================================================

DO $$
DECLARE
  column_exists BOOLEAN;
BEGIN
  -- meeting_requests.marketing_approved
  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'meeting_requests'
      AND column_name = 'marketing_approved'
  ) INTO column_exists;

  IF NOT column_exists THEN
    RAISE NOTICE 'Adding marketing_approved column to meeting_requests...';
    ALTER TABLE meeting_requests
      ADD COLUMN marketing_approved BOOLEAN NOT NULL DEFAULT false,
      ADD COLUMN marketing_approved_by UUID,
      ADD COLUMN marketing_approved_at TIMESTAMPTZ;
  END IF;

  -- card_requests.marketing_approved
  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'card_requests'
      AND column_name = 'marketing_approved'
  ) INTO column_exists;

  IF NOT column_exists THEN
    RAISE NOTICE 'Adding marketing_approved column to card_requests...';
    ALTER TABLE card_requests
      ADD COLUMN marketing_approved BOOLEAN NOT NULL DEFAULT false,
      ADD COLUMN marketing_approved_by UUID,
      ADD COLUMN marketing_approved_at TIMESTAMPTZ;
  END IF;

  -- pest_requests.marketing_approved (for completeness)
  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'pest_requests'
      AND column_name = 'marketing_approved'
  ) INTO column_exists;

  IF NOT column_exists THEN
    RAISE NOTICE 'Adding marketing_approved column to pest_requests...';
    ALTER TABLE pest_requests
      ADD COLUMN marketing_approved BOOLEAN NOT NULL DEFAULT false,
      ADD COLUMN marketing_approved_by UUID,
      ADD COLUMN marketing_approved_at TIMESTAMPTZ;
  END IF;
END $$;

-- Optional: create indexes once columns exist
CREATE INDEX IF NOT EXISTS idx_meeting_requests_marketing_status ON meeting_requests(marketing_approved);
CREATE INDEX IF NOT EXISTS idx_card_requests_marketing_status ON card_requests(marketing_approved);
CREATE INDEX IF NOT EXISTS idx_pest_requests_marketing_status ON pest_requests(marketing_approved);
