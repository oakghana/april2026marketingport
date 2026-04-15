# Invoice Population Bug Fix

## Issue Description
Invoices raised at the "Raise Invoice" page were not appearing in the "All Invoices" page despite successful creation.

## Root Causes Identified

### 1. Missing `location_id` Column
**CRITICAL:** The invoices table was missing the `location_id` column entirely. The API was trying to set this field but it didn't exist in the database schema, causing insertion failures.

### 2. Missing `discount_percentage` and `discount_amount` Columns
The API was trying to store discount information but these columns were missing from the schema.

### 3. Code Issue (Already Fixed)
The POST endpoint was attempting to store `location_id` in the `extra` JSONB field as a fallback, but the GET endpoint expected it as a direct column for filtering.

## Fixes Applied

### 1. Fixed Invoice Creation (POST Route)
**File:** `app/api/invoices/route.ts`

**Changes:**
- Added `location_id` as a direct column in the invoice insert data
- Added `prepared_by` as a direct column in the invoice insert data
- These fields are now set at the root level of `invoiceData`, not just in the `extra` JSONB

**Before:**
\`\`\`typescript
const invoiceData: any = {
  invoice_number: invoiceNumber,
  // ... other fields
  created_by: authUser.id,
}
// location_id was only in extra JSONB
\`\`\`

**After:**
\`\`\`typescript
const invoiceData: any = {
  invoice_number: invoiceNumber,
  // ... other fields
  location_id: body.location_id || estimateLocationId || userProfile.location_id, // Now direct column
  prepared_by: authUser.id, // Now direct column
  created_by: authUser.id,
}
\`\`\`

### 2. Added Console Logging for Debugging
Added detailed logging in both GET and POST routes to track:
- Invoice creation with key fields
- Query results showing total records
- Filtering logic for regional vs head office accounts

### 3. Disabled Caching on Invoice List Page
**File:** `app/dashboard/invoices/page.tsx`

Added `cache: "no-store"` to the fetch request to ensure fresh data is always loaded.

### 4. Database Schema Check
**File:** `ADD_MISSING_INVOICE_COLUMNS.sql`

Created a migration script to ensure all required columns exist on the invoices table:
- `commission_percentage` (DECIMAL)
- `commission_amount` (DECIMAL)
- `payment_terms` (INTEGER)
- `notes` (TEXT)
- `created_by` (UUID)
- `line_items` (JSONB)
- `extra` (JSONB)

## Testing Instructions

### Step 1: Run Database Migration (REQUIRED!)
Execute the SQL script to add the missing `location_id` column and other required fields:

**Run this script in Supabase SQL Editor:**
\`\`\`sql
-- This is in the file: FIX_INVOICES_SCHEMA.sql
\`\`\`

This will:
- ✅ Add `location_id` UUID column with FK to locations table
- ✅ Add `discount_percentage` and `discount_amount` columns
- ✅ Verify all other required columns exist
- ✅ Show you the current invoices count and sample data

### Step 2: Verify Schema
Check that the invoices table has all required columns:

\`\`\`sql
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'invoices' 
  AND table_schema = 'public'
ORDER BY ordinal_position;
\`\`\`

Required columns:
- id (UUID, PK)
- invoice_number (VARCHAR)
- client_id (UUID, FK)
- location_id (UUID, FK) ✅ **Must exist as direct column**
- prepared_by (UUID, FK) ✅ **Must exist as direct column**
- estimate_id (UUID, FK)
- invoice_date (DATE)
- due_date (DATE)
- total_amount (DECIMAL)
- subtotal (DECIMAL)
- discount_percentage (DECIMAL)
- discount_amount (DECIMAL)
- commission_percentage (DECIMAL)
- commission_amount (DECIMAL)
- status (VARCHAR)
- payment_terms (INTEGER)
- notes (TEXT)
- created_by (UUID, FK)
- line_items (JSONB)
- extra (JSONB)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)

### Step 3: Test Invoice Creation Flow

1. **Navigate to Raise Invoice Page**
   - Go to `/dashboard/invoices/raise` or `/dashboard/invoices/pending`
   - Select an estimate with a JCR number
   - Fill in invoice details
   - Click "Generate Invoice"

2. **Check Browser Console**
   Look for log messages:
   \`\`\`
   [Invoices API] Creating invoice with data: {...}
   [Invoices API] Invoice created successfully: {...}
   \`\`\`

3. **Verify Navigation**
   - After success, you should be redirected to `/dashboard/invoices/all`
   - The new invoice should appear in the table immediately

4. **Check Server Logs**
   In your terminal running the dev server, look for:
   \`\`\`
   [Invoices API] Raw query result: { totalRecords: X, ... }
   [Invoices API] Query result: { totalInvoices: X, ... }
   \`\`\`

### Step 4: Verify Data in Database

\`\`\`sql
-- Check all invoices
SELECT 
  id,
  invoice_number,
  client_id,
  location_id,  -- Should be populated (not null)
  prepared_by,  -- Should be populated (not null)
  estimate_id,
  total_amount,
  status,
  created_at
FROM invoices
ORDER BY created_at DESC
LIMIT 10;
\`\`\`

### Step 5: Test "All Invoices" Page

1. Go directly to `/dashboard/invoices/all`
2. Check browser console for:
   \`\`\`
   [Invoices Page] Fetched data: { success: true, invoiceCount: X, ... }
   \`\`\`
3. Verify that all created invoices appear in the table

## Expected Behavior After Fix

✅ **Invoice Creation:**
- When you raise an invoice at `/dashboard/invoices/raise`, it creates a record in the invoices table
- The record includes `location_id` and `prepared_by` as direct columns
- Browser console shows creation success message
- Automatic redirect to "All Invoices" page

✅ **Invoice Listing:**
- The "All Invoices" page at `/dashboard/invoices/all` shows all created invoices
- Regional accounts users see only invoices from their location
- Head office accounts see ALL invoices
- No caching issues - always shows latest data

✅ **Data Integrity:**
- Every invoice has a `location_id` (required for filtering)
- Every invoice has a `prepared_by` (tracks who created it)
- JCR number is preserved from the estimate
- All discount and commission values are stored correctly

## Common Issues and Solutions

### Issue: Invoices still not appearing
**Solution:**
1. Check browser console for errors during fetch
2. Verify the API is returning data: `GET /api/invoices` should return `{ success: true, invoices: [...] }`
3. Check if user role/location is filtering out the invoices
4. Clear browser cache and hard reload (Ctrl+Shift+R)

### Issue: "column does not exist" error
**Solution:**
Run the migration script `ADD_MISSING_INVOICE_COLUMNS.sql` to add missing columns.

### Issue: Location filtering not working
**Solution:**
Verify that `location_id` is being set as a direct column (not just in `extra` JSONB). Check the invoice creation logs in the console.

### Issue: Old invoices missing location_id
**Solution:**
Backfill existing invoices:
\`\`\`sql
-- Update existing invoices to set location_id from extra JSONB
UPDATE invoices
SET location_id = (extra->>'location_id')::uuid
WHERE location_id IS NULL AND extra->>'location_id' IS NOT NULL;

-- Update prepared_by from extra JSONB
UPDATE invoices
SET prepared_by = (extra->>'prepared_by')::uuid
WHERE prepared_by IS NULL AND extra->>'prepared_by' IS NOT NULL;
\`\`\`

## Files Modified

1. ✅ `app/api/invoices/route.ts` - Fixed invoice creation and added logging
2. ✅ `app/dashboard/invoices/page.tsx` - Added cache busting and logging
3. ✅ `ADD_MISSING_INVOICE_COLUMNS.sql` - Database migration script

## Next Steps

After confirming the invoice population fix works:

1. **Invoice Download Functionality**
   - Implement PDF generation endpoint
   - Add "Download PDF" button to invoice actions

2. **Status Tracking on Request Pages**
   - Add workflow status indicators showing:
     - Request Created
     - Assigned to Staff
     - Estimate Prepared
     - Invoice Generated
     - Payment Received

3. **Notification System**
   - Create notifications table
   - Implement notification triggers on assignment changes
   - Add pop-up modal for login notifications
   - Add flash notifications for in-session updates
