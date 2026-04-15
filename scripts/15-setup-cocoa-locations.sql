-- Setup QCC Cocoa-Specific Locations
-- This script adds cocoa board operational locations including ports, stores, archives, and training facilities

-- Clear existing cocoa-specific locations if they exist
DELETE FROM locations WHERE name IN (
  'Western South Region',
  'Kaase Port',
  'Tema Port',
  'Takoradi Port',
  'Awuto Stores',
  'Nsawam Archive',
  'Training School Tema'
);

-- Updated location types to match CHECK constraint: cocoa_region, port, storage, archive, training_center
-- Insert cocoa-specific operational locations
INSERT INTO locations (name, region, type, address, gps_code, created_at, updated_at) VALUES
-- Cocoa Regions
('Western South Region', 'Western', 'cocoa_region', 'Western South Cocoa Region', 'WS-000-0000', NOW(), NOW()),

-- Ports (Critical for cocoa export)
('Kaase Port', 'Ashanti', 'port', 'Kaase, Kumasi', 'AK-234-5678', NOW(), NOW()),
('Tema Port', 'Greater Accra', 'port', 'Tema Harbour, Tema', 'GT-100-1234', NOW(), NOW()),
('Takoradi Port', 'Western', 'port', 'Takoradi Harbour, Sekondi-Takoradi', 'WS-200-2345', NOW(), NOW()),

-- Storage and Archive Facilities
('Awuto Stores', 'Central', 'storage', 'Awutu, Central Region', 'CR-300-3456', NOW(), NOW()),
('Nsawam Archive', 'Eastern', 'archive', 'Nsawam, Eastern Region', 'ER-400-4567', NOW(), NOW()),

-- Training Facilities
('Training School Tema', 'Greater Accra', 'training_center', 'QCC Training School, Tema', 'GT-500-5678', NOW(), NOW());

-- Verify the insertions
SELECT 
  id,
  name,
  region,
  type,
  address,
  gps_code
FROM locations
WHERE name IN (
  'Western South Region',
  'Kaase Port',
  'Tema Port',
  'Takoradi Port',
  'Awuto Stores',
  'Nsawam Archive',
  'Training School Tema'
)
ORDER BY region, name;
