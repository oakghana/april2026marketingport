-- =====================================================
-- ADD COMPLETION STATUS TO MARKETING ASSIGNMENTS
-- =====================================================
-- This adds completion tracking for assigned tasks

-- Add completion status columns to marketing_team_assignments
ALTER TABLE public.marketing_team_assignments
ADD COLUMN IF NOT EXISTS completion_status TEXT DEFAULT 'pending' CHECK (completion_status IN ('pending', 'completed', 'approved')),
ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS completed_by UUID REFERENCES public.user_profiles(id),
ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES public.user_profiles(id),
ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS completion_notes TEXT;

-- Add comments
COMMENT ON COLUMN public.marketing_team_assignments.completion_status IS 'Status: pending (not done), completed (marked by staff), approved (confirmed by head)';
COMMENT ON COLUMN public.marketing_team_assignments.completed_at IS 'When the assigned staff marked task as completed';
COMMENT ON COLUMN public.marketing_team_assignments.completed_by IS 'Staff member who marked task as completed';
COMMENT ON COLUMN public.marketing_team_assignments.approved_by IS 'Marketing Head who approved the completion';
COMMENT ON COLUMN public.marketing_team_assignments.approved_at IS 'When the Marketing Head approved the completion';
COMMENT ON COLUMN public.marketing_team_assignments.completion_notes IS 'Notes from staff when marking as completed';

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_marketing_assignments_completion 
ON public.marketing_team_assignments(completion_status, assigned_to);

-- Grant permissions
GRANT SELECT, UPDATE ON public.marketing_team_assignments TO authenticated;

-- Verify the changes
SELECT 
  column_name, 
  data_type, 
  column_default,
  is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'marketing_team_assignments'
  AND column_name IN ('completion_status', 'completed_at', 'completed_by', 'approved_by', 'approved_at', 'completion_notes')
ORDER BY ordinal_position;

-- Check existing data
SELECT 
  id,
  request_type,
  assigned_to,
  completion_status,
  created_at
FROM public.marketing_team_assignments
LIMIT 5;
