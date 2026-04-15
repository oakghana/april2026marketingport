-- Create customer_feedback table for collecting feedback from clients and staff
CREATE TABLE IF NOT EXISTS customer_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Submitter information
  submitted_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL, -- NULL if anonymous or from non-user client
  submitter_email VARCHAR(255), -- Store email even if not a registered user
  submitter_name VARCHAR(255), -- Store name for display
  submitter_type VARCHAR(50) NOT NULL CHECK (submitter_type IN ('staff', 'client', 'non-staff')),
  
  -- Feedback details
  feedback_type VARCHAR(100) NOT NULL CHECK (feedback_type IN ('service_quality', 'product_quality', 'staff_behavior', 'response_time', 'pricing', 'suggestion', 'complaint', 'compliment', 'other')),
  rating INTEGER CHECK (rating >= 1 AND rating <= 5), -- Optional 1-5 star rating
  subject VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  
  -- Related records (optional)
  related_request_id UUID REFERENCES pest_requests(id) ON DELETE SET NULL,
  related_estimate_id UUID REFERENCES estimates_table(id) ON DELETE SET NULL,
  related_invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL,
  
  -- Status and privacy
  status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'under_review', 'resolved', 'archived')),
  is_anonymous BOOLEAN DEFAULT false, -- If true, hide submitter identity from review dashboard
  is_confidential BOOLEAN DEFAULT true, -- All feedback is confidential by default
  
  -- Response tracking
  reviewed_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMP WITH TIME ZONE,
  response_notes TEXT,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_feedback_status ON customer_feedback(status);
CREATE INDEX idx_feedback_type ON customer_feedback(feedback_type);
CREATE INDEX idx_feedback_submitted_by ON customer_feedback(submitted_by);
CREATE INDEX idx_feedback_created_at ON customer_feedback(created_at DESC);
CREATE INDEX idx_feedback_submitter_type ON customer_feedback(submitter_type);

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_feedback_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_feedback_timestamp
BEFORE UPDATE ON customer_feedback
FOR EACH ROW
EXECUTE FUNCTION update_feedback_updated_at();

-- Add comment to table
COMMENT ON TABLE customer_feedback IS 'Stores confidential customer and staff feedback for Head Office Marketing team review';

-- Add RLS policies for security
ALTER TABLE customer_feedback ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to insert their own feedback
CREATE POLICY "Users can insert their own feedback" ON customer_feedback
  FOR INSERT
  WITH CHECK (auth.uid() = submitted_by OR submitted_by IS NULL);

-- Allow users to view their own non-anonymous feedback
CREATE POLICY "Users can view their own feedback" ON customer_feedback
  FOR SELECT
  USING (auth.uid() = submitted_by AND is_anonymous = false);

-- Allow HO Marketing team to view all feedback
CREATE POLICY "HO Marketing can view all feedback" ON customer_feedback
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
      AND r.name IN ('marketing-head-office', 'marketing-head', 'admin', 'director')
    )
  );

-- Allow HO Marketing team to update feedback status and add response
CREATE POLICY "HO Marketing can update feedback" ON customer_feedback
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
      AND r.name IN ('marketing-head-office', 'marketing-head', 'admin', 'director')
    )
  );

-- Insert sample data for testing (optional)
-- INSERT INTO customer_feedback (submitter_email, submitter_name, submitter_type, feedback_type, rating, subject, message, is_anonymous)
-- VALUES 
--   ('client@example.com', 'John Doe', 'client', 'service_quality', 5, 'Excellent Service', 'Your team was very professional and thorough.', false),
--   ('staff@qcc.com', 'Jane Smith', 'staff', 'suggestion', 4, 'Process Improvement', 'Consider adding mobile app for field staff.', false);
