-- Drop the table if it exists (to start fresh)
DROP TABLE IF EXISTS notifications CASCADE;

-- Create notifications table for flash notifications
CREATE TABLE notifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL, -- 'success', 'info', 'warning', 'assignment', 'approval', 'status_change'
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    emoji VARCHAR(10), -- Optional emoji like 🎉, 📋, ✅
    action_label VARCHAR(100), -- Optional button text like "View Request"
    action_url VARCHAR(500), -- Optional URL to navigate to
    related_id UUID, -- ID of related entity (pest_request_id, estimate_id, etc.)
    related_type VARCHAR(50), -- Type of related entity ('pest_request', 'estimate', 'invoice', etc.)
    is_read BOOLEAN DEFAULT FALSE, -- Changed from 'read' to 'is_read' to avoid reserved keyword
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    read_at TIMESTAMP WITH TIME ZONE
);

-- Create indexes for faster queries
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, is_read) WHERE is_read = FALSE;

-- Add comment
COMMENT ON TABLE notifications IS 'Flash notifications for users about status changes, assignments, and approvals';
