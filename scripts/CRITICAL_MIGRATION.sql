-- 🎯 CRITICAL MIGRATION: Meeting Status Management & Dashboard Metrics
-- Execute this in Supabase SQL Editor for immediate feature activation

-- ================================
-- 1. MEETING STATUS MANAGEMENT 
-- ================================

CREATE OR REPLACE FUNCTION can_user_update_meeting_status(
    p_meeting_id UUID,
    p_user_id UUID
) RETURNS BOOLEAN AS $$
DECLARE
    v_can_update BOOLEAN := FALSE;
BEGIN
    -- Allow updates for the requester, the assigned handler, or privileged marketing/administrator roles
    SELECT EXISTS (
        SELECT 1
        FROM meeting_requests mr
        LEFT JOIN user_profiles up ON up.id = p_user_id
        LEFT JOIN roles r ON r.id = up.role_id
        WHERE mr.id = p_meeting_id
          AND (
              mr.requested_by = p_user_id
              OR mr.assigned_to = p_user_id
              OR r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office')
          )
    ) INTO v_can_update;

    RETURN v_can_update;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update meeting request status (with validation)
CREATE OR REPLACE FUNCTION update_meeting_request_status(
    p_meeting_id UUID,
    p_new_status TEXT,
    p_user_id UUID,
    p_notes TEXT DEFAULT NULL
) RETURNS JSON AS $$
DECLARE
    v_can_update BOOLEAN;
    v_current_status TEXT;
    v_result JSON;
BEGIN
    -- Check if user can update this meeting
    SELECT can_user_update_meeting_status(p_meeting_id, p_user_id) INTO v_can_update;
    
    IF NOT v_can_update THEN
        RETURN json_build_object(
            'success', false,
            'error', 'You are not authorized to update this meeting request status',
            'code', 'UNAUTHORIZED'
        );
    END IF;
    
    -- Get current status
    SELECT status INTO v_current_status 
    FROM meeting_requests 
    WHERE id = p_meeting_id;
    
    IF v_current_status IS NULL THEN
        RETURN json_build_object(
            'success', false,
            'error', 'Meeting request not found',
            'code', 'NOT_FOUND'
        );
    END IF;
    
    -- Validate status transition
    IF p_new_status NOT IN ('pending', 'in_progress', 'completed', 'cancelled') THEN
        RETURN json_build_object(
            'success', false,
            'error', 'Invalid status. Must be: pending, in_progress, completed, or cancelled',
            'code', 'INVALID_STATUS'
        );
    END IF;
    
    -- Update the meeting request status
    UPDATE meeting_requests 
    SET 
        status = p_new_status,
        updated_at = NOW(),
        notes = COALESCE(p_notes, notes)
    WHERE id = p_meeting_id;
    
    -- Create audit log entry
    INSERT INTO audit_logs (
        table_name,
        record_id,
        action,
        old_values,
        new_values,
        user_id,
        user_name,
        created_at
    ) VALUES (
        'meeting_requests',
        p_meeting_id,
        'status_update',
        json_build_object('status', v_current_status),
        json_build_object('status', p_new_status, 'notes', p_notes),
        p_user_id,
        COALESCE(
            (SELECT up.full_name FROM user_profiles up WHERE up.id = p_user_id LIMIT 1),
            (SELECT au.email FROM auth.users au WHERE au.id = p_user_id LIMIT 1)
        ),
        NOW()
    );
    
    RETURN json_build_object(
        'success', true,
        'message', 'Meeting request status updated successfully',
        'previous_status', v_current_status,
        'new_status', p_new_status
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ================================
-- 2. DASHBOARD METRICS VIEW
-- ================================

CREATE OR REPLACE VIEW v_marketing_dashboard_metrics AS
WITH pest AS (
    SELECT
        COUNT(*) FILTER (WHERE status = 'pending') AS pending_requests,
        COUNT(*) FILTER (WHERE status = 'in_progress') AS active_requests,
        COUNT(*) FILTER (WHERE status = 'completed') AS completed_requests,
        COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '7 days') AS requests_this_week,
        COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '30 days') AS requests_this_month,
        MAX(created_at) AS last_pest_request_date
    FROM pest_requests
), meeting AS (
    SELECT
        COUNT(*) FILTER (WHERE status = 'pending') AS pending_meetings,
        COUNT(*) FILTER (WHERE status = 'in_progress') AS active_meetings,
        COUNT(*) FILTER (WHERE status = 'completed') AS completed_meetings,
        COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '7 days') AS meetings_this_week,
        MAX(created_at) AS last_meeting_request_date
    FROM meeting_requests
), assignments AS (
    SELECT
        COUNT(DISTINCT assigned_to) FILTER (WHERE assigned_to IS NOT NULL) AS active_team_members,
        COUNT(*) FILTER (WHERE status IN ('assigned', 'in_progress')) AS active_assignments,
        COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '7 days') AS new_assignments_week,
        MAX(created_at) AS last_assignment_date
    FROM marketing_team_assignments
), estimates AS (
    SELECT
        COUNT(*) FILTER (WHERE status = 'draft') AS draft_estimates,
        COUNT(*) FILTER (WHERE status = 'sent') AS sent_estimates
    FROM estimates_table
), invoice AS (
    SELECT
        COUNT(*) FILTER (WHERE status = 'paid') AS paid_invoices,
        COALESCE(SUM(total_amount) FILTER (WHERE status = 'paid' AND created_at >= CURRENT_DATE - INTERVAL '30 days'), 0) AS revenue_this_month
    FROM invoices
), audit AS (
    SELECT MAX(created_at) AS last_audit_date FROM audit_logs
)
SELECT
    pest.pending_requests,
    pest.active_requests,
    pest.completed_requests,
    pest.requests_this_week,
    pest.requests_this_month,
    meeting.pending_meetings,
    meeting.active_meetings,
    meeting.completed_meetings,
    meeting.meetings_this_week,
    assignments.active_team_members,
    assignments.active_assignments,
    assignments.new_assignments_week,
    estimates.draft_estimates,
    estimates.sent_estimates,
    invoice.paid_invoices,
    invoice.revenue_this_month,
    GREATEST(
        COALESCE(pest.last_pest_request_date::timestamptz, '-infinity'::timestamptz),
        COALESCE(meeting.last_meeting_request_date::timestamptz, '-infinity'::timestamptz)
    ) AS last_request_date,
    assignments.last_assignment_date,
    audit.last_audit_date
