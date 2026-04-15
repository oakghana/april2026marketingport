-- Add HOD approval fields to pest_requests if they don't exist
ALTER TABLE pest_requests 
ADD COLUMN IF NOT EXISTS hod_approved BOOLEAN DEFAULT NULL,
ADD COLUMN IF NOT EXISTS hod_approval_date TIMESTAMPTZ DEFAULT NULL,
ADD COLUMN IF NOT EXISTS hod_comments TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS hod_id UUID REFERENCES user_profiles(id) DEFAULT NULL;

-- Add HOD approval fields to meeting_requests if they don't exist
ALTER TABLE meeting_requests 
ADD COLUMN IF NOT EXISTS hod_approved BOOLEAN DEFAULT NULL,
ADD COLUMN IF NOT EXISTS hod_approval_date TIMESTAMPTZ DEFAULT NULL,
ADD COLUMN IF NOT EXISTS hod_comments TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS hod_id UUID REFERENCES user_profiles(id) DEFAULT NULL;

-- Add department_id to meeting_requests if it doesn't exist (needed for HOD filtering)
ALTER TABLE meeting_requests
ADD COLUMN IF NOT EXISTS department_id INTEGER REFERENCES departments(id);

-- Add location_id to meeting_requests if it doesn't exist (needed for location filtering)
ALTER TABLE meeting_requests
ADD COLUMN IF NOT EXISTS location_id INTEGER REFERENCES locations(id);

-- Add HOD approval fields to card_requests if they don't exist
ALTER TABLE card_requests 
ADD COLUMN IF NOT EXISTS hod_approved BOOLEAN DEFAULT NULL,
ADD COLUMN IF NOT EXISTS hod_approval_date TIMESTAMPTZ DEFAULT NULL,
ADD COLUMN IF NOT EXISTS hod_comments TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS hod_id UUID REFERENCES user_profiles(id) DEFAULT NULL;

-- Add department_id to card_requests if it doesn't exist (needed for HOD filtering)
ALTER TABLE card_requests
ADD COLUMN IF NOT EXISTS department_id INTEGER REFERENCES departments(id);

-- Add location_id to card_requests if it doesn't exist (needed for location filtering)
ALTER TABLE card_requests
ADD COLUMN IF NOT EXISTS location_id INTEGER REFERENCES locations(id);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_pest_requests_hod_approved ON pest_requests(hod_approved) WHERE hod_approved IS NULL;
CREATE INDEX IF NOT EXISTS idx_pest_requests_hod_id ON pest_requests(hod_id);

CREATE INDEX IF NOT EXISTS idx_meeting_requests_hod_approved ON meeting_requests(hod_approved) WHERE hod_approved IS NULL;
CREATE INDEX IF NOT EXISTS idx_meeting_requests_hod_id ON meeting_requests(hod_id);
CREATE INDEX IF NOT EXISTS idx_meeting_requests_department_id ON meeting_requests(department_id);
CREATE INDEX IF NOT EXISTS idx_meeting_requests_location_id ON meeting_requests(location_id);

CREATE INDEX IF NOT EXISTS idx_card_requests_hod_approved ON card_requests(hod_approved) WHERE hod_approved IS NULL;
CREATE INDEX IF NOT EXISTS idx_card_requests_hod_id ON card_requests(hod_id);
CREATE INDEX IF NOT EXISTS idx_card_requests_department_id ON card_requests(department_id);
CREATE INDEX IF NOT EXISTS idx_card_requests_location_id ON card_requests(location_id);

-- Verify the changes
SELECT 
    'pest_requests' as table_name,
    column_name,
    data_type
FROM information_schema.columns
WHERE table_name = 'pest_requests'
    AND column_name IN ('hod_approved', 'hod_approval_date', 'hod_comments', 'hod_id')
UNION ALL
SELECT 
    'meeting_requests' as table_name,
    column_name,
    data_type
FROM information_schema.columns
WHERE table_name = 'meeting_requests'
    AND column_name IN ('hod_approved', 'hod_approval_date', 'hod_comments', 'hod_id')
UNION ALL
SELECT 
    'card_requests' as table_name,
    column_name,
    data_type
FROM information_schema.columns
WHERE table_name = 'card_requests'
    AND column_name IN ('hod_approved', 'hod_approval_date', 'hod_comments', 'hod_id')
ORDER BY table_name, column_name;
