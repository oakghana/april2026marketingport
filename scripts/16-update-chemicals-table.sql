-- Update chemicals table to add missing columns for unit, rate, and status
-- This script adds the necessary columns to store chemical pricing and availability information

-- Add unit column to store measurement unit (LITER, CANISTER, m3, etc.)
ALTER TABLE chemicals 
ADD COLUMN IF NOT EXISTS unit VARCHAR(50);

-- Add rate column to store pricing information
ALTER TABLE chemicals 
ADD COLUMN IF NOT EXISTS rate NUMERIC(10, 4) DEFAULT 0;

-- Add status column to store active/inactive status
ALTER TABLE chemicals 
ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'Active';

-- Add updated_at column if it doesn't exist
ALTER TABLE chemicals 
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- Verify the changes
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'chemicals' 
ORDER BY ordinal_position;
