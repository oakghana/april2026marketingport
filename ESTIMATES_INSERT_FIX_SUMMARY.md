# Estimates Insert Statement Fix - Complete Summary

## Issue Identified
The `POST /api/pest-control-estimates` route was attempting to insert columns that don't exist in the current database schema, causing insert failures.

## Columns Removed from Insert Statement

### ❌ Non-Existent Columns (Removed)
1. **`approval_required_by`** - Not in schema
2. **`is_self_assigned`** - Not in schema  
3. **`target_accounts_type`** - Not in schema

These columns were being set but don't exist in the `estimates_table` schema based on the migration files (`scripts/04-create-estimates-invoices-payments.sql`).

## Columns Kept in Insert Statement

### ✅ Valid Columns (Retained)
1. **`estimate_number`** - VARCHAR(50) ✓
2. **`jcr_number`** - VARCHAR(50) ✓
3. **`pest_request_id`** - UUID (FK to pest_requests) ✓
4. **`location_id`** - UUID (FK to locations) ✓
5. **`discount_percentage`** - DECIMAL(5,2) ✓
6. **`commission_percentage`** - DECIMAL(5,2) ✓
7. **`total_amount`** - DECIMAL(12,2) ✓
8. **`subtotal`** - DECIMAL(12,2) ✓
9. **`discount_amount`** - DECIMAL(12,2) ✓
10. **`commission_amount`** - DECIMAL(12,2) ✓
11. **`chemicals_used`** - JSONB (if schema migration ran) ✓
12. **`invoice_generated`** - BOOLEAN ✓
13. **`status`** - VARCHAR(50) ✓
14. **`prepared_by`** - UUID (FK to user_profiles) ✓

## Code Changes Made

### File: `app/api/pest-control-estimates/route.ts`

