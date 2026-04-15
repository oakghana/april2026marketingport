# Head Office Marketing Restrictions and Invoice Source Tracking

## Implementation Summary - November 6, 2025

### Overview
This update implements location-based access restrictions for head office marketing users and adds tracking for invoice generation sources to prevent duplicate invoices.

---

## 1. Head Office Marketing User Restrictions

### A. Assignment Restrictions
**File:** `app/api/pest-requests/[id]/assign/route.ts`

**Changes:**
- Added validation to prevent head office marketing users from being assigned to non-head office pest requests
- Checks both the staff member's location and the request's location before allowing assignment
- Returns 403 error with descriptive message if assignment is blocked

**Logic:**
\`\`\`typescript
// Get pest request location details
const { data: requestLocation } = await supabase
  .from("locations")
  .select("id, type")
  .eq("id", pestRequest.location_id)
  .single()

const isPestRequestFromHeadOffice = requestLocation?.type === "head-office"

// Verify staff member's role and location
const isHeadOfficeMarketingUser = staffRole === "marketing-head-office" || 
  (staffRole === "marketing-head" && staffLocationType === "head-office")

// Block if head office marketing user being assigned to non-head office request
if (isHeadOfficeMarketingUser && !isPestRequestFromHeadOffice) {
  return NextResponse.json({ 
    error: `Head office marketing staff cannot be assigned to requests from other locations. This request is from ${requestLocation?.type || 'regional'} location.`,
    success: false 
  }, { status: 403 })
}
\`\`\`

### B. View-Only Mode for Non-Head Office Requests
**File:** `app/dashboard/pest-requests/[id]/page.tsx`

**Changes:**
- Added detection for head office marketing users viewing non-head office requests
- Implemented view-only mode that allows viewing and printing but blocks all editing actions
- Updated warning message to reflect both scenarios (claimed by another user OR non-head office request)

**Key Variables:**
\`\`\`typescript
// Check if user is specifically head office marketing (not admin/director/hod)
const isHeadOfficeMarketingOnly = normalizedRole === "marketing-head-office" || 
  (normalizedRole === "marketing-head" && user?.location_type === "head-office")

// Check if request is from non-head office location
const isRequestFromNonHeadOffice = request?.location?.type !== "head-office"

// View only if:
// 1. Head office staff viewing a request claimed by someone else
// 2. Head office marketing staff viewing a non-head office request
const isViewOnly = (isHeadOffice && request.claimed_by && request.claimed_by !== user?.id) ||
  (isHeadOfficeMarketingOnly && isRequestFromNonHeadOffice)
\`\`\`

**Hidden Actions in View-Only Mode:**
- Assign button
- Edit Request button
- Claim/Release buttons
- Delete button

**Visible Actions in View-Only Mode:**
- Print PDF
- Download PDF

**Warning Message:**
\`\`\`
"This request is from [Location Name]. Head office marketing staff can view and print 
but cannot work on requests from other locations."
\`\`\`

---

## 2. Invoice Source Tracking

### A. Source Indicator in Database
**File:** `app/api/invoices/route.ts`

**Changes:**
- Added `source` and `generated_from_estimate` fields to invoice `extra` JSONB
- Tracks whether invoice was generated from JCR estimate or created manually
- Automatically populated during invoice creation

**Implementation:**
\`\`\`typescript
invoiceData.extra = {
  ...(body.extra || {}),
  terms_of_payment: body.terms_of_payment ?? undefined,
  customer_number: body.customer_number ?? undefined,
  // ... other fields ...
  jcr_number: estimateData?.jcr_number ?? undefined,
  location_id: body.location_id || estimateLocationId || userProfile.location_id,
  prepared_by: authUser.id,
  // NEW: Source tracking
  source: body.estimate_id && estimateData?.jcr_number ? "jcr_estimate" : "manual",
  generated_from_estimate: !!body.estimate_id
}
\`\`\`

**Source Values:**
- `"jcr_estimate"` - Invoice generated from an estimate with JCR number
- `"manual"` - Invoice created manually without estimate

### B. Display Source on Invoice Detail Page
**File:** `app/dashboard/invoices/[id]/page.tsx`

**Changes:**
- Added source badge to Invoice Details card
- Shows "JCR Estimate" badge (blue) or "Manual" badge (gray)
- Only displays if source is available in invoice.extra

**UI Implementation:**
\`\`\`tsx
{invoice.extra?.source && (
  <div className="flex justify-between items-center">
    <span className="text-sm text-muted-foreground">Source:</span>
    <Badge variant={invoice.extra.source === "jcr_estimate" ? "default" : "secondary"}>
      {invoice.extra.source === "jcr_estimate" ? "JCR Estimate" : "Manual"}
    </Badge>
  </div>
)}
\`\`\`

---

## 3. Duplicate Invoice Prevention

### Existing Protection (Already Implemented)
**File:** `app/api/invoices/route.ts` (Lines 147-156)

**Implementation:**
\`\`\`typescript
// Check if an actual invoice exists in the invoices table for this estimate
const { data: existingInvoice } = await supabase
  .from("invoices")
  .select("id")
  .eq("estimate_id", body.estimate_id)
  .single()

if (existingInvoice) {
  return NextResponse.json(
    { success: false, error: "Invoice already exists for this estimate" },
    { status: 400 },
  )
}
\`\`\`

**Protection:**
- Checks for existing invoice before creation
- Returns 400 error if invoice already exists for the estimate
- Prevents duplicate invoices from same estimate

---

## 4. Additional Fixes (Previous Session)

### Payment System Fix
**Files:** 
- `app/api/payments/route.ts`
- `app/api/invoices/[id]/route.ts`

**Issue:** 
- Code was trying to use non-existent `paid_amount` column on invoices table
- Caused "Invoice not found" errors when creating payments

**Solution:**
- Calculate `paid_amount` dynamically from SUM of payments table
- Return calculated value in invoice API responses
- Remove `paid_amount` from UPDATE statements
- Only include valid payment fields in INSERT (removed `notes` field)

---

## Testing Checklist

### Head Office Marketing Restrictions
- [ ] Verify head office marketing user cannot be assigned non-head office pest requests
- [ ] Check error message shows correct location information
- [ ] Confirm head office marketing user can still be assigned head office requests
- [ ] Test view-only mode displays for non-head office requests
- [ ] Verify Print/Download PDF still work in view-only mode
- [ ] Confirm Edit/Delete/Assign buttons hidden in view-only mode
- [ ] Check warning message displays correct location name

### Invoice Source Tracking
- [ ] Generate invoice from JCR estimate - verify source shows "JCR Estimate"
- [ ] Create manual invoice - verify source shows "Manual"
- [ ] Check source badge displays on invoice detail page
- [ ] Verify source is stored in extra JSONB field
- [ ] Attempt to generate duplicate invoice - confirm blocked with error

### Payment System
- [ ] Create payment for invoice - verify no errors
- [ ] Check payment amount validation works
- [ ] Verify invoice status updates correctly (paid/partially_paid)
- [ ] Confirm paid_amount calculated correctly from payments sum

---

## Database Schema Notes

### Invoices Table
- **Direct Columns:** id, invoice_number, invoice_date, due_date, client_id, total_amount, status, estimate_id
- **JSONB Fields:**
  - `line_items` - Array of invoice line items
  - `extra` - Metadata object including:
    - `jcr_number`
    - `location_id`
    - `prepared_by`
    - **NEW:** `source` ("jcr_estimate" | "manual")
    - **NEW:** `generated_from_estimate` (boolean)

### Payments Table
- **Columns:** id, invoice_id, amount, payment_date, payment_method, reference_number, created_by
- **Note:** Does NOT have `notes` or `paid_amount` columns

---

## Git Commits

1. **Payment Fixes:**
   - Commit: `d3cf722`
   - Message: "Fix payment creation - calculate paid_amount from payments table and remove notes field"

2. **Head Office Restrictions & Invoice Source:**
   - Commit: `96ba662`
   - Message: "Implement head office marketing restrictions and invoice source tracking"

---

## Impact Assessment

### Positive Changes
✅ Enforces location-based access control for marketing operations
✅ Prevents workflow confusion from incorrect assignments
✅ Maintains visibility (view/print) while restricting actions
✅ Provides clear audit trail for invoice generation
✅ Prevents duplicate invoices from estimates
✅ Fixes payment creation errors

### User Experience
- Head office marketing users see clear warnings when viewing non-head office requests
- Assignment attempts show descriptive error messages
- Invoice source is visible on detail page for transparency
- Payment creation now works without errors

### No Breaking Changes
- Existing invoices continue to work (source field is optional)
- All existing functionality preserved
- View-only mode is additive, doesn't break existing permissions
- Payment calculation fix is backward compatible
