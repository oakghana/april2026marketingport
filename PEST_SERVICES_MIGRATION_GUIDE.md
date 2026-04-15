# Pest Services Migration Guide

## Overview
This migration converts existing `service_type` text data in the `pest_requests` table to the new `pest_request_services` table structure, enabling support for multiple services per request.

## What This Migration Does

1. **Reads existing data**: Looks at all `pest_requests` with a `service_type` value
2. **Matches services**: Tries to find matching service in `pest_services` lookup table
3. **Creates entries**: Inserts corresponding rows in `pest_request_services` table
4. **Handles unmatched**: If service name doesn't match lookup table, saves as `custom_service_name`
5. **Prevents duplicates**: Only migrates requests that don't already have services

## How to Run the Migration

### Option 1: Via Supabase Dashboard (Recommended)

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Click **New Query**
4. Copy the contents of `scripts/migrate-pest-services.sql`
5. Paste into the editor
6. Click **Run**
7. Review the migration report at the bottom

### Option 2: Via Command Line (psql)

\`\`\`bash
# Set your Supabase database connection string
$env:DATABASE_URL="postgresql://postgres:[YOUR-PASSWORD]@[YOUR-PROJECT-REF].supabase.co:5432/postgres"

# Run the migration
psql $env:DATABASE_URL -f scripts/migrate-pest-services.sql
\`\`\`

### Option 3: Via Node.js Script

Create and run this script:

\`\`\`javascript
// run-migration.js
const { createClient } = require('@supabase/supabase-js')
const fs = require('fs')

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

const supabase = createClient(supabaseUrl, supabaseKey)

async function runMigration() {
  const sql = fs.readFileSync('scripts/migrate-pest-services.sql', 'utf8')
  const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql })
  
  if (error) {
    console.error('Migration failed:', error)
  } else {
    console.log('Migration successful:', data)
  }
}

runMigration()
\`\`\`

## Verification Steps

After running the migration:

1. **Check migration count**:
\`\`\`sql
SELECT COUNT(DISTINCT pest_request_id) as migrated_requests
FROM pest_request_services
WHERE notes = 'Migrated from service_type field';
\`\`\`

2. **Verify data integrity**:
\`\`\`sql
-- Check if any requests still have service_type but no services
SELECT pr.id, pr.service_type
FROM pest_requests pr
WHERE pr.service_type IS NOT NULL 
  AND pr.service_type != ''
  AND NOT EXISTS (
    SELECT 1 FROM pest_request_services prs 
    WHERE prs.pest_request_id = pr.id
  );
\`\`\`

3. **Test the application**:
   - Open http://localhost:3000/dashboard/pest-requests
   - Check that existing requests now show services in the table
   - Click "View" on a request to see service details
   - Try editing a request to ensure services load correctly

## Rollback (If Needed)

If something goes wrong, you can rollback:

\`\`\`sql
-- Remove migrated services only
DELETE FROM pest_request_services
WHERE notes = 'Migrated from service_type field';
\`\`\`

## After Migration is Verified

Once you've confirmed everything works correctly:

1. **Remove the service_type column** (optional, for cleanup):
\`\`\`sql
ALTER TABLE pest_requests DROP COLUMN IF EXISTS service_type;
\`\`\`

2. **Update the migration notes** to remove the identifier:
\`\`\`sql
UPDATE pest_request_services
SET notes = NULL
WHERE notes = 'Migrated from service_type field';
\`\`\`

## Troubleshooting

### Issue: "No services were migrated"
- Check if `service_type` column has data: `SELECT COUNT(*) FROM pest_requests WHERE service_type IS NOT NULL`
- Verify `pest_request_services` table exists and is accessible

### Issue: "Services show as custom instead of from lookup"
- This means the service names don't match the `pest_services` table
- Check: `SELECT DISTINCT service_type FROM pest_requests WHERE service_type IS NOT NULL`
- Compare with: `SELECT name FROM pest_services`
- Update pest_services table with missing service names if needed

### Issue: "Duplicate services created"
- The script has duplicate prevention built-in
- If duplicates occur, run: `DELETE FROM pest_request_services WHERE id NOT IN (SELECT MIN(id) FROM pest_request_services GROUP BY pest_request_id, service_id, custom_service_name)`

## Support

If you encounter issues:
1. Check the Supabase logs for detailed error messages
2. Verify database permissions (service role key has full access)
3. Ensure all tables (pest_requests, pest_request_services, pest_services) exist
4. Check the application is using the latest code with services support
