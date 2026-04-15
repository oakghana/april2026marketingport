-- Check current invoices schema
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'invoices' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- Add missing columns if they don't exist
DO $$ 
BEGIN
    -- Add commission_percentage if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'invoices' 
        AND column_name = 'commission_percentage'
    ) THEN
        ALTER TABLE invoices ADD COLUMN commission_percentage DECIMAL(5, 2) DEFAULT 0;
    END IF;
    
    -- Add commission_amount if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'invoices' 
        AND column_name = 'commission_amount'
    ) THEN
        ALTER TABLE invoices ADD COLUMN commission_amount DECIMAL(12, 2) DEFAULT 0;
    END IF;
    
    -- Add payment_terms if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'invoices' 
        AND column_name = 'payment_terms'
    ) THEN
        ALTER TABLE invoices ADD COLUMN payment_terms INTEGER DEFAULT 30;
    END IF;
    
    -- Add notes if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'invoices' 
        AND column_name = 'notes'
    ) THEN
        ALTER TABLE invoices ADD COLUMN notes TEXT;
    END IF;
    
    -- Add created_by if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'invoices' 
        AND column_name = 'created_by'
    ) THEN
        ALTER TABLE invoices ADD COLUMN created_by UUID REFERENCES user_profiles(id);
    END IF;
    
    -- Add line_items JSONB if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'invoices' 
        AND column_name = 'line_items'
    ) THEN
        ALTER TABLE invoices ADD COLUMN line_items JSONB DEFAULT '[]'::jsonb;
    END IF;
    
    -- Add extra JSONB if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'invoices' 
        AND column_name = 'extra'
    ) THEN
        ALTER TABLE invoices ADD COLUMN extra JSONB DEFAULT '{}'::jsonb;
    END IF;
END $$;

-- Verify schema after updates
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'invoices' 
  AND table_schema = 'public'
ORDER BY ordinal_position;
