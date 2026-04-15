-- Universal assignment system for all request types
-- Supports pest requests, card requests, flight requests, hotel requests, protocol requests

CREATE TABLE IF NOT EXISTS request_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_type TEXT NOT NULL CHECK (request_type IN ('pest','card','flight','hotel','protocol','feedback')),
  request_id UUID NOT NULL,
  assigned_to UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  assigned_by UUID NOT NULL REFERENCES user_profiles(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','in_progress','waiting','blocked','completed')),
  instructions TEXT,
  progress_notes TEXT,
  due_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_request_assignments_type_id ON request_assignments(request_type, request_id);
CREATE INDEX IF NOT EXISTS idx_request_assignments_assignee ON request_assignments(assigned_to);
CREATE INDEX IF NOT EXISTS idx_request_assignments_status ON request_assignments(status);
CREATE INDEX IF NOT EXISTS idx_request_assignments_assigner ON request_assignments(assigned_by);

CREATE OR REPLACE FUNCTION update_request_assignments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_request_assignments_updated_at ON request_assignments;
CREATE TRIGGER trg_request_assignments_updated_at
  BEFORE UPDATE ON request_assignments
  FOR EACH ROW
  EXECUTE FUNCTION update_request_assignments_updated_at();

ALTER TABLE request_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Assignments viewable by HO marketing" ON request_assignments;
DROP POLICY IF EXISTS "Assignments viewable by assignee" ON request_assignments;
DROP POLICY IF EXISTS "Assignments viewable by regional staff" ON request_assignments;
DROP POLICY IF EXISTS "Assignments insertable by HO marketing" ON request_assignments;
DROP POLICY IF EXISTS "Assignments updatable by HO marketing" ON request_assignments;
DROP POLICY IF EXISTS "Assignments updatable by assignee" ON request_assignments;

CREATE POLICY "Assignments viewable by HO marketing"
  ON request_assignments
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
      AND r.name IN ('marketing-head-office','marketing-head','marketing-staff-ho','admin','director')
    )
  );

CREATE POLICY "Assignments viewable by regional staff"
  ON request_assignments
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
      AND r.name IN ('marketing-regional','marketing-staff')
    )
  );

CREATE POLICY "Assignments viewable by assignee"
  ON request_assignments
  FOR SELECT
  TO authenticated
  USING (assigned_to = auth.uid());

CREATE POLICY "Assignments insertable by HO marketing"
  ON request_assignments
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
      AND r.name IN ('marketing-head-office','marketing-head','admin','director')
    )
  );

CREATE POLICY "Assignments updatable by HO marketing"
  ON request_assignments
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
      AND r.name IN ('marketing-head-office','marketing-head','admin','director')
    )
  );

CREATE POLICY "Assignments updatable by assignee"
  ON request_assignments
  FOR UPDATE
  TO authenticated
  USING (assigned_to = auth.uid());

-- Create comments for documentation
COMMENT ON TABLE request_assignments IS 'Universal assignment system for all request types (pest, card, flight, hotel, protocol, feedback)';
COMMENT ON COLUMN request_assignments.request_type IS 'Type of request: pest, card, flight, hotel, protocol, or feedback';
COMMENT ON COLUMN request_assignments.request_id IS 'UUID of the associated request in its respective table';
COMMENT ON COLUMN request_assignments.assigned_to IS 'Staff member assigned to handle the request';
COMMENT ON COLUMN request_assignments.assigned_by IS 'HO marketing head who created the assignment';
COMMENT ON COLUMN request_assignments.status IS 'Current status: pending, in_progress, waiting, blocked, or completed';
