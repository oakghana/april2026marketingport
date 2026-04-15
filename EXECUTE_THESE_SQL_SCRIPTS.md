# EXECUTE THESE TWO SQL SCRIPTS NOW

## Script 1: Fix Card Requests Schema

### Copy and run in Supabase SQL Editor:

\`\`\`sql
-- Add additional fields to card_requests table to store detailed card information
-- These fields are collected by the business card form but were missing from the schema

-- First, drop the UNIQUE constraint if request_number already exists without it
ALTER TABLE card_requests DROP CONSTRAINT IF EXISTS card_requests_request_number_key;

-- Add all columns
ALTER TABLE card_requests
ADD COLUMN IF NOT EXISTS request_number VARCHAR(50),
ADD COLUMN IF NOT EXISTS employee_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS job_title VARCHAR(255),
ADD COLUMN IF NOT EXISTS department VARCHAR(255),
ADD COLUMN IF NOT EXISTS quantity VARCHAR(100),
ADD COLUMN IF NOT EXISTS phone VARCHAR(50),
ADD COLUMN IF NOT EXISTS email VARCHAR(255),
ADD COLUMN IF NOT EXISTS urgency VARCHAR(100),
ADD COLUMN IF NOT EXISTS design_notes TEXT;

-- Add unique constraint separately
ALTER TABLE card_requests ADD CONSTRAINT card_requests_request_number_key UNIQUE (request_number);

-- Add comments for documentation
COMMENT ON COLUMN card_requests.request_number IS 'Unique request identifier';
COMMENT ON COLUMN card_requests.employee_name IS 'Name of the employee for whom the cards are being printed';
COMMENT ON COLUMN card_requests.job_title IS 'Job title to be printed on the card';
COMMENT ON COLUMN card_requests.department IS 'Department name (can be custom input)';
COMMENT ON COLUMN card_requests.quantity IS 'Number of cards requested (e.g., "100", "250", "500")';
COMMENT ON COLUMN card_requests.phone IS 'Phone number to be printed on the card';
COMMENT ON COLUMN card_requests.email IS 'Email address to be printed on the card';
COMMENT ON COLUMN card_requests.urgency IS 'Urgency level (e.g., "standard", "rush", "urgent")';
COMMENT ON COLUMN card_requests.design_notes IS 'Special design requirements or notes';
\`\`\`

**Error this fixes:**
\`\`\`
Could not find the 'requested_amount' column of 'card_requests' in the schema cache
\`\`\`

---

## Script 2: Update Pest Services Foreign Key

### Copy and run in Supabase SQL Editor:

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

**What this fixes:**
- Pest services now pull from `pest_service_types` table (with 25+ service options)
- Dropdown shows: Bees, Bad Bugs, Bats, Birds, Cockroach Control, Houseflies, Mosquitoes, Rodent Control, Termite Control, Insect Control, Reptile Control, Compound Spraying, Fogging, Fumigation, etc.

---

## After Running Both Scripts

### 1. Restart Dev Server
\`\`\`powershell
# Press Ctrl+C to stop
npm run dev
\`\`\`

### 2. Test Card Requests
- Go to `/dashboard/business-cards`
- Create new request
- Verify all fields save correctly
- No more `requested_amount` error

### 3. Test Pest Requests  
- Go to `/dashboard/pest-requests/new`
- Check service dropdown - should show 25+ services
- Select multiple services
- Submit request
- View request - verify services display
- Generate PDF - verify services appear

---

## Summary

**Script 1:** Adds missing columns to `card_requests` table
**Script 2:** Updates `pest_request_services` to use correct lookup table

**Total time:** ~2 minutes
**Risk level:** Low (both use `IF NOT EXISTS` / `IF EXISTS` checks)
**Impact:** Fixes both card requests and pest service selection

---

**EXECUTE BOTH SCRIPTS BEFORE TESTING!**
