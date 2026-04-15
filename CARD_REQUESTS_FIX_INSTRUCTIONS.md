# Business Card Requests - Schema Fix Required

## Problem

The `card_requests` table is missing the columns needed to store business card details. The error occurs when trying to submit a card request:

\`\`\`
Could not find the 'notes' column of 'card_requests' in the schema cache
\`\`\`

## Root Cause

The business card form collects these fields:
- Employee Name
- Job Title
- Department
- Quantity
- Phone
- Email
- Urgency Level
- Design Notes

But the `card_requests` table doesn't have columns for these fields.

## Solution

Run the SQL migration script to add the missing columns.

### Step 1: Run SQL Migration

1. Open **Supabase Dashboard** → **SQL Editor**
2. Copy the contents of `scripts/fix-card-requests-fields.sql`
3. Paste into SQL Editor
4. Click **Run**

### What the Migration Does

\`\`\`sql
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
\`\`\`

### Step 2: Restart Dev Server

After running the migration, restart your development server:

\`\`\`powershell
# Stop current server (Ctrl+C)
npm run dev
\`\`\`

### Step 3: Test Business Card Requests

1. Navigate to `/dashboard/business-cards`
2. Click "New Request"
3. Fill in all fields:
   - Employee Name
   - Job Title
   - Department (or enter custom)
   - Quantity
   - Card Type
   - Phone Number
   - Email Address
   - Urgency Level
   - Design Notes
4. Submit the form
5. Verify no errors appear
6. Check the request was created successfully

## Code Changes Made

Updated `app/api/card-requests/route.ts` to use the individual columns instead of storing everything in a `notes` JSON field.

**Before:**
\`\`\`typescript
const validPayload: any = {
  request_number: body.request_number,
  card_type: body.card_type,
  purpose: body.purpose,
  requested_amount: body.amount || 0,
  requested_by: body.requested_by,
  status: "pending",
  notes: JSON.stringify({
    employee_name: body.employee_name,
    // ... other fields
  })
}
\`\`\`

**After:**
\`\`\`typescript
const validPayload: any = {
  request_number: body.request_number,
  card_type: body.card_type,
  purpose: body.purpose,
  requested_amount: body.amount || 0,
  requested_by: body.requested_by,
  status: "pending",
  employee_name: body.employee_name,
  job_title: body.job_title,
  department: body.department,
  quantity: body.quantity,
  phone: body.phone,
  email: body.email,
  urgency: body.urgency,
  design_notes: body.design_notes
}
\`\`\`

## Why This Approach is Better

1. **Type Safety** - Individual columns have specific data types
2. **Queryable** - Can filter/search by employee name, urgency, etc.
3. **Indexed** - Can add indexes for better performance
4. **Clearer Schema** - Database structure matches form fields
5. **No Parsing** - Don't need to parse JSON to access data

## Files Modified

- `app/api/card-requests/route.ts` - Updated to use individual columns

## Files to Execute

- `scripts/fix-card-requests-fields.sql` - Run this in Supabase SQL Editor

---

**CRITICAL:** You MUST run the SQL migration before testing business card requests. The API code now expects these columns to exist.
