-- Check payments table schema
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'payments' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- Add missing columns to payments table
DO $$ 
BEGIN
    -- Add amount_paid column if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payments' 
        AND column_name = 'amount_paid'
    ) THEN
        ALTER TABLE payments ADD COLUMN amount_paid DECIMAL(12, 2) NOT NULL DEFAULT 0;
        RAISE NOTICE 'Added amount_paid column to payments table';
    ELSE
        RAISE NOTICE 'amount_paid column already exists in payments table';
    END IF;
    
    -- Add payment_method column if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payments' 
        AND column_name = 'payment_method'
    ) THEN
        ALTER TABLE payments ADD COLUMN payment_method VARCHAR(50);
        RAISE NOTICE 'Added payment_method column to payments table';
    END IF;
    
    -- Add reference_number column if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payments' 
        AND column_name = 'reference_number'
    ) THEN
        ALTER TABLE payments ADD COLUMN reference_number VARCHAR(100);
        RAISE NOTICE 'Added reference_number column to payments table';
    END IF;
    
    -- Add processed_by column if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payments' 
        AND column_name = 'processed_by'
    ) THEN
        ALTER TABLE payments ADD COLUMN processed_by UUID REFERENCES user_profiles(id);
        RAISE NOTICE 'Added processed_by column to payments table';
    END IF;
    
    -- Add notes column if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payments' 
        AND column_name = 'notes'
    ) THEN
        ALTER TABLE payments ADD COLUMN notes TEXT;
        RAISE NOTICE 'Added notes column to payments table';
    END IF;
    
    -- Add location_id column if missing (check locations.id type first)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payments' 
        AND column_name = 'location_id'
    ) THEN
        -- Use INTEGER type to match locations table
        ALTER TABLE payments ADD COLUMN location_id INTEGER REFERENCES locations(id);
        RAISE NOTICE 'Added location_id column to payments table';
    END IF;
END $$;

-- Verify the columns were added
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'payments' 
  AND table_schema = 'public'
ORDER BY ordinal_position;
