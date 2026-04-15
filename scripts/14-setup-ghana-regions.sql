-- Setup Ghana's 16 Regional Capitals as Locations
-- This script populates the locations table with all 16 regional capitals of Ghana

-- First, clear existing locations (optional - comment out if you want to keep existing data)
TRUNCATE TABLE locations RESTART IDENTITY CASCADE;

-- Updated type from 'Regional Capital' to 'regional' to match CHECK constraint
-- Insert the 16 regional capitals of Ghana
INSERT INTO locations (name, region, type, address, gps_code, created_at, updated_at)
VALUES 
  -- Greater Accra Region
  ('Accra', 'Greater Accra', 'regional', 'Greater Accra Region', 'GA-000-0000', NOW(), NOW()),
  
  -- Ashanti Region
  ('Kumasi', 'Ashanti', 'regional', 'Ashanti Region', 'AK-000-0000', NOW(), NOW()),
  
  -- Western Region
  ('Sekondi-Takoradi', 'Western', 'regional', 'Western Region', 'WS-000-0000', NOW(), NOW()),
  
  -- Western North Region
  ('Sefwi Wiawso', 'Western North', 'regional', 'Western North Region', 'WN-000-0000', NOW(), NOW()),
  
  -- Central Region
  ('Cape Coast', 'Central', 'regional', 'Central Region', 'CC-000-0000', NOW(), NOW()),
  
  -- Eastern Region
  ('Koforidua', 'Eastern', 'regional', 'Eastern Region', 'ER-000-0000', NOW(), NOW()),
  
  -- Volta Region
  ('Ho', 'Volta', 'regional', 'Volta Region', 'VR-000-0000', NOW(), NOW()),
  
  -- Oti Region
  ('Dambai', 'Oti', 'regional', 'Oti Region', 'OT-000-0000', NOW(), NOW()),
  
  -- Northern Region
  ('Tamale', 'Northern', 'regional', 'Northern Region', 'NR-000-0000', NOW(), NOW()),
  
  -- Savannah Region
  ('Damongo', 'Savannah', 'regional', 'Savannah Region', 'SV-000-0000', NOW(), NOW()),
  
  -- North East Region
  ('Nalerigu', 'North East', 'regional', 'North East Region', 'NE-000-0000', NOW(), NOW()),
  
  -- Upper East Region
  ('Bolgatanga', 'Upper East', 'regional', 'Upper East Region', 'UE-000-0000', NOW(), NOW()),
  
  -- Upper West Region
  ('Wa', 'Upper West', 'regional', 'Upper West Region', 'UW-000-0000', NOW(), NOW()),
  
  -- Bono Region
  ('Sunyani', 'Bono', 'regional', 'Bono Region', 'BA-000-0000', NOW(), NOW()),
  
  -- Bono East Region
  ('Techiman', 'Bono East', 'regional', 'Bono East Region', 'BE-000-0000', NOW(), NOW()),
  
  -- Ahafo Region
  ('Goaso', 'Ahafo', 'regional', 'Ahafo Region', 'AF-000-0000', NOW(), NOW())
ON CONFLICT (name) 
DO UPDATE SET 
  region = EXCLUDED.region,
  type = EXCLUDED.type,
  address = EXCLUDED.address,
  gps_code = EXCLUDED.gps_code,
  updated_at = NOW();

-- Updated type from 'Head Office' to 'head_office' to match CHECK constraint
-- Add QCC Head Office as a special location
INSERT INTO locations (name, region, type, address, gps_code, created_at, updated_at)
VALUES 
  ('QCC Head Office', 'Greater Accra', 'head_office', 'Accra, Greater Accra Region', 'GA-001-0001', NOW(), NOW())
ON CONFLICT (name) 
DO UPDATE SET 
  region = EXCLUDED.region,
  type = EXCLUDED.type,
  address = EXCLUDED.address,
  gps_code = EXCLUDED.gps_code,
  updated_at = NOW();
