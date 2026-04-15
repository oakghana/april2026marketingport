# CRITICAL: Update Foreign Key for Pest Request Services

## Problem
The `pest_request_services` table is referencing the wrong table. It should reference `pest_service_types` (with 25 records shown in Supabase) instead of `pest_services`.

## SQL Migration Required

Run this in Supabase SQL Editor:

\`\`\`sql
-- Drop old foreign key if it exists
ALTER TABLE pest_request_services 
DROP CONSTRAINT IF EXISTS pest_request_services_service_id_fkey;

-- Add new foreign key to pest_service_types
ALTER TABLE pest_request_services
ADD CONSTRAINT pest_request_services_service_id_fkey 
FOREIGN KEY (service_id) 
REFERENCES pest_service_types(id) 
ON DELETE SET NULL;

-- Add index for better performance
CREATE INDEX IF NOT EXISTS idx_pest_request_services_service_id 
ON pest_request_services(service_id);
\`\`\`

## What This Does

1. Removes the old foreign key constraint pointing to `pest_services`
2. Creates new foreign key constraint pointing to `pest_service_types`
3. Adds an index for better query performance

## Services in Database

From your screenshot, `pest_service_types` contains:
- Bees
- Bad Bugs
- Bats
- Birds
- Cockroach Control
- Houseflies
- Mosquitoes
- Rodent Control
- Rodent
- Termite Control
- Termites Control
- Ticks and Fleas
- Crawling Insects
- Insects
- Insect Control
- Pests Control
- Reptile Control
- Compound Spraying
- Fogging
- Fumigation
- ...and more

Total: 25+ service types available for users to choose from.

## Code Changes Already Made

### 1. API Endpoints Updated
- `app/api/pest-requests/[id]/route.ts` - Now queries `pest_service_types`
- `app/api/pest-requests/route.ts` - Now queries `pest_service_types`
- `app/api/lookup/service-types/route.ts` - Now queries `pest_service_types`

### 2. View Pages Updated
- `app/dashboard/pest-requests/[id]/page.tsx` - Now uses `pest_service_types.service_name`

### Changes Summary:
\`\`\`typescript
// OLD (wrong table)
pest_services(id, name)
service?.pest_services?.name

// NEW (correct table)
pest_service_types(id, service_name)
service?.pest_service_types?.service_name
\`\`\`

## Testing After Migration

1. Run the SQL migration above
2. Restart dev server
3. Create new pest request
4. Select services from dropdown (should show all 25+ services)
5. Submit request
6. View request - verify services display
7. Generate PDF - verify services appear

## Why This is Better

✅ Uses the correct lookup table with 25+ service types
✅ Users can choose from comprehensive list
✅ Consistent with database schema
✅ Better data integrity with proper foreign key
✅ Faster queries with index

---

**EXECUTE THIS SQL FIRST** before testing pest requests!
