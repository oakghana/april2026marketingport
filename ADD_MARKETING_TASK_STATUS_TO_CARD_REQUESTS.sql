-- Add marketing task tracking fields for card requests so head office and regional marketing staff
-- can mark work as pending or completed without editing client-submitted data.
-- Run this script inside the Supabase SQL editor.

ALTER TABLE card_requests
  ADD COLUMN IF NOT EXISTS marketing_task_status VARCHAR(50) DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS marketing_task_notes TEXT,
  ADD COLUMN IF NOT EXISTS marketing_completed_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS marketing_completed_by UUID REFERENCES user_profiles(id);

-- Ensure existing rows have a default status value.
UPDATE card_requests
SET marketing_task_status = COALESCE(marketing_task_status, 'pending')
WHERE marketing_task_status IS NULL;
