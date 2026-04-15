-- =====================================================
-- FIX: Head Office Marketing Approval Gate for JCR Input
-- Run this in Supabase SQL editor BEFORE deploying code
-- =====================================================
-- Purpose
-- 1. Track whether an estimate requires Head Office marketing approval
-- 2. Block JCR input until the Head Office marketing module head approves
-- 3. Record who approved and when for audit purposes
-- =====================================================

DO $$
BEGIN
  -- Flag whether this estimate must wait for Head Office marketing approval
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'estimates_table' 
      AND column_name = 'ho_marketing_requires_approval'
  ) THEN
    ALTER TABLE estimates_table
      ADD COLUMN ho_marketing_requires_approval BOOLEAN DEFAULT FALSE;
    RAISE NOTICE 'Added ho_marketing_requires_approval column to estimates_table';
  ELSE
    RAISE NOTICE 'Column ho_marketing_requires_approval already exists';
  END IF;

  -- Current approval status (pending, approved, rejected, not_required)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'estimates_table' 
      AND column_name = 'ho_marketing_approval_status'
  ) THEN
    ALTER TABLE estimates_table
      ADD COLUMN ho_marketing_approval_status VARCHAR(20) DEFAULT 'pending'
        CHECK (ho_marketing_approval_status IN ('pending', 'approved', 'rejected', 'not_required'));
    RAISE NOTICE 'Added ho_marketing_approval_status column';
  ELSE
    RAISE NOTICE 'Column ho_marketing_approval_status already exists';
  END IF;

  -- Reference to the module head that approved the estimate
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'estimates_table' 
      AND column_name = 'ho_marketing_approved_by'
  ) THEN
    ALTER TABLE estimates_table
      ADD COLUMN ho_marketing_approved_by UUID REFERENCES user_profiles(id);
    RAISE NOTICE 'Added ho_marketing_approved_by column';
  ELSE
    RAISE NOTICE 'Column ho_marketing_approved_by already exists';
  END IF;

  -- Timestamp of approval
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'estimates_table' 
      AND column_name = 'ho_marketing_approved_at'
  ) THEN
    ALTER TABLE estimates_table
      ADD COLUMN ho_marketing_approved_at TIMESTAMPTZ;
    RAISE NOTICE 'Added ho_marketing_approved_at column';
  ELSE
    RAISE NOTICE 'Column ho_marketing_approved_at already exists';
  END IF;

  -- Optional notes captured during approval/rejection
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'estimates_table' 
      AND column_name = 'ho_marketing_approval_notes'
  ) THEN
    ALTER TABLE estimates_table
      ADD COLUMN ho_marketing_approval_notes TEXT;
    RAISE NOTICE 'Added ho_marketing_approval_notes column';
  ELSE
    RAISE NOTICE 'Column ho_marketing_approval_notes already exists';
  END IF;
END $$;

-- Helpful index for dashboards / approval queues
CREATE INDEX IF NOT EXISTS idx_estimates_ho_marketing_status
  ON estimates_table(ho_marketing_approval_status)
  WHERE ho_marketing_requires_approval = TRUE;

SELECT '✅ Head Office marketing approval columns verified' AS status;
