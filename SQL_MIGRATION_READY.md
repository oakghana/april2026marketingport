# ✅ SQL Migration Script Ready

## Type Error Fixed

The `assigned_location_id` column type error has been corrected:

**Previous (Incorrect)**:
\`\`\`sql
assigned_location_id INTEGER REFERENCES locations(id)
\`\`\`

**Current (Correct)**:
\`\`\`sql
assigned_location_id UUID REFERENCES locations(id)
\`\`\`

## Why UUID?

The `locations` table was created with:
\`\`\`sql
CREATE TABLE locations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ...
)
\`\`\`

So the foreign key must also be UUID to match.

## Next Steps

### 1. Run the Migration
Open Supabase SQL Editor and run:
\`\`\`
scripts/26-add-non-client-pest-request-fields.sql
\`\`\`

### 2. What Will Be Created
- `requester_email` (VARCHAR) - Non-staff user email
- `facility_type` (VARCHAR) - residential/commercial/industrial/agricultural
- `number_of_rooms` (INTEGER) - Room count
- `custom_location_name` (VARCHAR) - Facility name from non-staff user
- `gps_latitude` (DECIMAL) - GPS coordinate
- `gps_longitude` (DECIMAL) - GPS coordinate
- `assigned_location_id` (UUID) - Regional office assignment ✅ FIXED
- `claimed_by` (UUID) - Marketing user who claimed request
- `claimed_at` (TIMESTAMP) - When request was claimed
- `is_from_non_staff` (BOOLEAN) - Routing flag

Plus 5 indexes for efficient queries.

### 3. Test the System

After migration, test:

1. **Non-Staff User Flow**:
   - Login as non-staff user
   - Create pest request
   - Fill email, facility type, rooms, location name, GPS
   - Select assigned regional office
   - Submit request

2. **Regional Marketing Dashboard**:
   - Login as marketing-regional user
   - See badge notification for unclaimed request
   - View request in list (assigned to their location)
   - Click "Claim Request" button
   - Process request (create estimate, etc.)

3. **Head Office Marketing**:
   - Login as marketing-head-office user
   - See all non-staff requests (all locations)
   - View claimed requests (read-only if claimed by others)
   - Can release any claimed request if needed

## Verification Query

After running migration, verify with:
\`\`\`sql
SELECT 
  column_name, 
  data_type, 
  is_nullable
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

Should return 10 rows showing all new columns.

## Troubleshooting

### If Migration Fails

1. **Check Supabase Connection**: Ensure you're connected to the correct project
2. **Review Error Message**: Look for specific column or constraint names
3. **Check Existing Schema**: Run `\d pest_requests` to see current table structure
4. **Manual Rollback** (if needed):
   \`\`\`sql
   ALTER TABLE pest_requests 
   DROP COLUMN IF EXISTS requester_email,
   DROP COLUMN IF EXISTS facility_type,
   DROP COLUMN IF EXISTS number_of_rooms,
   DROP COLUMN IF EXISTS custom_location_name,
   DROP COLUMN IF EXISTS gps_latitude,
   DROP COLUMN IF EXISTS gps_longitude,
   DROP COLUMN IF EXISTS assigned_location_id,
   DROP COLUMN IF EXISTS claimed_by,
   DROP COLUMN IF EXISTS claimed_at,
   DROP COLUMN IF EXISTS is_from_non_staff;
   \`\`\`

### If App Still Shows Errors

1. **Restart Dev Server**: Stop and restart `npm run dev`
2. **Clear Supabase Cache**: Run `SELECT pg_reload_conf();` in Supabase
3. **Check API Logs**: Look for specific column errors in terminal
4. **Verify Data Types**: Ensure all column types match expectations

## Files Modified (All Committed to GitHub)

- ✅ `scripts/26-add-non-client-pest-request-fields.sql` - Migration script
- ✅ `components/requests/pest-control-form.tsx` - Conditional form fields
- ✅ `app/api/pest-requests/route.ts` - GET/POST with non-staff support
- ✅ `app/api/pest-requests/[id]/claim/route.ts` - Claim/release endpoint
- ✅ `app/api/pest-requests/non-staff-count/route.ts` - Badge count API
- ✅ `app/dashboard/pest-requests/[id]/page.tsx` - Detail page with claim buttons
- ✅ `DATABASE_MIGRATION_REQUIRED.md` - Setup instructions
- ✅ `NON_STAFF_REQUEST_SYSTEM.md` - System documentation
- ✅ `IMPLEMENTATION_STATUS.md` - Progress tracking

**All code is committed to branch `2branch` and pushed to GitHub.**

## What's Next After Migration

Once the database columns exist, you asked to work on:

1. **Registration Page** - User registration functionality on login page
2. **Role-Based Menus** - Fix sidebar menu for head-office-marketing role
3. **Assignment System** - Head of marketing assigns tasks to teams
4. **PDF Reports** - Generate PDF reports for all request types
5. **Tracking Dashboard** - Non-staff users track their request status

Currently waiting for you to run the SQL migration so we can test the non-staff request system, then proceed to registration page development.
