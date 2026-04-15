-- Add completion notification tracking columns to all request tables
-- This allows us to track when users have been notified and viewed completion notifications

-- Pest Requests
ALTER TABLE pest_requests 
ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS completed_by UUID REFERENCES user_profiles(id),
ADD COLUMN IF NOT EXISTS completion_notes TEXT,
ADD COLUMN IF NOT EXISTS completion_notified BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS notification_viewed_at TIMESTAMPTZ;

-- Card Requests
ALTER TABLE card_requests
ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS completed_by UUID REFERENCES user_profiles(id),
ADD COLUMN IF NOT EXISTS completion_notes TEXT,
ADD COLUMN IF NOT EXISTS completion_notified BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS notification_viewed_at TIMESTAMPTZ;

-- Flight Requests
ALTER TABLE flight_requests
ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS completed_by UUID REFERENCES user_profiles(id),
ADD COLUMN IF NOT EXISTS completion_notes TEXT,
ADD COLUMN IF NOT EXISTS completion_notified BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS notification_viewed_at TIMESTAMPTZ;

-- Hotel Requests
ALTER TABLE hotel_requests
ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS completed_by UUID REFERENCES user_profiles(id),
ADD COLUMN IF NOT EXISTS completion_notes TEXT,
ADD COLUMN IF NOT EXISTS completion_notified BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS notification_viewed_at TIMESTAMPTZ;

-- Add indexes for efficient queries
-- Note: Removed user_id from index since these tables don't have that column
-- The indexes will work on status and completion_notified columns only
CREATE INDEX IF NOT EXISTS idx_pest_requests_completion_notified 
ON pest_requests(status, completion_notified) 
WHERE status = 'completed' AND completion_notified = FALSE;

CREATE INDEX IF NOT EXISTS idx_card_requests_completion_notified 
ON card_requests(status, completion_notified) 
WHERE status = 'completed' AND completion_notified = FALSE;

CREATE INDEX IF NOT EXISTS idx_flight_requests_completion_notified 
ON flight_requests(status, completion_notified) 
WHERE status = 'completed' AND completion_notified = FALSE;

CREATE INDEX IF NOT EXISTS idx_hotel_requests_completion_notified 
ON hotel_requests(status, completion_notified) 
WHERE status = 'completed' AND completion_notified = FALSE;

-- Add comment for documentation
COMMENT ON COLUMN pest_requests.completion_notified IS 'TRUE when user has been shown the completion notification modal';
COMMENT ON COLUMN pest_requests.notification_viewed_at IS 'Timestamp when user dismissed the notification modal';
COMMENT ON COLUMN pest_requests.completed_at IS 'Timestamp when Marketing marked the request as completed';
COMMENT ON COLUMN pest_requests.completed_by IS 'User ID of Marketing staff who completed the request';
COMMENT ON COLUMN pest_requests.completion_notes IS 'Optional notes from Marketing when marking complete';
