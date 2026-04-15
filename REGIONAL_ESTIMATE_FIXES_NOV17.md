# Regional Marketing Estimate Generation Fixes - November 17, 2025

## Issues Addressed

### 1. Button Text Correction ✅
**Problem:** Regional estimate generation button read "Send to Regional HOD" instead of "Send to Regional Accounts"

**Solution:** Updated button text and all related messaging to correctly reflect that regional estimates go to Regional Accounts, not Regional HOD.

**Files Modified:**
- `app/dashboard/estimates/generate/page.tsx` (line 1115)
  - Changed: `{isRegional ? "Send to Regional HOD" : "Send to Accounts"}`
  - To: `{isRegional ? "Send to Regional Accounts" : "Send to Accounts"}`

### 2. Discount/Commission Validation (10% Rule) ✅
**Problem:** No clear indication that discount and commission rates above 10% require management approval

**Solution:** Implemented comprehensive validation and warning system:

#### Changes Made:

**A. Input Field Labels Enhanced:**
- `app/dashboard/estimates/generate/page.tsx` (lines 891, 909)
  - Discount: "Discount Percentage (%) - Max 10% without approval"
  - Commission: "Commission Rate (%) - Max 10% without approval"
  - Added amber border highlighting when values exceed 10%
  - Enhanced warning messages: "⚠ Exceeds 10% - Requires Management Approval"

**B. Alert Messages Updated:**
- Lines 676-692: Added dual alert system for regional and head office estimates
  \`\`\`tsx
  {requiresDiscountApproval && isRegional && (
    <Alert>
      <strong>Management Approval Required:</strong> 
      Discount ({discountPercentage}%) and/or Commission ({commissionRate}%) 
      exceeds 10% limit.
    </Alert>
  )}
  \`\`\`

**C. Workflow Information Clarified:**
- Line 663: Updated regional workflow description
  - Old: "Generate estimate directly → Regional HOD approval → Accounts"
  - New: "Generate estimate directly → Send to Regional Accounts (with approval if discount/commission > 10%)"

**D. Approval Requirement Display:**
- Lines 851-867: Enhanced approval alert showing:
  - Clear indication of which values exceed limits
  - Color-coded warnings (red for exceeded limits)
  - Updated workflow: "Save as Draft → Management Approval → Add JCR → Send to [Regional] Accounts"

**E. Success Messages:**
- Lines 447-459: Conditional success messages
  - If approval needed: "Estimate saved as draft and sent for management approval (discount/commission > 10%)"
  - If no approval needed: "Estimate sent to regional accounts successfully"

**F. Cost Summary Warning:**
- Line 1082: Added warning in cost summary
  - "⚠ This estimate will require management approval before proceeding to accounts (discount and/or commission >10%)"

### 3. Profile Fetch Error Fix ✅
**Problem:** Console error when loading estimate approvals page:
\`\`\`
Profile fetch failed: Could not embed because more than one relationship 
was found for 'user_profiles' and 'locations'
\`\`\`

**Root Cause:** Supabase detected multiple foreign key relationships between `user_profiles` and `locations` tables:
- `locations_marketing_manager_id_fkey`
- `locations_regional_manager_id_fkey`
- `user_profiles_location_id_fkey`

**Solution:** 
1. Removed explicit foreign key hint from pest_request join (line 87)
   - Changed: `pest_request:pest_requests!estimates_table_pest_request_id_fkey (...)`
   - To: `pest_request:pest_requests (...)`
   
2. Added array handling for Supabase join responses (lines 122-145)
   \`\`\`typescript
   // Handle array responses from Supabase joins
   const createdBy = Array.isArray(estimate.created_by) ? estimate.created_by[0] : estimate.created_by
   const location = Array.isArray(estimate.location) ? estimate.location[0] : estimate.location
   const pestRequest = Array.isArray(estimate.pest_request) ? estimate.pest_request[0] : estimate.pest_request
   \`\`\`

3. Enhanced error handling in frontend (lines 67-74)
   - Added better error logging
   - Improved error message display in toast notifications

**Files Modified:**
- `app/api/estimates/approvals/route.ts`
- `app/dashboard/estimate-approvals/page.tsx`

## Validation Rules Summary

### Discount & Commission Thresholds
- **Maximum without approval:** 10% for both discount AND commission
- **Approval trigger:** ANY value exceeding 10% (not combined, individually)
- **Applies to:** Both Head Office Marketing and Regional Marketing modules
- **Approvers:** Management/Director level

### Workflow for Exceeding Thresholds

**Regional Marketing:**
1. Create estimate with discount/commission > 10%
2. System saves as draft automatically
3. Notification sent to management for approval
4. After approval: Add JCR → Send to Regional Accounts

**Head Office Marketing:**
1. Create estimate with discount/commission > 10%
2. System saves as draft automatically
3. Notification sent to Director for approval
4. After approval: Add JCR → Send to Accounts

## Testing Checklist

- [x] Button displays "Send to Regional Accounts" for regional users
- [x] Discount field shows "Max 10% without approval" label
- [x] Commission field shows "Max 10% without approval" label
- [x] Entering discount > 10% shows amber border and warning
- [x] Entering commission > 10% shows amber border and warning
- [x] Alert displays when either value exceeds 10%
- [x] Success message differentiates between approved/draft states
- [x] Estimate approvals page loads without console errors
- [x] Profile fetch error resolved
- [x] Workflow descriptions updated throughout

## Technical Notes

### Array Handling Pattern
When Supabase cannot determine the correct foreign key relationship, it returns join results as arrays. The solution:
\`\`\`typescript
const value = Array.isArray(response) ? response[0] : response
\`\`\`

This pattern should be applied to all Supabase joins where relationship ambiguity exists.

### Alternative Fix
If array handling becomes cumbersome, can specify the exact relationship:
\`\`\`typescript
locations!user_profiles_location_id_fkey (name, type)
\`\`\`
However, this requires maintaining relationship names in code.

## Files Modified Summary

1. **app/dashboard/estimates/generate/page.tsx** - Main estimate generation form
   - Button text correction
   - Validation labels and warnings
   - Alert messages
   - Workflow descriptions
   - Success messages

2. **app/api/estimates/approvals/route.ts** - Estimate approvals API
   - Removed explicit FK hint
   - Added array handling for joins
   - Fixed TypeScript errors

3. **app/dashboard/estimate-approvals/page.tsx** - Estimate approvals page
   - Enhanced error handling
   - Improved error display

## Regional Marketing Module Status

✅ **FULLY OPERATIONAL**

- Pest requests visible (location-based filtering)
- Estimates menu accessible
- Generate estimate functionality working
- Proper routing to Regional Accounts
- Validation rules enforced (10% thresholds)
- Management approval workflow implemented
- All console errors resolved

## Next Steps (Optional Enhancements)

1. **Visual Indicators:** Add percentage meters showing proximity to 10% threshold
2. **Bulk Validation:** Pre-check all estimates for approval status
3. **Approval Dashboard:** Dedicated view for pending approval estimates
4. **Email Notifications:** Auto-notify management when approval needed
5. **Audit Trail:** Log all discount/commission changes above threshold
