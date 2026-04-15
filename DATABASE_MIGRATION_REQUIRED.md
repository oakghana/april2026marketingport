# CRITICAL: SQL Migration Required

## ⚠️ DATABASE SETUP REQUIRED BEFORE TESTING ⚠️

The non-staff pest request system requires new database columns that **MUST** be created before the application will work.

## ✅ TYPE ERROR FIXED (Latest Update)

**Important**: The `assigned_location_id` type mismatch has been corrected. The column is now defined as UUID to properly match `locations.id` (which is UUID PRIMARY KEY). The migration script is ready to run successfully.

## Step-by-Step Migration Instructions

### 1. Access Supabase SQL Editor
1. Go to https://supabase.com/dashboard
2. Select your project: `finalmarketingapp27oct25`
3. Click **SQL Editor** in the left sidebar
4. Click **New Query**

### 2. Run the Migration Script
Copy and paste the entire contents of this file into the SQL editor:
\`\`\`
scripts/26-add-non-client-pest-request-fields.sql
\`\`\`

### 3. Execute the Script
- Click **Run** button (or press Ctrl+Enter)
- Wait for success message
- You should see notices about columns being added

### 4. Verify Columns Were Created
Run this query to verify:
\`\`\`sql
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'pest_requests' 
AND column_name IN (
  'requester_email',
  'facility_type',
  'number_of_rooms',
  'custom_location_name',
  'gps_latitude',
  'gps_longitude',
  'assigned_location_id',
  'claimed_by',
  'claimed_at',
  'is_from_non_staff'
);
\`\`\`

You should see 10 rows returned.

### 5. Restart the Application
After running the migration:
\`\`\`powershell
# Stop the server (Ctrl+C if running)
pnpm dev
\`\`\`

## What the Migration Does

The migration adds these columns to `pest_requests` table:

| Column | Type | Purpose |
|--------|------|---------|
| `requester_email` | VARCHAR(255) | Email for non-staff users |
| `facility_type` | VARCHAR(100) | Type of facility (residential, commercial, etc.) |
| `number_of_rooms` | INTEGER | Number of rooms in facility |
| `custom_location_name` | VARCHAR(255) | Custom location name for non-staff |
| `gps_latitude` | DECIMAL(10,8) | GPS latitude coordinate |
| `gps_longitude` | DECIMAL(11,8) | GPS longitude coordinate |
| `assigned_location_id` | UUID (FK) | Regional office assigned to handle |
| `claimed_by` | UUID (FK) | Marketing user who claimed request |
| `claimed_at` | TIMESTAMP | When request was claimed |
| `is_from_non_staff` | BOOLEAN | Flag for non-staff requests |

## Current Error

\`\`\`
Could not find the 'custom_location_name' column of 'pest_requests' in the schema cache
\`\`\`

This error occurs because the columns don't exist in the database yet. The migration MUST be run first.

## After Migration

Once the migration is complete, the following features will work:

✅ Non-staff users can submit pest requests with custom location details
✅ Regional marketing receives assigned requests in their dashboard
✅ Claim/release system for managing request ownership
✅ Badge notifications for unclaimed requests
✅ Head office can view all requests
✅ Full workflow tracking for non-staff users

## Troubleshooting

**If migration fails:**
1. Check if you have admin access to the Supabase project
2. Verify you're connected to the correct database
3. Check for existing column conflicts (unlikely with IF NOT EXISTS)

**If errors persist after migration:**
1. Clear Supabase cache: Settings → Database → Reset Schema Cache
2. Restart the Next.js dev server
3. Clear browser cache

## Need Help?

Contact the database administrator or check Supabase logs for detailed error messages.
