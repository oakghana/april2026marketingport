-- =====================================================
-- Fix: Add chemicals_used column to estimates_table
-- =====================================================

-- Add chemicals_used column to estimates_table
ALTER TABLE estimates_table 
ADD COLUMN IF NOT EXISTS chemicals_used JSONB DEFAULT '[]'::jsonb;

-- Add comment to explain the column
COMMENT ON COLUMN estimates_table.chemicals_used IS 'Array of chemical items with details: chemical_id, chemical_name, quantity, unit, unit_cost, total_cost, against';

-- Create index for better query performance on chemicals_used
CREATE INDEX IF NOT EXISTS idx_estimates_chemicals_used ON estimates_table USING GIN (chemicals_used);

-- Verify the column was added
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'estimates_table' 
AND column_name = 'chemicals_used';
