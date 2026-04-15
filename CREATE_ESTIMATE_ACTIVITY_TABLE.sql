-- Create table to track who is currently viewing/working on estimates
CREATE TABLE IF NOT EXISTS estimate_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  estimate_id UUID NOT NULL REFERENCES estimates_table(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  user_email TEXT NOT NULL,
  activity_type TEXT NOT NULL CHECK (activity_type IN ('viewing', 'editing', 'generating_invoice')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_active_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  
  CONSTRAINT unique_active_user_estimate UNIQUE (estimate_id, user_id, activity_type)
);

-- Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_estimate_activity_estimate ON estimate_activity(estimate_id);
CREATE INDEX IF NOT EXISTS idx_estimate_activity_user ON estimate_activity(user_id);
CREATE INDEX IF NOT EXISTS idx_estimate_activity_active ON estimate_activity(estimate_id, ended_at) WHERE ended_at IS NULL;

-- Automatically clean up stale activities (older than 30 minutes with no updates)
CREATE OR REPLACE FUNCTION cleanup_stale_estimate_activities()
RETURNS void AS $$
BEGIN
  UPDATE estimate_activity
  SET ended_at = NOW()
  WHERE ended_at IS NULL 
    AND last_active_at < NOW() - INTERVAL '30 minutes';
END;
$$ LANGUAGE plpgsql;

-- Create a trigger to run cleanup periodically (you can also call this via cron)
COMMENT ON FUNCTION cleanup_stale_estimate_activities() IS 'Automatically marks activities as ended if they have been inactive for more than 30 minutes';

-- Enable RLS
ALTER TABLE estimate_activity ENABLE ROW LEVEL SECURITY;

-- Policy: Users can see all active activities (for awareness)
CREATE POLICY "Users can view all estimate activities"
  ON estimate_activity
  FOR SELECT
  USING (true);

-- Policy: Users can insert their own activities
CREATE POLICY "Users can track their own activities"
  ON estimate_activity
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can update their own activities
CREATE POLICY "Users can update their own activities"
  ON estimate_activity
  FOR UPDATE
  USING (auth.uid() = user_id);
