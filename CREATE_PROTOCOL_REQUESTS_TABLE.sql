-- =====================================================
-- CREATE PROTOCOL_REQUESTS TABLE
-- For protocol service requests (events, VIP functions, etc.)
-- Run this in Supabase SQL editor
-- =====================================================

-- Create protocol_requests table
CREATE TABLE IF NOT EXISTS protocol_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_number VARCHAR(50) UNIQUE,
  requester_id UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  requester_name VARCHAR(255) NOT NULL,
  requester_email VARCHAR(255) NOT NULL,
  requester_phone VARCHAR(50),
  request_type VARCHAR(50) NOT NULL DEFAULT 'event',
  event_name VARCHAR(255) NOT NULL,
  event_date DATE NOT NULL,
  event_time TIME,
  event_location TEXT NOT NULL,
  number_of_guests INTEGER DEFAULT 0,
  vip_guests TEXT,
  special_requirements TEXT,
  budget_estimate DECIMAL(12, 2),
  status VARCHAR(50) DEFAULT 'pending',
  approved_by UUID REFERENCES user_profiles(id) ON DELETE SET NULL,
  approval_date TIMESTAMP,
  approval_notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_protocol_requests_requester 
  ON protocol_requests(requester_id);

CREATE INDEX IF NOT EXISTS idx_protocol_requests_status 
  ON protocol_requests(status);

CREATE INDEX IF NOT EXISTS idx_protocol_requests_event_date 
  ON protocol_requests(event_date);

CREATE INDEX IF NOT EXISTS idx_protocol_requests_created 
  ON protocol_requests(created_at DESC);

-- Enable RLS
ALTER TABLE protocol_requests ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Users can view their own protocol requests" ON protocol_requests;
CREATE POLICY "Users can view their own protocol requests" ON protocol_requests
  FOR SELECT USING (
    auth.uid() = requester_id OR
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office', 'marketing-staff-ho')
    )
  );

DROP POLICY IF EXISTS "HO Marketing can create protocol requests" ON protocol_requests;
CREATE POLICY "HO Marketing can create protocol requests" ON protocol_requests
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office', 'marketing-staff-ho')
    )
  );

DROP POLICY IF EXISTS "Users can update their own pending protocol requests" ON protocol_requests;
CREATE POLICY "Users can update their own pending protocol requests" ON protocol_requests
  FOR UPDATE USING (
    (auth.uid() = requester_id AND status = 'pending') OR
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director', 'marketing-head', 'marketing-head-office')
    )
  );

DROP POLICY IF EXISTS "Admin and directors can delete protocol requests" ON protocol_requests;
CREATE POLICY "Admin and directors can delete protocol requests" ON protocol_requests
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM user_profiles up
      JOIN roles r ON up.role_id = r.id
      WHERE up.id = auth.uid()
        AND r.name IN ('admin', 'director')
    )
  );

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_protocol_requests_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS protocol_requests_updated_at ON protocol_requests;
CREATE TRIGGER protocol_requests_updated_at
  BEFORE UPDATE ON protocol_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_protocol_requests_updated_at();

-- Verify table creation
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'protocol_requests'
ORDER BY ordinal_position;

-- Success message
SELECT '✅ PROTOCOL_REQUESTS TABLE CREATED!' as status;
