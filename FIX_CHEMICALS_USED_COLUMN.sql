-- =====================================================
-- Fix: Add chemicals_used column to estimates_table
-- And ensure all active chemicals are visible
-- =====================================================

-- Add chemicals_used column to estimates_table
-- This stores the array of chemical items used in the estimate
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

-- Check if chemicals table has is_active column
SELECT column_name, data_type
FROM information_schema.columns 
WHERE table_name = 'chemicals' 
AND column_name = 'is_active';

-- If is_active doesn't exist, add it
ALTER TABLE chemicals 
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- Add comment
COMMENT ON COLUMN chemicals.is_active IS 'Whether the chemical is active and available for use in estimates';

-- Create index for filtering active chemicals
CREATE INDEX IF NOT EXISTS idx_chemicals_active ON chemicals (is_active) WHERE is_active = true;

-- Verify chemicals table structure
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'chemicals'
ORDER BY ordinal_position;

-- Show count of active vs inactive chemicals
SELECT 
    COALESCE(is_active, true) as active_status,
    COUNT(*) as count
FROM chemicals
GROUP BY COALESCE(is_active, true);

-- Show all chemicals (for verification)
SELECT 
    id,
    name,
    unit,
    unit_cost,
    COALESCE(is_active, true) as is_active,
    created_at
FROM chemicals
ORDER BY name;
