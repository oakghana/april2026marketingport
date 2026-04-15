-- Migration Script: Convert service_type to pest_request_services
-- This script migrates existing pest_requests.service_type data to the pest_request_services table

-- Step 1: Insert services from existing pest_requests that have service_type
-- This will create entries in pest_request_services for each existing pest request
INSERT INTO pest_request_services (pest_request_id, service_id, custom_service_name, quantity, notes)
SELECT 
    pr.id as pest_request_id,
    ps.id as service_id,
    CASE 
        WHEN ps.id IS NULL THEN pr.service_type 
        ELSE NULL 
    END as custom_service_name,
    1 as quantity,
    'Migrated from service_type field' as notes
FROM pest_requests pr
LEFT JOIN pest_services ps ON LOWER(TRIM(ps.name)) = LOWER(TRIM(pr.service_type))
WHERE pr.service_type IS NOT NULL 
    AND pr.service_type != ''
    AND NOT EXISTS (
        SELECT 1 FROM pest_request_services prs 
        WHERE prs.pest_request_id = pr.id
    );

-- Step 2: Verify the migration
-- This query shows how many services were migrated
SELECT 
    COUNT(*) as total_services_migrated,
    COUNT(DISTINCT pest_request_id) as pest_requests_with_services
FROM pest_request_services
WHERE notes = 'Migrated from service_type field';

-- Step 3: Show sample of migrated data
SELECT 
    pr.id,
    pr.service_type as old_service_type,
    prs.service_id,
    ps.name as matched_service_name,
    prs.custom_service_name,
    prs.quantity
FROM pest_requests pr
LEFT JOIN pest_request_services prs ON prs.pest_request_id = pr.id
LEFT JOIN pest_services ps ON ps.id = prs.service_id
WHERE prs.notes = 'Migrated from service_type field'
LIMIT 10;

-- Step 4 (OPTIONAL - Run after verifying migration): Remove service_type column
-- IMPORTANT: Only run this after confirming all data is migrated correctly!
-- Uncomment the line below when ready:
-- ALTER TABLE pest_requests DROP COLUMN IF EXISTS service_type;

-- Summary Report
SELECT 
    'Migration Complete' as status,
    (SELECT COUNT(*) FROM pest_requests WHERE service_type IS NOT NULL AND service_type != '') as requests_with_old_field,
    (SELECT COUNT(DISTINCT pest_request_id) FROM pest_request_services) as requests_with_new_services,
    (SELECT COUNT(*) FROM pest_request_services) as total_services_created;
