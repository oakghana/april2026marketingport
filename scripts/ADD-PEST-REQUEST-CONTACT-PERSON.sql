-- =============================================
-- Add Missing contact_person Column to pest_requests
-- =============================================

DO $$ 
BEGIN
    -- Add contact_person column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'pest_requests' 
        AND column_name = 'contact_person'
    ) THEN
        ALTER TABLE public.pest_requests 
        ADD COLUMN contact_person VARCHAR(255) DEFAULT NULL;
        RAISE NOTICE '✅ Added contact_person column to pest_requests';
    ELSE
        RAISE NOTICE 'ℹ️  Column contact_person already exists in pest_requests';
    END IF;
END $$;
