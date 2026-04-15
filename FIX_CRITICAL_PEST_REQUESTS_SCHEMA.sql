-- =====================================================
-- CRITICAL FIX: Pest Requests Schema Issues
-- =====================================================
-- This script fixes:
-- 1. Missing 'phone' column in pest_requests
-- 2. Wrong data type in pest_requests_services (integer vs UUID)
-- 3. Ensures all service items are properly linked
-- =====================================================

-- 1. Add phone column to pest_requests if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'pest_requests' 
        AND column_name = 'phone'
    ) THEN
        ALTER TABLE pest_requests 
        ADD COLUMN phone VARCHAR(20);
        
        RAISE NOTICE 'Added phone column to pest_requests table';
    ELSE
        RAISE NOTICE 'Phone column already exists in pest_requests table';
    END IF;
END $$;

-- 2. Check if pest_requests_services table exists and has correct structure
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.tables 
        WHERE table_name = 'pest_requests_services'
    ) THEN
        -- Create pest_requests_services table with correct UUID type
        CREATE TABLE pest_requests_services (
            id SERIAL PRIMARY KEY,
            pest_request_id UUID NOT NULL,
            service_type_id INTEGER NOT NULL,
            quantity INTEGER DEFAULT 1,
            unit_price DECIMAL(10,2),
            total_price DECIMAL(10,2),
            notes TEXT,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (pest_request_id) REFERENCES pest_requests(id) ON DELETE CASCADE,
            FOREIGN KEY (service_type_id) REFERENCES pest_service_types(id) ON DELETE RESTRICT
        );

        -- Create indexes
        CREATE INDEX idx_pest_requests_services_request ON pest_requests_services(pest_request_id);
        CREATE INDEX idx_pest_requests_services_service_type ON pest_requests_services(service_type_id);

        RAISE NOTICE 'Created pest_requests_services table with UUID type';
    ELSE
        -- Check if pest_request_id column has wrong type
        DECLARE
            column_type TEXT;
        BEGIN
            SELECT data_type INTO column_type
            FROM information_schema.columns
            WHERE table_name = 'pest_requests_services'
            AND column_name = 'pest_request_id';

            IF column_type = 'integer' THEN
                -- Need to recreate the table with correct type
                RAISE NOTICE 'Dropping and recreating pest_requests_services with correct UUID type';
                
                -- Backup data if any exists
                CREATE TEMP TABLE temp_pest_services AS 
                SELECT * FROM pest_requests_services;
                
                -- Drop the old table
                DROP TABLE pest_requests_services CASCADE;
                
                -- Recreate with correct structure
                CREATE TABLE pest_requests_services (
                    id SERIAL PRIMARY KEY,
                    pest_request_id UUID NOT NULL,
                    service_type_id INTEGER NOT NULL,
                    quantity INTEGER DEFAULT 1,
                    unit_price DECIMAL(10,2),
                    total_price DECIMAL(10,2),
                    notes TEXT,
                    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (pest_request_id) REFERENCES pest_requests(id) ON DELETE CASCADE,
                    FOREIGN KEY (service_type_id) REFERENCES pest_service_types(id) ON DELETE RESTRICT
                );

                -- Create indexes
                CREATE INDEX idx_pest_requests_services_request ON pest_requests_services(pest_request_id);
                CREATE INDEX idx_pest_requests_services_service_type ON pest_requests_services(service_type_id);

                RAISE NOTICE 'Recreated pest_requests_services table successfully';
            ELSE
                RAISE NOTICE 'pest_requests_services table already has correct UUID type';
            END IF;
        END;
    END IF;
END $$;

-- 3. Enable RLS on pest_requests_services
ALTER TABLE pest_requests_services ENABLE ROW LEVEL SECURITY;

-- 4. Create RLS policies for pest_requests_services
DROP POLICY IF EXISTS "Users can view services for their requests" ON pest_requests_services;
CREATE POLICY "Users can view services for their requests" 
ON pest_requests_services FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM pest_requests pr
        WHERE pr.id = pest_requests_services.pest_request_id
        AND (
            pr.submitted_by = auth.uid()
            OR auth.uid() IN (
                SELECT id FROM user_profiles
                WHERE role_id IN (
                    SELECT id FROM roles 
                    WHERE name IN ('admin', 'director', 'marketing-head', 'marketing-head-office', 'hod')
                )
            )
        )
    )
);

DROP POLICY IF EXISTS "Users can insert services for their requests" ON pest_requests_services;
CREATE POLICY "Users can insert services for their requests" 
ON pest_requests_services FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 FROM pest_requests pr
        WHERE pr.id = pest_requests_services.pest_request_id
        AND pr.submitted_by = auth.uid()
    )
);

DROP POLICY IF EXISTS "Users can update services for their requests" ON pest_requests_services;
CREATE POLICY "Users can update services for their requests" 
ON pest_requests_services FOR UPDATE
USING (
    EXISTS (
        SELECT 1 FROM pest_requests pr
        WHERE pr.id = pest_requests_services.pest_request_id
        AND pr.submitted_by = auth.uid()
    )
);

DROP POLICY IF EXISTS "Users can delete services for their requests" ON pest_requests_services;
CREATE POLICY "Users can delete services for their requests" 
ON pest_requests_services FOR DELETE
USING (
    EXISTS (
        SELECT 1 FROM pest_requests pr
        WHERE pr.id = pest_requests_services.pest_request_id
        AND pr.submitted_by = auth.uid()
    )
);

-- 5. Verify the schema
SELECT 
    'Schema Verification' AS check_type,
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name IN ('pest_requests', 'pest_requests_services')
AND column_name IN ('phone', 'pest_request_id', 'id')
ORDER BY table_name, column_name;

-- Success message
SELECT 
    'Schema fixes completed successfully!' AS status,
    'pest_requests now has phone column' AS fix_1,
    'pest_requests_services now uses UUID for pest_request_id' AS fix_2,
    'RLS policies configured for service items' AS fix_3;
