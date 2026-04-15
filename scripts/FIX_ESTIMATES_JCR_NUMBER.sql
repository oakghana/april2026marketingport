-- =====================================================
-- FIX: Add jcr_number Column to estimates_table
-- =====================================================
-- The estimates_table is missing the jcr_number column
-- that the invoices API expects to query
-- =====================================================

DO $$ 
BEGIN
  -- Add jcr_number column
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                 WHERE table_name='estimates_table' AND column_name='jcr_number') THEN
    ALTER TABLE estimates_table ADD COLUMN jcr_number VARCHAR(100);
    RAISE NOTICE '✓ Added jcr_number column to estimates_table';
  ELSE
    RAISE NOTICE '  jcr_number column already exists in estimates_table';
  END IF;

END $$;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_estimates_jcr_number ON estimates_table(jcr_number);

-- Verify the column exists
SELECT 
  column_name,
  data_type,
  character_maximum_length,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'estimates_table' AND column_name = 'jcr_number';
