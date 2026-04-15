-- Create workflow history tracking table
-- This table tracks all status changes for requests across the system

CREATE TABLE IF NOT EXISTS workflow_history (
  id SERIAL PRIMARY KEY,
  request_id INTEGER NOT NULL,
  request_type TEXT NOT NULL CHECK (request_type IN ('pest_request', 'card_request', 'meeting_request')),
  from_stage TEXT,
  to_stage TEXT NOT NULL,
  changed_by UUID REFERENCES user_profiles(id),
  changed_by_name TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes separately (PostgreSQL syntax)
CREATE INDEX IF NOT EXISTS idx_workflow_history_request ON workflow_history (request_id, request_type);
CREATE INDEX IF NOT EXISTS idx_workflow_history_date ON workflow_history (created_at);
CREATE INDEX IF NOT EXISTS idx_workflow_history_user ON workflow_history (changed_by);

-- Add comments for documentation
COMMENT ON TABLE workflow_history IS 'Tracks all workflow status changes for requests';
COMMENT ON COLUMN workflow_history.request_id IS 'ID of the request (pest_request.id, card_request.id, etc)';
COMMENT ON COLUMN workflow_history.request_type IS 'Type of request: pest_request, card_request, meeting_request';
COMMENT ON COLUMN workflow_history.from_stage IS 'Previous workflow stage';
COMMENT ON COLUMN workflow_history.to_stage IS 'New workflow stage';
COMMENT ON COLUMN workflow_history.changed_by IS 'User ID who made the change';
COMMENT ON COLUMN workflow_history.changed_by_name IS 'Display name of user who made the change';
COMMENT ON COLUMN workflow_history.notes IS 'Optional notes about the status change';

-- Add workflow status columns to pest_requests table if not exists
ALTER TABLE pest_requests 
ADD COLUMN IF NOT EXISTS current_workflow_stage TEXT DEFAULT 'submitted',
ADD COLUMN IF NOT EXISTS workflow_updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS estimated_completion_date DATE,
ADD COLUMN IF NOT EXISTS is_workflow_overdue BOOLEAN DEFAULT FALSE;

-- Add comments
COMMENT ON COLUMN pest_requests.current_workflow_stage IS 'Current stage in the workflow process';
COMMENT ON COLUMN pest_requests.workflow_updated_at IS 'When the workflow stage was last updated';
COMMENT ON COLUMN pest_requests.estimated_completion_date IS 'Estimated date for request completion';
COMMENT ON COLUMN pest_requests.is_workflow_overdue IS 'Whether the request is overdue based on stage timelines';

-- Create function to automatically update workflow_updated_at
CREATE OR REPLACE FUNCTION update_workflow_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.current_workflow_stage IS DISTINCT FROM OLD.current_workflow_stage THEN
    NEW.workflow_updated_at = NOW();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update timestamp
DROP TRIGGER IF EXISTS trigger_update_workflow_timestamp ON pest_requests;
CREATE TRIGGER trigger_update_workflow_timestamp
  BEFORE UPDATE ON pest_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_workflow_timestamp();

-- Initialize existing requests with workflow data
UPDATE pest_requests 
SET 
  current_workflow_stage = CASE 
    WHEN status = 'completed' THEN 'completed'
    WHEN status = 'approved' AND assigned_to IS NOT NULL THEN 'assigned'
    WHEN status = 'approved' THEN 'hod_approved'
    WHEN status = 'pending' THEN 'pending_hod'
    ELSE 'submitted'
  END,
  workflow_updated_at = COALESCE(updated_at, created_at),
  estimated_completion_date = (created_at + INTERVAL '7 days')::date
WHERE current_workflow_stage = 'submitted';

-- Create initial workflow history entries for existing requests
INSERT INTO workflow_history (request_id, request_type, to_stage, changed_by, changed_by_name, notes, created_at)
SELECT 
  pr.id,
  'pest_request',
  CASE 
    WHEN pr.status = 'completed' THEN 'completed'
    WHEN pr.status = 'approved' AND pr.assigned_to IS NOT NULL THEN 'assigned'
    WHEN pr.status = 'approved' THEN 'hod_approved'
    WHEN pr.status = 'pending' THEN 'pending_hod'
    ELSE 'submitted'
  END,
  pr.requested_by,
  COALESCE(up.full_name, 'System'),
  'Initial status from migration',
  pr.created_at
FROM pest_requests pr
LEFT JOIN user_profiles up ON up.id = pr.requested_by
WHERE NOT EXISTS (
  SELECT 1 FROM workflow_history wh 
  WHERE wh.request_id = pr.id AND wh.request_type = 'pest_request'
);

-- Create view for easy workflow status reporting
CREATE OR REPLACE VIEW workflow_status_summary AS
SELECT 
  pr.id,
  pr.service_type,
  pr.custom_client_name,
  pr.current_workflow_stage,
  pr.workflow_updated_at,
  pr.estimated_completion_date,
  pr.is_workflow_overdue,
  pr.created_at as request_submitted_at,
  
  -- Days since submission
  EXTRACT(DAY FROM NOW() - pr.created_at) as days_since_submitted,
  
  -- Days since last update
  EXTRACT(DAY FROM NOW() - pr.workflow_updated_at) as days_since_last_update,
  
  -- Progress percentage
  CASE pr.current_workflow_stage
    WHEN 'submitted' THEN 8
    WHEN 'pending_hod' THEN 16
    WHEN 'hod_approved' THEN 25
    WHEN 'assigned' THEN 33
    WHEN 'estimate_draft' THEN 41
    WHEN 'estimate_pending' THEN 50
    WHEN 'estimate_approved' THEN 58
    WHEN 'invoice_generated' THEN 66
    WHEN 'invoice_sent' THEN 75
    WHEN 'payment_partial' THEN 83
    WHEN 'payment_completed' THEN 91
    WHEN 'completed' THEN 100
    ELSE 0
  END as progress_percentage,
  
  -- Latest workflow history entry
  wh.notes as latest_notes,
  wh.changed_by_name as latest_changed_by,
  
  -- Assigned staff info
  up.full_name as assigned_to_name,
  up.email as assigned_to_email,
  
  -- Location info
  loc.name as location_name,
  loc.region as location_region
  
FROM pest_requests pr
LEFT JOIN workflow_history wh ON wh.request_id = pr.id 
  AND wh.request_type = 'pest_request'
  AND wh.created_at = (
    SELECT MAX(created_at) FROM workflow_history wh2 
    WHERE wh2.request_id = pr.id AND wh2.request_type = 'pest_request'
  )
LEFT JOIN user_profiles up ON up.id = pr.assigned_to
LEFT JOIN locations loc ON loc.id = pr.location_id;

-- Grant permissions
GRANT ALL ON workflow_history TO authenticated;
GRANT ALL ON workflow_status_summary TO authenticated;

-- Verify the migration
SELECT 
  'Total requests' as metric,
  COUNT(*) as value
FROM pest_requests
UNION ALL
SELECT 
  'Workflow history entries' as metric,
  COUNT(*) as value
FROM workflow_history
UNION ALL
SELECT 
  'Requests with current stage' as metric,
  COUNT(*) as value
FROM pest_requests 
WHERE current_workflow_stage IS NOT NULL;

-- Show sample workflow status
SELECT 
  id,
  service_type,
  current_workflow_stage,
  progress_percentage,
  days_since_submitted,
  is_workflow_overdue
FROM workflow_status_summary
ORDER BY request_submitted_at DESC
LIMIT 5;
