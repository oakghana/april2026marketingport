-- Fix locations to ensure they are visible in dropdowns
-- Add is_active column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'locations' 
        AND column_name = 'is_active'
    ) THEN
        ALTER TABLE locations ADD COLUMN is_active BOOLEAN DEFAULT true NOT NULL;
    END IF;
END $$;

-- Set all existing locations to active
UPDATE locations SET is_active = true WHERE is_active IS NULL OR is_active = false;

-- Insert some default locations if table is empty
INSERT INTO locations (name, region, type, gps_code, is_active)
SELECT 'Accra Head Office', 'Greater Accra', 'head_office', 'GA-123-4567', true
WHERE NOT EXISTS (SELECT 1 FROM locations WHERE name = 'Accra Head Office');

INSERT INTO locations (name, region, type, gps_code, is_active)
SELECT 'Kumasi Regional Office', 'Ashanti', 'regional', 'AK-234-5678', true
WHERE NOT EXISTS (SELECT 1 FROM locations WHERE name = 'Kumasi Regional Office');

INSERT INTO locations (name, region, type, gps_code, is_active)
SELECT 'Takoradi Regional Office', 'Western', 'regional', 'WR-345-6789', true
WHERE NOT EXISTS (SELECT 1 FROM locations WHERE name = 'Takoradi Regional Office');

INSERT INTO locations (name, region, type, gps_code, is_active)
SELECT 'Tamale Regional Office', 'Northern', 'regional', 'NR-456-7890', true
WHERE NOT EXISTS (SELECT 1 FROM locations WHERE name = 'Tamale Regional Office');

INSERT INTO locations (name, region, type, gps_code, is_active)
SELECT 'Cape Coast Branch', 'Central', 'branch', 'CR-567-8901', true
WHERE NOT EXISTS (SELECT 1 FROM locations WHERE name = 'Cape Coast Branch');

-- Verify the fix
SELECT 
    COUNT(*) as total_locations,
    COUNT(*) FILTER (WHERE is_active = true) as active_locations,
    COUNT(*) FILTER (WHERE is_active = false) as inactive_locations
FROM locations;

-- Show all locations
SELECT id, name, region, type, is_active FROM locations ORDER BY name;
