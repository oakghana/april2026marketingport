-- =====================================================
-- Fix Payments Table Schema
-- Add missing columns and ensure correct structure
-- =====================================================

-- First, check what columns currently exist
SELECT 
  '📋 CURRENT PAYMENTS TABLE SCHEMA' as section,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'payments'
ORDER BY ordinal_position;

-- First, detect the data types of clients and locations tables
DO $$ 
DECLARE
  clients_id_type TEXT;
  locations_id_type TEXT;
BEGIN
  -- Get the actual data type of clients.id
  SELECT data_type INTO clients_id_type
  FROM information_schema.columns
  WHERE table_name = 'clients' AND column_name = 'id';

  -- Get the actual data type of locations.id
  SELECT data_type INTO locations_id_type
  FROM information_schema.columns
  WHERE table_name = 'locations' AND column_name = 'id';

  RAISE NOTICE 'clients.id type: %, locations.id type: %', clients_id_type, locations_id_type;

  -- Add client_id if it doesn't exist (using the correct type)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'payments' AND column_name = 'client_id'
  ) THEN
    IF clients_id_type = 'integer' THEN
      ALTER TABLE payments ADD COLUMN client_id INTEGER REFERENCES clients(id);
      RAISE NOTICE 'Added client_id column (INTEGER) to payments table';
    ELSE
      ALTER TABLE payments ADD COLUMN client_id UUID REFERENCES clients(id);
      RAISE NOTICE 'Added client_id column (UUID) to payments table';
    END IF;
  ELSE
    RAISE NOTICE 'client_id column already exists in payments table';
  END IF;

  -- Add location_id if it doesn't exist (using the correct type)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'payments' AND column_name = 'location_id'
  ) THEN
    IF locations_id_type = 'integer' THEN
      ALTER TABLE payments ADD COLUMN location_id INTEGER REFERENCES locations(id);
      RAISE NOTICE 'Added location_id column (INTEGER) to payments table';
    ELSE
      ALTER TABLE payments ADD COLUMN location_id UUID REFERENCES locations(id);
      RAISE NOTICE 'Added location_id column (UUID) to payments table';
    END IF;
  ELSE
    RAISE NOTICE 'location_id column already exists in payments table';
  END IF;

  -- Ensure amount_paid exists (primary amount column)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'payments' AND column_name = 'amount_paid'
  ) THEN
    -- If we have 'amount' column, rename it to 'amount_paid'
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'payments' AND column_name = 'amount'
    ) THEN
      ALTER TABLE payments RENAME COLUMN amount TO amount_paid;
      RAISE NOTICE 'Renamed amount column to amount_paid';
    ELSE
      -- Otherwise create it
      ALTER TABLE payments ADD COLUMN amount_paid DECIMAL(12, 2) NOT NULL DEFAULT 0;
      RAISE NOTICE 'Added amount_paid column to payments table';
    END IF;
  ELSE
    RAISE NOTICE 'amount_paid column already exists in payments table';
  END IF;

  -- Ensure processed_by exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'payments' AND column_name = 'processed_by'
  ) THEN
    -- If we have 'created_by' column, rename it to 'processed_by'
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'payments' AND column_name = 'created_by'
    ) THEN
      ALTER TABLE payments RENAME COLUMN created_by TO processed_by;
      RAISE NOTICE 'Renamed created_by column to processed_by';
    ELSE
      -- Otherwise create it
      ALTER TABLE payments ADD COLUMN processed_by UUID REFERENCES user_profiles(id);
      RAISE NOTICE 'Added processed_by column to payments table';
    END IF;
  ELSE
    RAISE NOTICE 'processed_by column already exists in payments table';
  END IF;

  -- Ensure notes column exists
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'payments' AND column_name = 'notes'
  ) THEN
    ALTER TABLE payments ADD COLUMN notes TEXT;
    RAISE NOTICE 'Added notes column to payments table';
  ELSE
    RAISE NOTICE 'notes column already exists in payments table';
  END IF;

END $$;

-- Create indexes (IF NOT EXISTS to avoid errors)
CREATE INDEX IF NOT EXISTS idx_payments_invoice ON payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_client ON payments(client_id);
CREATE INDEX IF NOT EXISTS idx_payments_location ON payments(location_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_processed_by ON payments(processed_by);

-- Add updated_at trigger
DROP TRIGGER IF EXISTS update_payments_updated_at ON payments;
CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Show final schema
SELECT 
  '✅ FINAL PAYMENTS TABLE SCHEMA' as section,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'payments'
ORDER BY ordinal_position;

-- Show all foreign keys
SELECT 
  '🔗 FOREIGN KEY CONSTRAINTS' as section,
  tc.constraint_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
AND tc.table_name = 'payments';
