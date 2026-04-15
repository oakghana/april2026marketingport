# Fix: Missing assigned_location_id Column in pest_requests Table

## Problem
The application code tries to use `assigned_location_id` column in the `pest_requests` table, but this column doesn't exist in the database schema. This causes the error:

\`\`\`
Could not find the 'assigned_location_id' column of 'pest_requests' in the schema cache
\`\`\`

## Root Cause
The migration script `26-add-non-client-pest-request-fields.sql` was not executed during database setup. This script adds 10 essential columns for non-staff pest requests, including `assigned_location_id`.

## Purpose of assigned_location_id
This column stores which location (office/branch) is assigned to handle a pest control request. It's particularly important for:
- Routing client requests to the appropriate regional marketing office
- Filtering requests by location for staff users
- Tracking which office is responsible for each request

## Solution

### ⭐ Option 1: Run Existing Migration Script (RECOMMENDED)

The complete migration script already exists at:
\`\`\`
scripts/26-add-non-client-pest-request-fields.sql
\`\`\`

This script adds ALL required columns for non-staff pest requests:
- `requester_email` - Email for non-staff users
- `facility_type` - Type of facility (residential, commercial, etc.)
- `number_of_rooms` - Room count
- `custom_location_name` - Custom location name
- `gps_latitude` - GPS latitude coordinate
- `gps_longitude` - GPS longitude coordinate  
- `assigned_location_id` - Regional office assignment (INTEGER FK to locations)
- `claimed_by` - Marketing user who claimed the request
- `claimed_at` - Timestamp when claimed
- `is_from_non_staff` - Flag for non-staff requests

**Steps:**
1. Open Supabase SQL Editor: https://supabase.com/dashboard → Select project → SQL Editor
2. Copy the entire contents of `scripts/26-add-non-client-pest-request-fields.sql`
3. Paste and click "Run"
4. Verify success messages appear

### Option 2: Execute Quick Fix SQL in Supabase Dashboard

1. **Open Supabase SQL Editor:**
   - Go to: https://supabase.com/dashboard
   - Select your project: `qcc_marketing_app`
   - Navigate to: **SQL Editor** (left sidebar)

2. **Copy and paste the following SQL:**

\`\`\`sql
-- Add assigned_location_id column to pest_requests table
ALTER TABLE pest_requests 
ADD COLUMN IF NOT EXISTS assigned_location_id INTEGER REFERENCES locations(id);

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_pest_requests_assigned_location 
ON pest_requests(assigned_location_id);
\`\`\`

3. **Click "Run" to execute**

4. **Verify the column was added:**
\`\`\`sql
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'pest_requests' 
AND column_name = 'assigned_location_id';
\`\`\`

### Option 2: Execute Complete Migration Script

Run the complete migration script located at:
\`\`\`
scripts/ADD_ASSIGNED_LOCATION_COLUMN.sql
\`\`\`

This script includes:
- Column creation with proper checks
- Index creation for performance
- Verification queries

### Option 3: Node.js Script (Informational)

We've provided a Node.js script, but Supabase typically requires SQL Editor access for DDL operations:
\`\`\`bash
node scripts/execute-add-assigned-location.js
\`\`\`

This script will guide you to use the SQL Editor.

## Verification

After executing the migration, verify the fix:

1. **Check column exists:**
\`\`\`sql
\d pest_requests
\`\`\`

2. **Test in application:**
   - Navigate to: http://localhost:3000/dashboard/requests/new?type=pest-control
   - As a client, fill out the pest request form
   - Select a location from the "Assigned Location" dropdown
   - Submit the form
   - Should complete without the "assigned_location_id" error

## Files Modified
- `scripts/ADD_ASSIGNED_LOCATION_COLUMN.sql` - SQL migration script
- `scripts/execute-add-assigned-location.js` - Node.js helper script

## Code References
The `assigned_location_id` column is used in:
- `components/requests/pest-control-form-v2.tsx` (line 629)
- `app/api/pest-requests/route.ts` (lines 371-372)
- `app/api/pest-requests/[id]/route.ts` (line 27)
- `app/api/pest-requests/[id]/claim/route.ts` (lines 41, 61)
- `app/dashboard/pest-requests/[id]/page.tsx` (multiple references)

## Next Steps
1. ✅ Execute the SQL migration in Supabase SQL Editor
2. ✅ Refresh your browser to clear any cached schema
3. ✅ Test pest request creation as both client and staff users
4. ✅ Verify location filtering works in pest requests list

## Notes
- The column is nullable (requests can exist without an assigned location)
- The column references the `locations` table with a foreign key
- An index is created for better query performance when filtering by location
