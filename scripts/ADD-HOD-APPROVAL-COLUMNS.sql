-- =============================================
-- Add HOD Approval Columns to Request Tables
-- =============================================
-- This script adds hod_approved, hod_approval_date, and hod_comments columns
-- to pest_requests, meeting_requests, and card_requests tables

-- Add columns to pest_requests
DO $$ 
BEGIN
    -- hod_approved column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'pest_requests' 
        AND column_name = 'hod_approved'
    ) THEN
        ALTER TABLE public.pest_requests 
        ADD COLUMN hod_approved BOOLEAN DEFAULT NULL;
        RAISE NOTICE 'Added hod_approved column to pest_requests';
    ELSE
        RAISE NOTICE 'Column hod_approved already exists in pest_requests';
    END IF;

    -- hod_approval_date column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'pest_requests' 
        AND column_name = 'hod_approval_date'
    ) THEN
        ALTER TABLE public.pest_requests 
        ADD COLUMN hod_approval_date TIMESTAMP WITH TIME ZONE DEFAULT NULL;
        RAISE NOTICE 'Added hod_approval_date column to pest_requests';
    ELSE
        RAISE NOTICE 'Column hod_approval_date already exists in pest_requests';
    END IF;

    -- hod_comments column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'pest_requests' 
        AND column_name = 'hod_comments'
    ) THEN
        ALTER TABLE public.pest_requests 
        ADD COLUMN hod_comments TEXT DEFAULT NULL;
        RAISE NOTICE 'Added hod_comments column to pest_requests';
    ELSE
        RAISE NOTICE 'Column hod_comments already exists in pest_requests';
    END IF;
END $$;

-- Add columns to meeting_requests
DO $$ 
BEGIN
    -- hod_approved column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'meeting_requests' 
        AND column_name = 'hod_approved'
    ) THEN
        ALTER TABLE public.meeting_requests 
        ADD COLUMN hod_approved BOOLEAN DEFAULT NULL;
        RAISE NOTICE 'Added hod_approved column to meeting_requests';
    ELSE
        RAISE NOTICE 'Column hod_approved already exists in meeting_requests';
    END IF;

    -- hod_approval_date column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'meeting_requests' 
        AND column_name = 'hod_approval_date'
    ) THEN
        ALTER TABLE public.meeting_requests 
        ADD COLUMN hod_approval_date TIMESTAMP WITH TIME ZONE DEFAULT NULL;
        RAISE NOTICE 'Added hod_approval_date column to meeting_requests';
    ELSE
        RAISE NOTICE 'Column hod_approval_date already exists in meeting_requests';
    END IF;

    -- hod_comments column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'meeting_requests' 
        AND column_name = 'hod_comments'
    ) THEN
        ALTER TABLE public.meeting_requests 
        ADD COLUMN hod_comments TEXT DEFAULT NULL;
        RAISE NOTICE 'Added hod_comments column to meeting_requests';
    ELSE
        RAISE NOTICE 'Column hod_comments already exists in meeting_requests';
    END IF;
END $$;

-- Add columns to card_requests
DO $$ 
BEGIN
    -- hod_approved column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'card_requests' 
        AND column_name = 'hod_approved'
    ) THEN
        ALTER TABLE public.card_requests 
        ADD COLUMN hod_approved BOOLEAN DEFAULT NULL;
        RAISE NOTICE 'Added hod_approved column to card_requests';
    ELSE
        RAISE NOTICE 'Column hod_approved already exists in card_requests';
    END IF;

    -- hod_approval_date column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'card_requests' 
        AND column_name = 'hod_approval_date'
    ) THEN
        ALTER TABLE public.card_requests 
        ADD COLUMN hod_approval_date TIMESTAMP WITH TIME ZONE DEFAULT NULL;
        RAISE NOTICE 'Added hod_approval_date column to card_requests';
    ELSE
        RAISE NOTICE 'Column hod_approval_date already exists in card_requests';
    END IF;

    -- hod_comments column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'card_requests' 
        AND column_name = 'hod_comments'
    ) THEN
        ALTER TABLE public.card_requests 
        ADD COLUMN hod_comments TEXT DEFAULT NULL;
        RAISE NOTICE 'Added hod_comments column to card_requests';
    ELSE
        RAISE NOTICE 'Column hod_comments already exists in card_requests';
    END IF;
END $$;

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_pest_requests_hod_approved 
ON public.pest_requests(hod_approved) 
WHERE hod_approved IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_meeting_requests_hod_approved 
ON public.meeting_requests(hod_approved) 
WHERE hod_approved IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_card_requests_hod_approved 
ON public.card_requests(hod_approved) 
WHERE hod_approved IS NOT NULL;

-- Success message
DO $$
BEGIN
    RAISE NOTICE '✅ HOD approval columns added successfully to all request tables';
END $$;