FROM pest
CROSS JOIN meeting
CROSS JOIN assignments
CROSS JOIN estimates
CROSS JOIN invoice
CROSS JOIN audit;

-- Function to get team member performance summary
CREATE OR REPLACE FUNCTION get_active_team_members_summary()
RETURNS TABLE (
    user_id UUID,
    user_name TEXT,
    active_assignments BIGINT,
    completed_assignments BIGINT,
    pending_assignments BIGINT,
    latest_assignment_date TIMESTAMPTZ,
    performance_score NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        ta.assigned_to as user_id,
        COALESCE(u.full_name, u.email) as user_name,
        COUNT(*) FILTER (WHERE ta.status IN ('assigned', 'in_progress')) as active_assignments,
        COUNT(*) FILTER (WHERE ta.status = 'completed') as completed_assignments,
        COUNT(*) FILTER (WHERE ta.status = 'assigned') as pending_assignments,
        MAX(ta.created_at) as latest_assignment_date,
        -- Simple performance score: completed / total assignments * 100
        CASE 
            WHEN COUNT(*) > 0 THEN 
                ROUND((COUNT(*) FILTER (WHERE ta.status = 'completed')::NUMERIC / COUNT(*)::NUMERIC) * 100, 2)
            ELSE 0
        END as performance_score
    FROM marketing_team_assignments ta
    LEFT JOIN auth.users u ON u.id = ta.assigned_to
    WHERE ta.created_at >= CURRENT_DATE - INTERVAL '90 days'  -- Last 3 months
    GROUP BY ta.assigned_to, u.full_name, u.email
    ORDER BY active_assignments DESC, performance_score DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ================================
-- 3. ENHANCED AUDIT LOGGING
-- ================================

-- Add user_name column to audit_logs if it doesn't exist
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'audit_logs' AND column_name = 'user_name'
    ) THEN
        ALTER TABLE audit_logs ADD COLUMN user_name TEXT;
    END IF;
END $$;

-- Update existing audit logs with user names
UPDATE audit_logs 
SET user_name = COALESCE(
    (SELECT full_name FROM user_profiles WHERE id = audit_logs.user_id),
    (SELECT email FROM auth.users WHERE id = audit_logs.user_id)
)
WHERE user_name IS NULL AND user_id IS NOT NULL;

-- ================================
-- 4. RLS POLICIES FOR NEW FUNCTIONS
-- ================================

-- Enable RLS on audit_logs if not already enabled
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Marketing staff can view regional audit logs" ON audit_logs
    FOR SELECT USING (
        EXISTS (
            SELECT 1
            FROM user_profiles up
            JOIN roles r ON r.id = up.role_id
            WHERE up.id = auth.uid()
              AND r.name IN ('marketing-head-office', 'marketing-head', 'marketing-regional', 'admin', 'director')
        )
    );

-- ================================
-- 5. GRANT PERMISSIONS
-- ================================

-- Grant execute permissions on new functions
GRANT EXECUTE ON FUNCTION can_user_update_meeting_status(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION update_meeting_request_status(UUID, TEXT, UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_active_team_members_summary() TO authenticated;

-- Grant select on dashboard view
GRANT SELECT ON v_marketing_dashboard_metrics TO authenticated;

-- Success message
SELECT 'Meeting Status Management & Dashboard Metrics deployment completed successfully!' as status;