#### 1. Removed Unused Variable Declarations
\`\`\`typescript
// REMOVED:
let approvalRequiredBy = null

// REMOVED:
const creatorLocation = userProfile.locations as any
const isHeadOfficeLocation = ...
const targetAccountsType = isHeadOfficeLocation ? "head-office-accounts" : "regional-accounts"
\`\`\`

#### 2. Cleaned Up Insert Statement
\`\`\`typescript
// BEFORE (with non-existent columns):
.insert({
  estimate_number: estimateNumber,
  jcr_number,
  pest_request_id,
  location_id: userProfile.location_id,
  discount_percentage,
  commission_percentage: commission_rate,
  total_amount: total_cost,
  subtotal: total_cost,
  discount_amount: (total_cost * discount_percentage / 100),
  commission_amount: (total_cost * commission_rate / 100),
  chemicals_used: chemicals_used,
  invoice_generated: finalStatus === "sent_to_accounts",
  status: finalStatus,
  approval_required_by: approvalRequiredBy,        // ❌ DOESN'T EXIST
  prepared_by: user.id,
  is_self_assigned: isModuleHead && !isAssigned,   // ❌ DOESN'T EXIST
  target_accounts_type: targetAccountsType,        // ❌ DOESN'T EXIST
})

// AFTER (only existing columns):
.insert({
  estimate_number: estimateNumber,
  jcr_number,
  pest_request_id,
  location_id: userProfile.location_id,
  discount_percentage,
  commission_percentage: commission_rate,
  total_amount: total_cost,
  subtotal: total_cost,
  discount_amount: discountAmount,
  commission_amount: commissionAmount,
  chemicals_used: chemicals_used,
  invoice_generated: finalStatus === "sent_to_accounts",
  status: finalStatus,
  prepared_by: user.id,
  // ready_for_accounts: finalStatus === "sent_to_accounts", // Uncomment if column exists
})
\`\`\`

#### 3. Fixed Approval Notification Logic
\`\`\`typescript
// BEFORE:
approval_required_by: approvalRequiredBy  // Used undefined variable

// AFTER:
// Determine approver dynamically when sending notifications
const userLocation = userProfile.locations as any
const isHeadOffice = userLocation?.type === "Head Office" || userLocation?.name?.toLowerCase().includes("head office")
const approverRoleName = isHeadOffice ? "Marketing Head" : "Regional HOD"
\`\`\`

#### 4. Updated Response JSON
\`\`\`typescript
// BEFORE:
return NextResponse.json({
  success: true,
  data: {
    ...estimate,
    requires_approval: requiresApproval,
    approval_required_by: approvalRequiredBy  // ❌ Undefined variable
  },
  message: requiresApproval && finalStatus === "pending_approval" 
    ? `Estimate created and sent for ${approvalRequiredBy} approval`  // ❌ Undefined
    : "Estimate created successfully",
})

// AFTER:
return NextResponse.json({
  success: true,
  data: {
    ...estimate,
    requires_approval: requiresApproval,
  },
  message: requiresApproval && finalStatus === "pending_approval" 
    ? `Estimate created and sent for approval`
    : "Estimate created successfully",
})
\`\`\`

## Schema Verification Steps

### Run This SQL in Supabase to Verify Schema
\`\`\`bash
# File created: CHECK_ESTIMATES_SCHEMA_COMPLETE.sql
\`\`\`

This diagnostic script will:
1. ✅ Show ALL columns in estimates_table with types
2. ✅ Check which columns exist vs what code expects
3. ✅ Verify data types (UUID vs INTEGER, VARCHAR lengths)
4. ✅ Check foreign key constraints
5. ✅ Sample existing data to see actual structure
6. ✅ Check nullable columns and defaults

## Next Steps

### 1. Run Schema Diagnostic
\`\`\`sql
-- Execute in Supabase SQL Editor:
-- CHECK_ESTIMATES_SCHEMA_COMPLETE.sql
\`\`\`

### 2. Apply Missing Columns (If Needed)
If the diagnostic shows `chemicals_used`, `ready_for_accounts`, or other expected columns are missing:
\`\`\`sql
-- Execute in Supabase SQL Editor:
-- FIX_ESTIMATE_SCHEMA_ERRORS.sql
\`\`\`

### 3. Reload Schema Cache
After any schema changes:
\`\`\`sql
NOTIFY pgrst, 'reload schema';
\`\`\`

### 4. Test Estimate Creation
- Try creating an estimate from the Marketing dashboard
- Verify no more "column does not exist" errors
- Check that all data saves correctly

## Expected Behavior After Fix

### ✅ Should Work:
- Creating estimates with discount/commission
- Estimates requiring approval (discount/commission > 5%)
- Estimates sent directly to accounts (no approval needed)
- JCR number validation
- Location-based routing
- Duplicate estimate prevention

### ❌ Removed Features (Columns Don't Exist):
- `approval_required_by` tracking (can be reimplemented via notifications)
- `is_self_assigned` flag (can be computed from assignments table)
- `target_accounts_type` routing (can be computed from location)

## Data Type Verification

### Critical Type Checks:
\`\`\`sql
-- pest_request_id: Should be UUID (not INTEGER)
-- location_id: Should be UUID or INTEGER depending on migration
-- estimate_number: Should be VARCHAR(50) max
-- status: Should be VARCHAR(50) max
\`\`\`

## Files Modified
1. ✅ `app/api/pest-control-estimates/route.ts` - Fixed insert statement
2. ✅ `CHECK_ESTIMATES_SCHEMA_COMPLETE.sql` - Created diagnostic script
3. ✅ `ESTIMATES_INSERT_FIX_SUMMARY.md` - This summary document

## Compatibility Notes

### Works With:
- ✅ Current schema from `scripts/04-create-estimates-invoices-payments.sql`
- ✅ Marketing workflow (estimate creation, approval)
- ✅ Accounts workflow (receiving estimates with JCR)
- ✅ Regional vs Head Office routing

### May Need Schema Update For:
- ⚠️ `chemicals_used` column (run FIX_ESTIMATE_SCHEMA_ERRORS.sql)
- ⚠️ `ready_for_accounts` column (optional enhancement)
- ⚠️ Enhanced approval tracking columns (optional)

## Testing Checklist

- [ ] Run CHECK_ESTIMATES_SCHEMA_COMPLETE.sql diagnostic
- [ ] Verify all columns exist in database
- [ ] If missing, run FIX_ESTIMATE_SCHEMA_ERRORS.sql
- [ ] Reload schema cache with NOTIFY pgrst
- [ ] Test creating estimate (no discount/commission)
- [ ] Test creating estimate requiring approval
- [ ] Test JCR validation logic
- [ ] Verify no console errors
- [ ] Check estimate appears in accounts module

---

**Status**: ✅ Code Fixed - Schema Verification Needed
**Priority**: HIGH - Test immediately after schema verification
**Impact**: Fixes estimate creation failures
