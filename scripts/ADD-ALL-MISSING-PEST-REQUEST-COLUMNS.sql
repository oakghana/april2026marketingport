-- =============================================
-- Add All Missing Columns to pest_requests
-- =============================================
-- This script adds all columns that the form is trying to use but don't exist in the table

DO $$ 
BEGIN
    -- contact_person column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'pest_requests' 
        AND column_name = 'contact_person'
    ) THEN
        ALTER TABLE public.pest_requests 
        ADD COLUMN contact_person VARCHAR(255) DEFAULT NULL;
        RAISE NOTICE '✅ Added contact_person column';
    ELSE
        RAISE NOTICE 'ℹ️  contact_person already exists';
    END IF;

    -- custom_client_name column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'pest_requests' 
        AND column_name = 'custom_client_name'
    ) THEN
        ALTER TABLE public.pest_requests 
        ADD COLUMN custom_client_name VARCHAR(255) DEFAULT NULL;
        RAISE NOTICE '✅ Added custom_client_name column';
    ELSE
        RAISE NOTICE 'ℹ️  custom_client_name already exists';
    END IF;

    -- custom_department_name column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'pest_requests' 
        AND column_name = 'custom_department_name'
    ) THEN
        ALTER TABLE public.pest_requests 
        ADD COLUMN custom_department_name VARCHAR(255) DEFAULT NULL;
        RAISE NOTICE '✅ Added custom_department_name column';
    ELSE
        RAISE NOTICE 'ℹ️  custom_department_name already exists';
    END IF;

    -- custom_rank_name column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'pest_requests' 
        AND column_name = 'custom_rank_name'
    ) THEN
        ALTER TABLE public.pest_requests 
        ADD COLUMN custom_rank_name VARCHAR(255) DEFAULT NULL;
        RAISE NOTICE '✅ Added custom_rank_name column';
    ELSE
        RAISE NOTICE 'ℹ️  custom_rank_name already exists';
    END IF;

    -- hod_name column (for when custom department is used)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'pest_requests' 
        AND column_name = 'hod_name'
    ) THEN
        ALTER TABLE public.pest_requests 
        ADD COLUMN hod_name VARCHAR(255) DEFAULT NULL;
        RAISE NOTICE '✅ Added hod_name column';
    ELSE
        RAISE NOTICE 'ℹ️  hod_name already exists';
    END IF;

    -- requester_email column (for non-staff users)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'pest_requests' 
        AND column_name = 'requester_email'
    ) THEN
        ALTER TABLE public.pest_requests 
        ADD COLUMN requester_email VARCHAR(255) DEFAULT NULL;
        RAISE NOTICE '✅ Added requester_email column';
    ELSE
        RAISE NOTICE 'ℹ️  requester_email already exists';
    END IF;

    -- facility_type column (for non-staff users)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'pest_requests' 
        AND column_name = 'facility_type'
    ) THEN
        ALTER TABLE public.pest_requests 
        ADD COLUMN facility_type VARCHAR(100) DEFAULT NULL;
        RAISE NOTICE '✅ Added facility_type column';
    ELSE
        RAISE NOTICE 'ℹ️  facility_type already exists';
    END IF;

    -- number_of_rooms column (for non-staff facility details)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'pest_requests' 
        AND column_name = 'number_of_rooms'
    ) THEN
        ALTER TABLE public.pest_requests 
        ADD COLUMN number_of_rooms INTEGER DEFAULT NULL;
        RAISE NOTICE '✅ Added number_of_rooms column';
    ELSE
        RAISE NOTICE 'ℹ️  number_of_rooms already exists';
    END IF;

    -- custom_location_name column (for non-staff custom locations)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'pest_requests' 
        AND column_name = 'custom_location_name'
    ) THEN
        ALTER TABLE public.pest_requests 
        ADD COLUMN custom_location_name VARCHAR(255) DEFAULT NULL;
        RAISE NOTICE '✅ Added custom_location_name column';
    ELSE
        RAISE NOTICE 'ℹ️  custom_location_name already exists';
    END IF;

    -- gps_latitude column (for non-staff GPS coordinates)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'pest_requests' 
        AND column_name = 'gps_latitude'
    ) THEN
        ALTER TABLE public.pest_requests 
        ADD COLUMN gps_latitude VARCHAR(50) DEFAULT NULL;
        RAISE NOTICE '✅ Added gps_latitude column';
    ELSE
        RAISE NOTICE 'ℹ️  gps_latitude already exists';
    END IF;

    -- gps_longitude column (for non-staff GPS coordinates)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'pest_requests' 
        AND column_name = 'gps_longitude'
    ) THEN
        ALTER TABLE public.pest_requests 
        ADD COLUMN gps_longitude VARCHAR(50) DEFAULT NULL;
        RAISE NOTICE '✅ Added gps_longitude column';
    ELSE
        RAISE NOTICE 'ℹ️  gps_longitude already exists';
    END IF;

    -- requested_date column (date when service is needed)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'pest_requests' 
        AND column_name = 'requested_date'
    ) THEN
        ALTER TABLE public.pest_requests 
        ADD COLUMN requested_date DATE DEFAULT NULL;
        RAISE NOTICE '✅ Added requested_date column';
    ELSE
        RAISE NOTICE 'ℹ️  requested_date already exists';
    END IF;

    -- requested_service_date column (alternative name for service date)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'pest_requests' 
        AND column_name = 'requested_service_date'
    ) THEN
        ALTER TABLE public.pest_requests 
        ADD COLUMN requested_service_date DATE DEFAULT NULL;
        RAISE NOTICE '✅ Added requested_service_date column';
    ELSE
        RAISE NOTICE 'ℹ️  requested_service_date already exists';
    END IF;

    RAISE NOTICE '✅ All missing columns checked and added to pest_requests table';
END $$;
