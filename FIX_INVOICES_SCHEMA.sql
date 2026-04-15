-- Fix invoices table schema issues

-- 1. Add location_id column (CRITICAL - this is missing!)
-- Note: locations.id is INTEGER type, so location_id must be INTEGER
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'invoices' 
        AND column_name = 'location_id'
    ) THEN
        ALTER TABLE invoices ADD COLUMN location_id INTEGER REFERENCES locations(id);
        RAISE NOTICE 'Added location_id column';
    ELSE
        RAISE NOTICE 'location_id column already exists';
    END IF;
END $$;

-- 2. Verify client_id type matches clients table
DO $$ 
DECLARE
    clients_id_type TEXT;
    invoices_client_id_type TEXT;
BEGIN
    -- Get the data type of clients.id
    SELECT data_type INTO clients_id_type
    FROM information_schema.columns 
    WHERE table_name = 'clients' 
    AND column_name = 'id'
    AND table_schema = 'public';
    
    -- Get the data type of invoices.client_id
    SELECT data_type INTO invoices_client_id_type
    FROM information_schema.columns 
    WHERE table_name = 'invoices' 
    AND column_name = 'client_id'
    AND table_schema = 'public';
    
    RAISE NOTICE 'clients.id type: %', clients_id_type;
    RAISE NOTICE 'invoices.client_id type: %', invoices_client_id_type;
    
    IF clients_id_type != invoices_client_id_type THEN
        RAISE WARNING 'Type mismatch between clients.id (%) and invoices.client_id (%)', 
            clients_id_type, invoices_client_id_type;
    ELSE
        RAISE NOTICE 'client_id types match - OK';
    END IF;
END $$;

-- 3. Add discount_percentage and discount_amount if missing
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'invoices' 
        AND column_name = 'discount_percentage'
    ) THEN
        ALTER TABLE invoices ADD COLUMN discount_percentage DECIMAL(5, 2) DEFAULT 0;
        RAISE NOTICE 'Added discount_percentage column';
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'invoices' 
        AND column_name = 'discount_amount'
    ) THEN
        ALTER TABLE invoices ADD COLUMN discount_amount DECIMAL(12, 2) DEFAULT 0;
        RAISE NOTICE 'Added discount_amount column';
    END IF;
END $$;

-- 4. Verify final schema
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'invoices' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- 5. Check if there are any existing invoices
SELECT COUNT(*) as total_invoices FROM invoices;

-- 6. Show sample of existing invoices (if any)
SELECT 
    id,
    invoice_number,
    client_id,
    location_id,
    estimate_id,
    total_amount,
    status,
    created_at
FROM invoices
ORDER BY created_at DESC
LIMIT 5;
