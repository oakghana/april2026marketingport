-- =====================================================
-- CRITICAL: Add Missing Approval Columns to estimates_table
-- Run this in Supabase SQL Editor IMMEDIATELY
-- =====================================================
-- This adds the approval tracking columns that the application expects
-- =====================================================

DO $$
BEGIN
  -- Add approval notes column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'estimates_table' 
      AND column_name = 'ho_marketing_approval_notes'
  ) THEN
    ALTER TABLE estimates_table
      ADD COLUMN ho_marketing_approval_notes TEXT;
    RAISE NOTICE '✅ Added ho_marketing_approval_notes column';
  ELSE
    RAISE NOTICE '⏭️  Column ho_marketing_approval_notes already exists';
  END IF;

  -- Add approved_by reference column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'estimates_table' 
      AND column_name = 'ho_marketing_approved_by'
  ) THEN
    ALTER TABLE estimates_table
      ADD COLUMN ho_marketing_approved_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL;
    RAISE NOTICE '✅ Added ho_marketing_approved_by column';
  ELSE
    RAISE NOTICE '⏭️  Column ho_marketing_approved_by already exists';
  END IF;

  -- Add approval timestamp column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'estimates_table' 
      AND column_name = 'ho_marketing_approved_at'
  ) THEN
    ALTER TABLE estimates_table
      ADD COLUMN ho_marketing_approved_at TIMESTAMPTZ;
    RAISE NOTICE '✅ Added ho_marketing_approved_at column';
  ELSE
    RAISE NOTICE '⏭️  Column ho_marketing_approved_at already exists';
  END IF;

END $$;

-- Verify the columns were added
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'estimates_table'
  AND column_name IN (
    'ho_marketing_approval_notes',
    'ho_marketing_approved_by', 
    'ho_marketing_approved_at'
  )
ORDER BY column_name;

SELECT '✅ Approval columns verification complete' AS status;
