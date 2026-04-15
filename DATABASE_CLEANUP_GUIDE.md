# Database Cleanup and Schema Fix Guide

## Overview
This guide provides SQL scripts to fix schema issues and clean up test data for a fresh start.

---

## Scripts Provided

### 1. `FIX_SCHEMA_ISSUES.sql` - Schema Validation and Fixes
**Purpose:** Check and fix missing columns, remove incorrect columns, verify JSONB fields

**Run this FIRST** before cleaning data to ensure your schema is correct.

### 2. `CLEANUP_ALL_DATA.sql` - Data Cleanup
**Purpose:** Delete all pest requests, estimates, invoices, and related data for fresh testing

**Run this SECOND** after schema is fixed.

### 3. `FIX_ESTIMATE_CLIENT_IDS.sql` - Backfill Client IDs
**Purpose:** Link existing estimates to clients (only if you have data to preserve)

**Skip this** if you're doing a fresh start.

---

## Execution Order

### Step 1: Run Schema Fixes (REQUIRED)

1. Open your **Supabase SQL Editor**
2. Copy and paste the entire contents of `FIX_SCHEMA_ISSUES.sql`
3. Click **Run** or press `Ctrl+Enter`
4. Review the output messages:
   - `OK:` means the schema is correct
   - `FIXED:` means a column was added or fixed
   - `WARNING:` means manual attention needed

**Expected Output:**
\`\`\`
NOTICE: OK: invoices table does not have paid_amount column (correct)
NOTICE: OK: invoices.line_items JSONB exists
NOTICE: OK: invoices.extra JSONB exists
NOTICE: OK: payments table does not have notes column
NOTICE: OK: All required columns exist in payments table
... (more status messages)
NOTICE: === SCHEMA VALIDATION REPORT ===
NOTICE: INVOICES TABLE:
NOTICE:   - line_items (JSONB): ✓
NOTICE:   - extra (JSONB): ✓
NOTICE:   - paid_amount: ✓ (correctly absent)
... (complete report)
\`\`\`

### Step 2: Clean All Data (OPTIONAL - Fresh Start)

⚠️ **WARNING: This will permanently delete ALL data!**

Only run this if you want to start completely fresh for testing.

1. **Make a backup** if you have any data you want to keep
2. Open Supabase SQL Editor
3. Copy and paste the entire contents of `CLEANUP_ALL_DATA.sql`
4. Click **Run**
5. Review the verification output

**Expected Output:**
\`\`\`
NOTICE: Deleted all payments
NOTICE: Deleted all marketing team assignments
NOTICE: Deleted all pest request services
NOTICE: Deleted all related notifications
NOTICE: Deleted all invoices
NOTICE: Deleted all estimates
NOTICE: Deleted all pest requests
NOTICE: Reset all ID sequences to start from 1
NOTICE: === CLEANUP VERIFICATION ===
NOTICE: Pest Requests remaining: 0
NOTICE: Estimates remaining: 0
NOTICE: Invoices remaining: 0
NOTICE: Payments remaining: 0
NOTICE: SUCCESS: All data cleaned successfully!
\`\`\`

---

## Key Schema Changes Made

### Invoices Table
- ✅ **REMOVED:** `paid_amount` column (calculated dynamically from payments)
- ✅ **ENSURED:** `line_items` JSONB column exists
- ✅ **ENSURED:** `extra` JSONB column exists (contains: jcr_number, location_id, prepared_by, source, etc.)

### Payments Table
- ✅ **REMOVED:** `notes` column (doesn't exist in schema)
- ✅ **VERIFIED:** Required columns exist (invoice_id, amount, payment_date, payment_method, reference_number)

### Estimates Table
- ✅ **ENSURED:** `client_id` column exists
- ✅ **ENSURED:** `jcr_number` column exists
- ✅ **ENSURED:** `invoice_generated` boolean column exists

### Pest Requests Table
- ✅ **ENSURED:** `client_id` column exists
- ✅ **ENSURED:** `location_id` column exists

### Audit Logs Table
- ✅ **ENSURED:** `old_values` JSONB column exists
- ✅ **ENSURED:** `new_values` JSONB column exists

---

## After Running Scripts

### Test the Application

1. **Start the dev server:**
   \`\`\`powershell
   npm run dev
   \`\`\`

2. **Create a new pest request:**
   - Go to Marketing Module → Pest Requests → New Request
   - Fill in all fields
   - Submit and verify no errors

3. **Generate an estimate:**
   - Open the pest request
   - Click "Generate Estimate"
   - Add line items and JCR number
   - Save estimate

4. **Create an invoice:**
   - Go to Accounts Module → Estimates
   - Select an estimate with JCR
   - Click "Generate Invoice"
   - Verify "Source: JCR Estimate" badge appears

5. **Make a payment:**
   - Go to Invoices → View Invoice
   - Click "Make Payment"
   - Enter payment details
   - Submit and verify no errors

6. **Test head office restrictions:**
   - Login as head office marketing user
   - Try to view a regional pest request
   - Verify "View Only Mode" warning appears
   - Confirm Edit/Delete buttons are hidden
   - Verify Print/Download still work

---

## Common Issues and Solutions

### Issue: "Column does not exist" errors
**Solution:** Run `FIX_SCHEMA_ISSUES.sql` again

### Issue: Foreign key constraint violations
**Solution:** Run cleanup script in the correct order (it handles dependencies)

### Issue: Sequence not reset
**Solution:** Manually reset sequences:
\`\`\`sql
ALTER SEQUENCE pest_requests_id_seq RESTART WITH 1;
ALTER SEQUENCE estimates_table_id_seq RESTART WITH 1;
ALTER SEQUENCE invoices_id_seq RESTART WITH 1;
\`\`\`

### Issue: Old data still appears
**Solution:** Clear browser cache and refresh page

---

## Optional: Partial Cleanup

If you want to delete only specific data types:

### Delete only invoices and payments:
\`\`\`sql
DELETE FROM payments;
DELETE FROM invoices;
\`\`\`

### Delete only estimates:
\`\`\`sql
DELETE FROM estimates_table;
\`\`\`

### Delete only pest requests:
\`\`\`sql
DELETE FROM pest_request_services;
DELETE FROM marketing_team_assignments WHERE request_type = 'pest';
DELETE FROM pest_requests;
\`\`\`

---

## Backup Before Cleanup

If you want to keep a backup before cleanup:

\`\`\`sql
-- Create backup tables
CREATE TABLE pest_requests_backup AS SELECT * FROM pest_requests;
CREATE TABLE estimates_table_backup AS SELECT * FROM estimates_table;
CREATE TABLE invoices_backup AS SELECT * FROM invoices;
CREATE TABLE payments_backup AS SELECT * FROM payments;

-- After cleanup, if you need to restore:
-- INSERT INTO pest_requests SELECT * FROM pest_requests_backup;
-- (etc.)
\`\`\`

---

## Summary

1. ✅ **Run `FIX_SCHEMA_ISSUES.sql`** to ensure all columns are correct
2. ✅ **Run `CLEANUP_ALL_DATA.sql`** to delete all test data (optional)
3. ✅ **Test application** with fresh data entry
4. ✅ **Verify all features** work as expected

All schema issues should now be resolved, and you can start testing with clean data!
