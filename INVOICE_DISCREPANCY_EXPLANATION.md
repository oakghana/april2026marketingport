# Invoice Amount Discrepancy Analysis
## Invoice: INV-1763992431935-FCE0L

### Problem Summary
- **Invoice List Display**: GHS 22,783.69
- **PDF Display**: GHC 736.53 (now fixed to match invoice list)
- **Root Cause**: Estimate has incorrect `total_amount` stored that doesn't match its line items

---

## Root Cause Analysis

### What Happened:
1. **Estimate Created**: An estimate was created with:
   - Line items (chemicals_used) that calculate to **~GHC 736.53**
   - BUT `total_amount` field stored as **GHS 22,783.69**

2. **Invoice Created from Estimate**:
   - Copied `total_amount` = 22,783.69 (WRONG)
   - Copied `line_items` from estimate's chemicals_used (CORRECT)

3. **Display Discrepancy**:
   - Invoice table shows stored `total_amount`: **22,783.69** ✓ (database field)
   - PDF was calculating from line items: **736.53** ✗ (manual calculation)
   - After fix: PDF now shows stored `total_amount`: **22,783.69** ✓ (consistent)

---

## Why This Happened

The estimate's `total_amount` field was stored incorrectly, likely due to one of these scenarios:

### Scenario 1: Manual Override
- User or system manually set `total_amount` to 22,783.69
- Line items don't reflect this total
- Possible copy/paste error or wrong calculation during estimate creation

### Scenario 2: Data Migration Issue
- Estimate imported with incorrect total
- Line items and total not synchronized

### Scenario 3: Calculation Bug
- Bug in estimate creation that calculated wrong total
- Line items stored correctly but total miscalculated

---

## Current State

### Invoice Record (Database):
\`\`\`
invoice_number: INV-1763992431935-FCE0L
total_amount: 22,783.69 (INCORRECT - doesn't match line items)
line_items: [array of items that sum to ~736.53]
\`\`\`

### Display Behavior:
- **Invoice List**: Shows 22,783.69 (from `total_amount` field)
- **Invoice PDF**: Shows 22,783.69 (from `total_amount` field after fix)
- **Line Items Sum**: ~736.53 (calculated from item quantities × rates)

---

## Solution Options

### Option 1: Fix the Invoice Amount (Recommended)
Recalculate the invoice total from line items and update the database:

\`\`\`sql
-- Run the script in FIX_INVOICE_AMOUNT_DISCREPANCY.sql
-- This will:
-- 1. Calculate correct total from line items (~736.53)
-- 2. Apply discount/commission if any
-- 3. Calculate taxes (NHIL, GETFund, COVID, VAT)
-- 4. Update invoice with correct total_tax_inclusive
\`\`\`

**Result**: Invoice will show **736.53** everywhere (list + PDF)

### Option 2: Fix the Line Items
If 22,783.69 is the CORRECT total, then line items are wrong:
- Review and update line items to match the total
- Adjust quantities or rates to sum to 22,783.69

### Option 3: Verify with Client/Estimate
- Check original estimate/quotation sent to client
- Confirm what amount was actually agreed upon
- Fix whichever is incorrect (total or line items)

---

## Investigation Steps

Run these SQL queries to investigate:

\`\`\`sql
-- 1. Check invoice data
\i INVESTIGATE_INVOICE_DISCREPANCY.sql

-- 2. View line-by-line breakdown
-- This will show each line item and its calculated amount

-- 3. Compare with source estimate
-- Check if estimate also has the same issue
\`\`\`

---

## Recommended Action

1. **Investigate First**:
   \`\`\`bash
   # Run investigation script in database
   psql -f INVESTIGATE_INVOICE_DISCREPANCY.sql
   \`\`\`

2. **Verify with Client**:
   - Check what amount was agreed in the original estimate
   - Review email communications or quotations

3. **Apply Fix**:
   - If 736.53 is correct: Run the UPDATE in `FIX_INVOICE_AMOUNT_DISCREPANCY.sql`
   - If 22,783.69 is correct: Update line items to match

4. **Prevent Future Issues**:
   - Add validation in estimate creation to ensure totals match line items
   - Add database constraint or trigger to validate total = sum(line items)

---

## Technical Details

### Current Invoice Creation Flow:
\`\`\`typescript
// app/api/invoices/route.ts (line ~406)
const invoiceData: any = {
  total_amount: body.total_amount || estimateData?.total_amount, // ← Takes from estimate
  line_items: estimateData.chemicals_used // ← Takes from estimate
}
\`\`\`

### Issue:
- Both `total_amount` and `line_items` are copied from estimate
- No validation that they match
- If estimate has bad data, invoice inherits the same bad data

### Prevention:
Add server-side validation:
\`\`\`typescript
// Validate total matches line items
const calculatedTotal = lineItems.reduce((sum, item) => 
  sum + (item.quantity * item.rate), 0
)
if (Math.abs(calculatedTotal - total_amount) > 0.01) {
  throw new Error("Total amount doesn't match line items")
}
\`\`\`

---

## Files to Review

1. **Investigation**: `INVESTIGATE_INVOICE_DISCREPANCY.sql`
2. **Fix Script**: `FIX_INVOICE_AMOUNT_DISCREPANCY.sql`
3. **Invoice API**: `app/api/invoices/route.ts`
4. **Invoice PDF**: `app/api/invoices/[id]/pdf/route.ts`

---

## Conclusion

The invoice shows **22,783.69** because that's what's stored in the database, but the line items only add up to **~736.53**. This is a **data integrity issue** where the estimate (and subsequently the invoice) was created with mismatched data.

**Next Step**: Run the investigation queries to determine which value is correct, then apply the appropriate fix.
