-- Fix pest_request_services foreign key relationship
-- This script adds the missing foreign key constraint that Supabase PostgREST needs
-- to enable automatic joins between pest_request_services and pest_service_types tables

-- NOTE: user_profiles.rank is VARCHAR (not rank_id INTEGER), so no FK constraint needed
-- NOTE: user_profiles.department_id already has FK constraint in master setup

-- Add foreign key constraint for pest_request_services -> pest_service_types
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'pest_request_services_service_id_fkey'
        AND table_name = 'pest_request_services'
    ) THEN
        ALTER TABLE pest_request_services
        ADD CONSTRAINT pest_request_services_service_id_fkey
        FOREIGN KEY (service_id) REFERENCES pest_service_types(id)
        ON DELETE RESTRICT;
        
        RAISE NOTICE 'Added foreign key constraint pest_request_services_service_id_fkey';
    ELSE
        RAISE NOTICE 'Foreign key constraint pest_request_services_service_id_fkey already exists';
    END IF;
END $$;

-- Verify the constraint was created
SELECT 
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_name = 'pest_request_services' 
    AND tc.constraint_name = 'pest_request_services_service_id_fkey'
ORDER BY tc.table_name, tc.constraint_name;
