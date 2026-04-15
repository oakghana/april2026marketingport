-- Feedback assignment workflow for HO marketing
CREATE TABLE IF NOT EXISTS feedback_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  feedback_id UUID NOT NULL REFERENCES customer_feedback(id) ON DELETE CASCADE,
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

CREATE INDEX IF NOT EXISTS idx_feedback_assignments_feedback ON feedback_assignments(feedback_id);
CREATE INDEX IF NOT EXISTS idx_feedback_assignments_assignee ON feedback_assignments(assigned_to);
CREATE INDEX IF NOT EXISTS idx_feedback_assignments_status ON feedback_assignments(status);

CREATE OR REPLACE FUNCTION update_feedback_assignments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_feedback_assignments_updated_at ON feedback_assignments;
CREATE TRIGGER trg_feedback_assignments_updated_at
  BEFORE UPDATE ON feedback_assignments
  FOR EACH ROW
  EXECUTE FUNCTION update_feedback_assignments_updated_at();

ALTER TABLE feedback_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Assignments viewable by HO marketing" ON feedback_assignments;
DROP POLICY IF EXISTS "Assignments viewable by assignee" ON feedback_assignments;
DROP POLICY IF EXISTS "Assignments insertable by HO marketing" ON feedback_assignments;
DROP POLICY IF EXISTS "Assignments updatable by HO marketing" ON feedback_assignments;
DROP POLICY IF EXISTS "Assignments updatable by assignee" ON feedback_assignments;

CREATE POLICY "Assignments viewable by HO marketing"
  ON feedback_assignments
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

CREATE POLICY "Assignments viewable by assignee"
  ON feedback_assignments
  FOR SELECT
  TO authenticated
  USING (assigned_to = auth.uid());

CREATE POLICY "Assignments insertable by HO marketing"
  ON feedback_assignments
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
  ON feedback_assignments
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
  ON feedback_assignments
  FOR UPDATE
  TO authenticated
  USING (assigned_to = auth.uid());
