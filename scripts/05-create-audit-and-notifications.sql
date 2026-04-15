-- =====================================================
-- QCC Marketing App - Audit and Notifications
-- Script 05: Create audit trails and notification tables
-- =====================================================

-- Create audit_log table
CREATE TABLE IF NOT EXISTS audit_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id),
  action VARCHAR(100) NOT NULL,
  table_name VARCHAR(100) NOT NULL,
  record_id UUID,
  old_values JSONB,
  new_values JSONB,
  ip_address VARCHAR(50),
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id),
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(50),
  related_table VARCHAR(100),
  related_id UUID,
  is_read BOOLEAN DEFAULT false,
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create approval_workflow table
CREATE TABLE IF NOT EXISTS approval_workflow (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_type VARCHAR(50) NOT NULL,
  request_id UUID NOT NULL,
  current_approver_id UUID REFERENCES users(id),
  approval_level INTEGER DEFAULT 1,
  status VARCHAR(50) DEFAULT 'pending',
  comments TEXT,
  approved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Drop indexes if they exist before creating them to avoid duplicate errors
DROP INDEX IF EXISTS idx_audit_log_user;
DROP INDEX IF EXISTS idx_audit_log_table;
DROP INDEX IF EXISTS idx_audit_log_created;
DROP INDEX IF EXISTS idx_notifications_user;
DROP INDEX IF EXISTS idx_notifications_read;
DROP INDEX IF EXISTS idx_approval_workflow_approver;
DROP INDEX IF EXISTS idx_approval_workflow_status;

-- Create indexes
CREATE INDEX idx_audit_log_user ON audit_log(user_id);
CREATE INDEX idx_audit_log_table ON audit_log(table_name);
CREATE INDEX idx_audit_log_created ON audit_log(created_at);
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_read ON notifications(is_read);
CREATE INDEX idx_approval_workflow_approver ON approval_workflow(current_approver_id);
CREATE INDEX idx_approval_workflow_status ON approval_workflow(status);

-- Drop trigger if it exists before creating it
DROP TRIGGER IF EXISTS update_approval_workflow_updated_at ON approval_workflow;

-- Add updated_at trigger
CREATE TRIGGER update_approval_workflow_updated_at BEFORE UPDATE ON approval_workflow
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
