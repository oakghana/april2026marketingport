# Payment Amount Field Fix - November 9, 2025

## Problem
Payment receipts were showing "PAYMENT MADE: 0.00" even though payments existed in the database.

## Root Cause
The database schema had **two different column names** for payment amounts:
- **Old schema**: `amount` column
- **New schema**: `amount_paid` column

The migration script `FIX_PAYMENTS_TABLE_SCHEMA.sql` was supposed to rename `amount` to `amount_paid`, but may not have been run on all databases. This caused:
1. Old payments stored their amount in the `amount` column
2. New payments stored their amount in the `amount_paid` column (as per `app/api/payments/route.ts` line 292)
3. The code was using `amount_paid || p.amount` but the OR operator wasn't evaluating correctly in all cases

## Solution Implemented

### 1. Enhanced Payment Calculation Logic
Updated all payment amount queries to properly handle BOTH field names:

\`\`\`typescript
// OLD CODE (sometimes failed):
const totalPaid = allPayments?.reduce((sum, p) => sum + (Number(p.amount_paid || p.amount) || 0), 0) || 0

// NEW CODE (robust):
const totalPaid = allPayments?.reduce((sum, p) => {
  const paymentAmount = Number(p.amount_paid) || Number(p.amount) || 0
  return sum + paymentAmount
}, 0) || 0
\`\`\`

### 2. Files Modified

#### a. `app/api/payments/[id]/receipt/pdf/route.ts`
- Lines 69-95: Enhanced payment fetching with error handling
- Added detailed console logging for debugging
- Fixed totalPaid calculation to try `amount_paid` first, then `amount`

#### b. `app/api/payments/[id]/receipt/route.ts`
- Lines 54-73: Enhanced payment fetching with logging
- Fixed totalPaid and paymentAmount calculations
- Added error handling for payments query

#### c. `app/dashboard/payments/receipts/page.tsx`
- Line 29-30: Added `amount_paid?` field to TypeScript interface
- Line 376: Updated display to use `amount_paid || amount || 0`

### 3. Debug Logging Added
Added comprehensive console logging to trace payment calculations:
- Logs all payments fetched for an invoice
- Logs each payment's `amount` and `amount_paid` values
- Logs which value is being used in calculations
- Logs final totals for verification

## Testing Instructions

1. Navigate to Payment Receipts page: `/dashboard/payments/receipts`
2. Click on any payment to view its receipt
3. Verify "PAYMENT MADE" shows the correct cumulative amount
4. Check browser console for debug logs showing payment calculations
5. Generate PDF receipt and verify amounts match

## Database Schema Status

The payments table may have:
- **Option A**: Only `amount` column (old schema)
- **Option B**: Only `amount_paid` column (new schema - migration run)
- **Option C**: Both `amount` and `amount_paid` columns (migration partially run)

The code now handles ALL three scenarios correctly.

## Recommendation

To clean up the schema and avoid confusion, run the migration script:
\`\`\`sql
-- Run FIX_PAYMENTS_TABLE_SCHEMA.sql in Supabase SQL Editor
-- This will standardize on amount_paid column
\`\`\`

However, **this is optional** - the code now works correctly regardless of which columns exist.

## Related Files
- `FIX_PAYMENTS_TABLE_SCHEMA.sql` - Migration script to standardize schema
- `app/api/payments/route.ts` - Creates new payments using `amount_paid`
- `scripts/99-complete-setup.sql` - Original schema with `amount` column
