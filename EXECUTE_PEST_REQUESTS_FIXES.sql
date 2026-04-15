-- =====================================================
-- COMPREHENSIVE PEST REQUESTS FIXES
-- =====================================================
-- Fixes:
-- 1. Add phone column to pest_requests
-- 2. Create/fix pest_request_services table (note: singular, not plural!)
-- 3. Populate services from existing data if needed
-- 4. Set up RLS policies
-- =====================================================

-- Step 1: Add phone column
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'pest_requests' 
        AND column_name = 'phone'
    ) THEN
        ALTER TABLE pest_requests ADD COLUMN phone VARCHAR(20);
        RAISE NOTICE '✓ Added phone column to pest_requests';
    ELSE
        RAISE NOTICE '✓ Phone column already exists';
    END IF;
END $$;

-- Step 2: Create pest_request_services table (SINGULAR!)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'pest_request_services'
    ) THEN
        CREATE TABLE pest_request_services (
            id SERIAL PRIMARY KEY,
            pest_request_id UUID NOT NULL REFERENCES pest_requests(id) ON DELETE CASCADE,
            service_id INTEGER REFERENCES pest_service_types(id) ON DELETE RESTRICT,
            custom_service_name VARCHAR(255),
            quantity INTEGER DEFAULT 1,
            unit_price DECIMAL(10,2),
            total_price DECIMAL(10,2),
            notes TEXT,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );

        CREATE INDEX idx_pest_request_services_request ON pest_request_services(pest_request_id);
        CREATE INDEX idx_pest_request_services_service ON pest_request_services(service_id);

        RAISE NOTICE '✓ Created pest_request_services table';
    ELSE
        RAISE NOTICE '✓ pest_request_services table already exists';
    END IF;
END $$;

-- Step 3: Check if pest_requests_services (PLURAL) exists and migrate data
DO $$
DECLARE
    plural_exists BOOLEAN;
    row_count INTEGER;
BEGIN
    SELECT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'pest_requests_services'
    ) INTO plural_exists;

    IF plural_exists THEN
        -- Get count
        SELECT COUNT(*) INTO row_count FROM pest_requests_services;
        
        RAISE NOTICE '✓ Found pest_requests_services (plural) with % rows', row_count;
        
        IF row_count > 0 THEN
            -- Migrate data from plural to singular table
            INSERT INTO pest_request_services (
                pest_request_id,
                service_id,
                custom_service_name,
                quantity,
                unit_price,
                total_price,
                notes,
                created_at
            )
            SELECT 
                CAST(pest_request_id AS UUID),  -- Cast if needed
                service_type_id,
                NULL,  -- custom_service_name
                quantity,
                unit_price,
                total_price,
                notes,
                created_at
            FROM pest_requests_services
            WHERE NOT EXISTS (
                SELECT 1 FROM pest_request_services prs
                WHERE prs.pest_request_id = CAST(pest_requests_services.pest_request_id AS UUID)
                AND prs.service_id = pest_requests_services.service_type_id
            );
            
            RAISE NOTICE '✓ Migrated data from pest_requests_services to pest_request_services';
        END IF;
        
        -- Drop the old plural table
        DROP TABLE pest_requests_services CASCADE;
        RAISE NOTICE '✓ Dropped old pest_requests_services table';
    ELSE
        RAISE NOTICE '✓ No plural table to migrate';
    END IF;
END $$;

-- Step 4: Enable RLS
ALTER TABLE pest_request_services ENABLE ROW LEVEL SECURITY;

-- Step 5: Create RLS policies
DROP POLICY IF EXISTS "Users can view services for accessible requests" ON pest_request_services;
CREATE POLICY "Users can view services for accessible requests"
ON pest_request_services FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM pest_requests pr
        WHERE pr.id = pest_request_services.pest_request_id
        AND (
            pr.submitted_by = auth.uid()
            OR pr.assigned_to = auth.uid()
            OR auth.uid() IN (
                SELECT id FROM user_profiles
                WHERE role_id IN (
                    SELECT id FROM roles 
                    WHERE name IN ('admin', 'director', 'marketing-head', 'marketing-head-office', 'hod', 'marketing-staff-ho')
                )
            )
        )
    )
);

DROP POLICY IF EXISTS "Users can insert services for their requests" ON pest_request_services;
CREATE POLICY "Users can insert services for their requests"
ON pest_request_services FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 FROM pest_requests pr
        WHERE pr.id = pest_request_services.pest_request_id
        AND pr.submitted_by = auth.uid()
    )
);

DROP POLICY IF EXISTS "Users can update services for their requests" ON pest_request_services;
CREATE POLICY "Users can update services for their requests"
ON pest_request_services FOR UPDATE
USING (
    EXISTS (
        SELECT 1 FROM pest_requests pr
        WHERE pr.id = pest_request_services.pest_request_id
        AND pr.submitted_by = auth.uid()
    )
);

DROP POLICY IF EXISTS "Users can delete services for their requests" ON pest_request_services;
CREATE POLICY "Users can delete services for their requests"
ON pest_request_services FOR DELETE
USING (
    EXISTS (
        SELECT 1 FROM pest_requests pr
        WHERE pr.id = pest_request_services.pest_request_id
        AND pr.submitted_by = auth.uid()
    )
);

-- Step 6: Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_pest_request_services_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_pest_request_services_timestamp ON pest_request_services;
CREATE TRIGGER update_pest_request_services_timestamp
    BEFORE UPDATE ON pest_request_services
    FOR EACH ROW
    EXECUTE FUNCTION update_pest_request_services_timestamp();

-- Final verification
SELECT 
    'VERIFICATION RESULTS' AS status,
    table_name,
    column_name,
    data_type
FROM information_schema.columns
WHERE table_name IN ('pest_requests', 'pest_request_services')
AND column_name IN ('phone', 'pest_request_id', 'id', 'service_id')
ORDER BY table_name, ordinal_position;

-- Success message
SELECT 
    '✓✓✓ ALL FIXES COMPLETED SUCCESSFULLY! ✓✓✓' AS message,
    'pest_requests now has phone column' AS fix_1,
    'pest_request_services table created/fixed with UUID type' AS fix_2,
    'RLS policies configured' AS fix_3,
    'Data migrated from plural table if existed' AS fix_4;
