# Invoice Regeneration Instructions

## Problem
Invoice `INV-1763992431935-FCE0L` has corrupt line items:
- Line items have quantities but missing `unit_cost` and `chemical_name`
- This happened because frontend sent data with different field names than database expected

## Root Cause Fixed
Updated `app/api/invoices/route.ts` to properly transform line items from frontend format to database format:
- Frontend: `{ chemical, rate, quantity, uom, against }`
- Database: `{ chemical_name, unit_cost, quantity, unit, against }`

## Steps to Fix

### 1. Delete the Corrupt Invoice
Run this SQL to delete the corrupt invoice:

\`\`\`sql
DELETE FROM invoices
WHERE invoice_number = 'INV-1763992431935-FCE0L'
RETURNING invoice_number, total_amount, 'Invoice deleted' as status;
\`\`\`

Or use the full script: `DELETE_CORRUPT_INVOICE.sql`

### 2. Regenerate the Invoice
1. Go to **Dashboard → Invoices → Raise Invoice**
2. Find estimate `EST-251124-0QWW4` in the pending estimates list
3. Click "Select" to load the estimate
4. The line items should now populate correctly with:
   - CYPEX/SYPER METRIN: 134.5 × 111.6 = 15,010.20
   - CRUSHER: 14.56 × 133.9 = 1,949.58
   - Craw Buster: 14.56 × 304.5 = 4,433.52
   - BIF fog: 23.45 × 79.12 = 1,855.36
5. Verify the subtotal shows **23,248.67**
6. Click "Raise Invoice" to create the corrected invoice

### 3. Verify the Fix
After regenerating, the invoice should show:
- Complete line items with chemical names and unit costs
- Correct subtotal calculation
- Proper tax calculations
- All amounts matching between invoice list and PDF

## Prevention
The API now automatically transforms line item data, so future invoices won't have this issue.
