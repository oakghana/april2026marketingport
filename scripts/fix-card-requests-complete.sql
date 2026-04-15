-- Complete fix for card_requests table
-- This script ensures all required columns exist for business card requests

-- Add all missing columns (IF NOT EXISTS prevents errors if columns already exist)
ALTER TABLE card_requests
ADD COLUMN IF NOT EXISTS request_number VARCHAR(50),
ADD COLUMN IF NOT EXISTS card_type VARCHAR(100),
ADD COLUMN IF NOT EXISTS purpose TEXT,
ADD COLUMN IF NOT EXISTS requested_amount DECIMAL(10, 2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS requested_by UUID REFERENCES user_profiles(id),
ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS approved_amount DECIMAL(10, 2),
ADD COLUMN IF NOT EXISTS employee_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS job_title VARCHAR(255),
ADD COLUMN IF NOT EXISTS department VARCHAR(255),
ADD COLUMN IF NOT EXISTS quantity VARCHAR(100),
ADD COLUMN IF NOT EXISTS phone VARCHAR(50),
ADD COLUMN IF NOT EXISTS email VARCHAR(255),
ADD COLUMN IF NOT EXISTS urgency VARCHAR(100),
ADD COLUMN IF NOT EXISTS design_notes TEXT,
ADD COLUMN IF NOT EXISTS notes TEXT,
ADD COLUMN IF NOT EXISTS hod_approved BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS hod_approval_date TIMESTAMP,
ADD COLUMN IF NOT EXISTS hod_id UUID REFERENCES user_profiles(id),
ADD COLUMN IF NOT EXISTS hod_comments TEXT,
ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- Drop existing constraint if it exists
ALTER TABLE card_requests DROP CONSTRAINT IF EXISTS card_requests_request_number_key;

-- Add unique constraint for request_number (only if column is not null)
ALTER TABLE card_requests ADD CONSTRAINT card_requests_request_number_key UNIQUE (request_number);

-- Add index for better query performance
CREATE INDEX IF NOT EXISTS idx_card_requests_requested_by ON card_requests(requested_by);
CREATE INDEX IF NOT EXISTS idx_card_requests_status ON card_requests(status);
CREATE INDEX IF NOT EXISTS idx_card_requests_created_at ON card_requests(created_at);

-- Verify the columns exist
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'card_requests'
ORDER BY ordinal_position;
