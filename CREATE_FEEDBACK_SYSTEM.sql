-- Create customer_feedback table
CREATE TABLE IF NOT EXISTS customer_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  feedback_type VARCHAR(50) NOT NULL CHECK (feedback_type IN ('compliment', 'complaint', 'suggestion', 'general')),
  subject VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  
  -- Submitter information
  submitted_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  submitter_name VARCHAR(255),
  submitter_email VARCHAR(255),
  submitter_phone VARCHAR(50),
  submitter_type VARCHAR(50) CHECK (submitter_type IN ('client', 'staff', 'anonymous')),
  
  -- Related entities
  related_request_id UUID REFERENCES pest_requests(id) ON DELETE SET NULL,
  related_estimate_id UUID REFERENCES estimates_table(id) ON DELETE SET NULL,
  related_invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL,
  
  -- Status tracking
  status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'in_review', 'resolved', 'closed')),
  priority VARCHAR(50) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  is_confidential BOOLEAN DEFAULT TRUE,
  
  -- Response tracking
  reviewed_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  response TEXT,
  internal_notes TEXT,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_customer_feedback_submitted_by ON customer_feedback(submitted_by);
CREATE INDEX IF NOT EXISTS idx_customer_feedback_status ON customer_feedback(status);
CREATE INDEX IF NOT EXISTS idx_customer_feedback_type ON customer_feedback(feedback_type);
CREATE INDEX IF NOT EXISTS idx_customer_feedback_created_at ON customer_feedback(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_customer_feedback_reviewed_by ON customer_feedback(reviewed_by);

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_customer_feedback_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_customer_feedback_updated_at ON customer_feedback;
CREATE TRIGGER trigger_update_customer_feedback_updated_at
  BEFORE UPDATE ON customer_feedback
  FOR EACH ROW
  EXECUTE FUNCTION update_customer_feedback_updated_at();

-- Enable RLS
ALTER TABLE customer_feedback ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can read their own feedback" ON customer_feedback;
DROP POLICY IF EXISTS "HO Marketing can read all feedback" ON customer_feedback;
DROP POLICY IF EXISTS "Authenticated users can submit feedback" ON customer_feedback;
DROP POLICY IF EXISTS "HO Marketing can update feedback" ON customer_feedback;

-- Allow authenticated users to read their own feedback
CREATE POLICY "Users can read their own feedback"
  ON customer_feedback
  FOR SELECT
  TO authenticated
  USING (submitted_by = auth.uid());

-- Allow HO Marketing users to read all feedback
CREATE POLICY "HO Marketing can read all feedback"
  ON customer_feedback
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
      AND r.name IN ('marketing-head-office', 'marketing-head', 'marketing-staff-ho', 'admin', 'director')
    )
  );

-- Allow authenticated users to insert feedback
CREATE POLICY "Authenticated users can submit feedback"
  ON customer_feedback
  FOR INSERT
  TO authenticated
  WITH CHECK (submitted_by = auth.uid());

-- Allow HO Marketing users to update feedback (review, respond)
CREATE POLICY "HO Marketing can update feedback"
  ON customer_feedback
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
      AND r.name IN ('marketing-head-office', 'marketing-head', 'marketing-staff-ho', 'admin', 'director')
    )
  );

-- Comments
COMMENT ON TABLE customer_feedback IS 'Stores customer and staff feedback for HO marketing team review';
COMMENT ON COLUMN customer_feedback.is_confidential IS 'All feedback is kept confidential by default';
COMMENT ON COLUMN customer_feedback.feedback_type IS 'Type of feedback: compliment, complaint, suggestion, or general';
COMMENT ON COLUMN customer_feedback.status IS 'Current status: pending, in_review, resolved, closed';
