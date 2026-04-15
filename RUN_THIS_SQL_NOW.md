# URGENT: Run This SQL Migration Now

## What to Do

### Step 1: Open Supabase SQL Editor
1. Go to your Supabase Dashboard
2. Click **SQL Editor** in the left sidebar
3. Click **New Query**

### Step 2: Run the Migration
Copy and paste this entire SQL script:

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

-- Add comment for documentation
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

Click **RUN** (or press F5)

### Step 3: Verify Success
You should see a message like:
\`\`\`
Success. No rows returned
\`\`\`

This is correct! The migration completed successfully.

### Step 4: Restart Dev Server
In your terminal:
\`\`\`powershell
# Press Ctrl+C to stop current server
npm run dev
\`\`\`

### Step 5: Test Business Card Requests
1. Go to `http://localhost:3000/dashboard/business-cards`
2. Click "New Request"
3. Fill in the form
4. Submit
5. **Verify NO errors appear**

---

## Why This is Needed

The business card form collects 8 additional fields:
- Employee Name
- Job Title  
- Department
- Quantity
- Phone
- Email
- Urgency
- Design Notes

But the `card_requests` table doesn't have columns for these fields. This migration adds them.

## What Was Fixed

✅ Updated API to store fields in individual columns instead of JSON
✅ Migration script adds all missing columns
✅ Uses proper data types for each field
✅ Safe to run (uses `IF NOT EXISTS` checks)

---

**Status:** Ready to execute
**Time required:** < 1 minute
**Risk level:** Low (idempotent - safe to re-run)
