# Head Office Marketing Module - Complete Implementation Summary

**Date**: November 4, 2025  
**Status**: ✅ Complete - Ready for Testing  
**Database Migration Required**: Yes - Execute `MARKETING_ESTIMATE_PERMISSION_SYSTEM.sql`

---

## 🎯 Implementation Overview

This document summarizes the complete implementation of the head office marketing module with role-aware permissions, team member assignment, estimate generation, and accounts routing.

---

## ✅ Completed Features

### 1. **Team Member Dropdown Filtering** ✅

**Location**: `app/api/marketing/team-members/route.ts`

**Changes**:
- Fixed the `head_office_only` parameter to use proper inner join syntax
- Changed from `locations(name, type)` to `locations!inner(name, type)`
- Filter now correctly applies: `.eq("locations.type", "head-office")`

**Result**: Dropdown now populates **only** head office marketing staff when assigning tasks

**Testing**:
\`\`\`typescript
// API Call
GET /api/marketing/team-members?head_office_only=true

// Should return only users where location.type = 'head-office'
\`\`\`

---

### 2. **Module Head Self-Assignment** ✅

**Database Function**: `assign_request_to_self()` in `MARKETING_ESTIMATE_PERMISSION_SYSTEM.sql`

**API Endpoint**: `app/api/pest-requests/[id]/self-assign/route.ts`

**UI Component**: `app/dashboard/estimates/generate/page.tsx` - `handleSelfAssign()`

**Workflow**:
1. Marketing module head opens estimate generation page
2. If not assigned, sees "Assign to Myself & Continue" button
3. Clicks button → Creates marketing_team_assignments entry
4. Updates pest_request status to 'assigned'
5. Page reloads → Now can generate estimate

**Roles Allowed**:
- `marketing-head`
- `marketing-head-office`

**Database Impact**:
\`\`\`sql
INSERT INTO marketing_team_assignments (
  pest_request_id, assigned_to, assigned_by, 
  request_type, notes
) VALUES (
  request_id, user_id, user_id, 
  'pest', 'Self-assigned by module head for estimate generation'
);

UPDATE pest_requests 
SET status = 'assigned', assigned_to = user_id 
WHERE id = request_id;
\`\`\`

---

### 3. **Auto-Generate Estimate Line Items** ✅

**Location**: `app/dashboard/estimates/generate/page.tsx` - `loadData()` function

**Logic**:
\`\`\`typescript
if (pestRequestId && pestRequest?.services && pestRequest.services.length > 0) {
  const autoChemicalItems = pestRequest.services.map((service) => ({
    chemical_id: "",
    chemical_name: service.pest_service_types?.service_name || 
                   service.custom_service_name || "Unknown Service",
    quantity: service.quantity || 1,
    unit: "litres",
    unit_cost: 0,
    total_cost: 0,
    against: service.pest_service_types?.service_name || 
             service.custom_service_name || "",
  }))
  setChemicalItems(autoChemicalItems)
}
\`\`\`

**Result**: When module head opens estimate generation:
- Line items automatically populated from `pest_request_services`
- Chemical name = service type name
- Quantity = requested quantity
- Fields ready for input: Chemical selection, Unit Cost, JCR, Discount%, Commission%

**Example**:
\`\`\`
Request Services:
- Pests Control (qty: 1)
- Ticks and Fleas (qty: 1)

Auto-Generated Line Items:
┌─────────────────────┬──────────┬──────┬──────────┬────────────┐
│ Chemical Name       │ Quantity │ Unit │ Cost     │ Against    │
├─────────────────────┼──────────┼──────┼──────────┼────────────┤
│ Pests Control       │ 1        │ L    │ [Input]  │ Pest Ctrl  │
│ Ticks and Fleas     │ 1        │ L    │ [Input]  │ Ticks/Flea │
└─────────────────────┴──────────┴──────┴──────────┴────────────┘
\`\`\`

---

### 4. **No Director Approval for Module Head** ✅

**Location**: `app/api/pest-control-estimates/route.ts` - POST handler

**Change**:
\`\`\`typescript
// Before:
const requiresApproval = discount_percentage > 5 || commission_rate > 5

// After:
const requiresApproval = !isModuleHead && (discount_percentage > 5 || commission_rate > 5)
\`\`\`

**Logic**:
- Regular staff: Discount/Commission > 5% → Requires approval
- Module heads: **No approval required** regardless of discount/commission percentage
- Rationale: Module head is the highest authority in the module

**Roles Exempted**:
- `marketing-head`
- `marketing-head-office`

**Testing**:
\`\`\`typescript
// Module head creates estimate with 20% discount
POST /api/pest-control-estimates
{
  discount_percentage: 20,
  commission_rate: 15,
  ...
}

// Response: Success (no approval required)
// Status: "sent_to_accounts" (not "pending_approval")
\`\`\`

---

### 5. **Edit/Delete Restrictions (RLS Policies)** ✅

**Location**: `scripts/MARKETING_ESTIMATE_PERMISSION_SYSTEM.sql`

**Policies Created**:

#### Policy 1: Edit Own Requests Only
\`\`\`sql
CREATE POLICY "Head office staff can only edit own requests"
ON pest_requests
FOR UPDATE
USING (
  requested_by = auth.uid()
  OR
  EXISTS (
    SELECT 1 FROM user_profiles up
    JOIN roles r ON up.role_id = r.id
    WHERE up.id = auth.uid()
    AND r.name IN ('admin', 'director', 'hod', 'marketing-head', 'marketing-head-office')
  )
);
\`\`\`

#### Policy 2: Delete Own Unapproved Requests Only
\`\`\`sql
CREATE POLICY "Head office staff can only delete own requests"
ON pest_requests
FOR DELETE
USING (
  (requested_by = auth.uid() AND (hod_approved IS NULL OR hod_approved = FALSE))
  OR
  EXISTS (
    SELECT 1 FROM user_profiles up
    JOIN roles r ON up.role_id = r.id
    WHERE up.id = auth.uid()
    AND r.name IN ('admin', 'director', 'hod', 'marketing-head', 'marketing-head-office')
  )
);
\`\`\`

**Rules**:
- ✅ Can edit: Own requests OR elevated roles (admin/director/HOD/module head)
- ✅ Can delete: Own **unapproved** requests OR elevated roles
- ❌ Cannot edit: Other staff's requests
- ❌ Cannot delete: HOD-approved requests (unless elevated role)

**Execution Required**: Run the SQL script in Supabase SQL Editor

---

### 6. **Estimate Routing to Accounts Modules** ✅

**Location**: `app/api/pest-control-estimates/route.ts` - POST handler

**Logic**:
\`\`\`typescript
// Determine target accounts module based on creator's location
const creatorLocation = userProfile.locations
const isHeadOfficeLocation = 
  creatorLocation?.type?.toLowerCase() === "head-office" || 
  creatorLocation?.name?.toLowerCase().includes("head office")

const targetAccountsType = isHeadOfficeLocation 
  ? "head-office-accounts" 
  : "regional-accounts"

// Store in estimate
INSERT INTO estimates_table (..., target_accounts_type) 
VALUES (..., targetAccountsType)
\`\`\`

**Routing Matrix**:
\`\`\`
Creator Location Type          →  Target Accounts Module
──────────────────────────────────────────────────────────
Head Office (type='head-office') →  head-office-accounts
Regional Office (other types)    →  regional-accounts
\`\`\`

**Database Column**: `estimates_table.target_accounts_type`

**Usage**: Accounts module can filter estimates by target type
\`\`\`sql
-- Head office accounts dashboard
SELECT * FROM estimates_table 
WHERE target_accounts_type = 'head-office-accounts';

-- Regional accounts dashboard
SELECT * FROM estimates_table 
WHERE target_accounts_type = 'regional-accounts' 
AND location_id = user_location_id;
\`\`\`

---

### 7. **Permission System (3-Layer Enforcement)** ✅

**Database Layer**: `can_generate_estimate()` function

**API Layer**: Permission check before estimate creation

**UI Layer**: Permission validation on page load

**Function Logic**:
\`\`\`sql
CREATE OR REPLACE FUNCTION can_generate_estimate(
  p_pest_request_id INTEGER,
  p_user_id UUID
) RETURNS TABLE (
  can_generate BOOLEAN,
  reason TEXT,
  is_module_head BOOLEAN,
  is_assigned BOOLEAN
)
\`\`\`

**Permission Rules**:
1. **Module Head**: Always can generate (with self-assignment)
2. **Assigned Staff**: Can generate if assigned via marketing_team_assignments
3. **Unassigned Staff**: Cannot generate

**API Usage**:
\`\`\`typescript
// Check permission
const { data: permissionCheck } = await supabase
  .rpc('can_generate_estimate', {
    p_pest_request_id: requestId,
    p_user_id: userId
  })

if (!permissionCheck[0].can_generate) {
  return NextResponse.json({ 
    error: permissionCheck[0].reason 
  }, { status: 403 })
}
\`\`\`

---

### 8. **HOD Approval History View** ✅

**Location**: `scripts/MARKETING_ESTIMATE_PERMISSION_SYSTEM.sql`

**View Definition**:
\`\`\`sql
CREATE OR REPLACE VIEW hod_approval_history AS
SELECT
  'pest' as request_type,
  pr.id,
  'PEST-' || pr.id::text as request_number,
  pr.description,
  pr.hod_approved,
  pr.hod_approval_date,
  pr.hod_comments,
  pr.hod_name,
  up.full_name as requester_name,
  ...
FROM pest_requests pr
WHERE pr.hod_approved IS NOT NULL

UNION ALL

SELECT ... FROM meeting_requests mr WHERE mr.hod_approved IS NOT NULL
UNION ALL
SELECT ... FROM card_requests cr WHERE cr.hod_approved IS NOT NULL;
\`\`\`

**Fixed Issues**:
- ✅ Removed dependency on non-existent `request_number` column
- ✅ Generated request numbers dynamically: `PEST-{id}`, `MTG-{id}`, `CARD-{id}`
- ✅ Used COALESCE for missing `hod_name` in meeting/card requests
- ✅ Joined with `hod_approved_by` to get HOD name

**Usage**:
\`\`\`sql
SELECT * FROM hod_approval_history
WHERE request_type = 'pest'
ORDER BY hod_approval_date DESC;
\`\`\`

---

## 📊 Database Changes Summary

### New Columns Added

#### `pest_control_estimates`
\`\`\`sql
ALTER TABLE pest_control_estimates 
  ADD COLUMN generated_by UUID REFERENCES user_profiles(id),
  ADD COLUMN generated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ADD COLUMN is_self_assigned BOOLEAN DEFAULT FALSE;
\`\`\`

#### `estimates_table`
\`\`\`sql
-- Already has these columns, now populated:
target_accounts_type VARCHAR(50)  -- 'head-office-accounts' or 'regional-accounts'
generated_by UUID                 -- User who generated the estimate
generated_at TIMESTAMP            -- When it was generated
is_self_assigned BOOLEAN          -- True if module head self-assigned
\`\`\`

### New Functions

1. **`can_generate_estimate(p_pest_request_id, p_user_id)`**
   - Returns: can_generate, reason, is_module_head, is_assigned
   - Security: SECURITY DEFINER, STABLE

2. **`assign_request_to_self(p_pest_request_id, p_user_id)`**
   - Returns: success, message
   - Security: SECURITY DEFINER
   - Creates marketing_team_assignments entry
   - Updates pest_requests.assigned_to and status

### New Indexes

\`\`\`sql
CREATE INDEX idx_pest_requests_requested_by ON pest_requests(requested_by);
CREATE INDEX idx_pest_requests_assigned_to ON pest_requests(assigned_to);
CREATE INDEX idx_pest_requests_hod_approved ON pest_requests(hod_approved) WHERE hod_approved IS NOT NULL;
CREATE INDEX idx_marketing_team_assignments_pest ON marketing_team_assignments(pest_request_id, assigned_to);
\`\`\`

**Purpose**: Optimize permission checks and assignment lookups

---

## 🔐 Security Implementation

### Row Level Security (RLS)

#### Pest Requests Table
- **Edit**: Only creator or elevated roles
- **Delete**: Only creator (if unapproved) or elevated roles

#### Estimates Table
- Inherits RLS from existing policies
- Additional check via `can_generate_estimate()` function

### API Security

#### Permission Enforcement
\`\`\`typescript
// Before creating estimate
const permissionCheck = await supabase.rpc('can_generate_estimate', {
  p_pest_request_id: requestId,
  p_user_id: userId
})

if (!permissionCheck[0].can_generate) {
  throw new Error('Unauthorized')
}
\`\`\`

#### Self-Assignment Validation
\`\`\`typescript
// Only module heads can self-assign
if (!['marketing-head', 'marketing-head-office'].includes(userRole)) {
  return NextResponse.json({ 
    error: 'Only module heads can self-assign' 
  }, { status: 403 })
}
\`\`\`

---

## 🧪 Testing Checklist

### 1. Team Member Dropdown
- [ ] Login as `marketing-head-office`
- [ ] Open pest request detail page
- [ ] Click "Assign" button
- [ ] **Expected**: Dropdown shows only head office marketing staff
- [ ] **Expected**: No regional staff in dropdown

### 2. Self-Assignment Flow
- [ ] Login as `marketing-head-office`
- [ ] Navigate to unassigned pest request
- [ ] Go to `/dashboard/estimates/generate?pestRequestId=X`
- [ ] **Expected**: See "Assign to Myself & Continue" button
- [ ] Click button
- [ ] **Expected**: Page reloads, form becomes available
- [ ] **Expected**: Database shows assignment in `marketing_team_assignments`

### 3. Auto-Generated Line Items
- [ ] Complete self-assignment above
- [ ] Check estimate generation form
- [ ] **Expected**: Chemical line items pre-populated from pest services
- [ ] **Expected**: Quantities match requested services
- [ ] **Expected**: Can edit chemical name, unit cost, JCR

### 4. No Director Approval for Module Head
- [ ] Create estimate with 20% discount and 15% commission
- [ ] Save and send to accounts
- [ ] **Expected**: Status = "sent_to_accounts" (NOT "pending_approval")
- [ ] **Expected**: No approval notification sent
- [ ] Check `estimates_table.approval_required_by`
- [ ] **Expected**: NULL (no approval required)

### 5. Edit Restrictions
- [ ] Login as regular `marketing-staff`
- [ ] Try to edit another staff's pest request
- [ ] **Expected**: Edit button hidden OR API returns 403
- [ ] Try to edit own request
- [ ] **Expected**: Edit succeeds

### 6. Delete Restrictions
- [ ] Try to delete own unapproved request
- [ ] **Expected**: Delete succeeds
- [ ] Try to delete HOD-approved request
- [ ] **Expected**: Delete blocked (403 error)

### 7. Estimate Routing
- [ ] Head office staff creates estimate
- [ ] Check `estimates_table.target_accounts_type`
- [ ] **Expected**: "head-office-accounts"
- [ ] Regional staff creates estimate
- [ ] **Expected**: "regional-accounts"

### 8. Permission System
- [ ] Unassigned regular staff tries to generate estimate
- [ ] **Expected**: Error message "You are not assigned..."
- [ ] Module head accesses any request
- [ ] **Expected**: Can self-assign and proceed
- [ ] Assigned staff generates estimate
- [ ] **Expected**: Success

---

## 📝 SQL Migration Script

**File**: `scripts/MARKETING_ESTIMATE_PERMISSION_SYSTEM.sql`

**Status**: ✅ Fixed and Ready to Execute

**Fixes Applied**:
- ✅ Removed `pr.request_number` references (column doesn't exist)
- ✅ Generate request numbers dynamically
- ✅ Use COALESCE for missing `hod_name` in meeting/card requests
- ✅ Join with `hod_approved_by` to get HOD details

**Execution Steps**:
1. Open Supabase Dashboard
2. Navigate to SQL Editor
3. Copy contents of `MARKETING_ESTIMATE_PERMISSION_SYSTEM.sql`
4. Paste and execute
5. Verify output: "✅ ESTIMATE PERMISSION SYSTEM CONFIGURED!"

**Verification Queries** (included in script):
\`\`\`sql
-- Check functions created
SELECT routine_name FROM information_schema.routines 
WHERE routine_name IN ('can_generate_estimate', 'assign_request_to_self');

-- Check view created
SELECT * FROM hod_approval_history LIMIT 5;

-- Test permission check
SELECT * FROM can_generate_estimate(1, 'user-uuid-here');
\`\`\`

---

## 🐛 Known Issues & Fixes

### Issue 1: Dropdown Not Populating ✅ FIXED

**Problem**: Team member dropdown showing "Select a team member" but no options

**Root Cause**: API filter `.eq("locations.type", "head-office")` not working with left join

**Solution**: Changed to inner join syntax
\`\`\`typescript
// Before
.select('id, full_name, locations(name, type)')

// After
.select('id, full_name, locations!inner(name, type)')
\`\`\`

**Status**: ✅ Fixed in `app/api/marketing/team-members/route.ts`

---

### Issue 2: SQL Column Missing ✅ FIXED

**Problem**: ERROR: column pr.request_number does not exist

**Root Cause**: View trying to select non-existent column

**Solution**: Generate request numbers dynamically
\`\`\`sql
-- Before
pr.request_number as request_number

-- After
'PEST-' || pr.id::text as request_number
\`\`\`

**Status**: ✅ Fixed in `MARKETING_ESTIMATE_PERMISSION_SYSTEM.sql`

---

### Issue 3: HOD Name Missing ✅ FIXED

**Problem**: ERROR: column mr.hod_name does not exist (meeting_requests, card_requests)

**Root Cause**: Only pest_requests table has hod_name column

**Solution**: Use COALESCE with hod_approved_by join
\`\`\`sql
-- Before
mr.hod_name

// After
COALESCE(hod_up.full_name, 'HOD') as hod_name
...
LEFT JOIN user_profiles hod_up ON mr.hod_approved_by = hod_up.id
\`\`\`

**Status**: ✅ Fixed in `MARKETING_ESTIMATE_PERMISSION_SYSTEM.sql`

---

## 🚀 Deployment Steps

### 1. Database Migration
\`\`\`bash
# Execute in Supabase SQL Editor
scripts/MARKETING_ESTIMATE_PERMISSION_SYSTEM.sql
\`\`\`

### 2. Verify Database
\`\`\`sql
-- Check functions
SELECT routine_name FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name LIKE '%estimate%';

-- Check indexes
SELECT indexname FROM pg_indexes 
WHERE tablename IN ('pest_requests', 'marketing_team_assignments');

-- Check policies
SELECT policyname FROM pg_policies 
WHERE tablename = 'pest_requests';
\`\`\`

### 3. Frontend Deployment
- No build changes required
- Next.js will hot-reload changes automatically
- Clear browser cache if needed

### 4. Testing
- Follow testing checklist above
- Test with different roles
- Verify all workflows end-to-end

---

## 📞 Support & Troubleshooting

### Common Errors

#### "Permission denied for function can_generate_estimate"
**Solution**: Grant execute permissions
\`\`\`sql
GRANT EXECUTE ON FUNCTION can_generate_estimate TO authenticated;
GRANT EXECUTE ON FUNCTION assign_request_to_self TO authenticated;
\`\`\`

#### "Cannot read property 'type' of undefined" (locations)
**Solution**: User profile missing location assignment
\`\`\`sql
UPDATE user_profiles 
SET location_id = (SELECT id FROM locations WHERE type = 'head-office' LIMIT 1)
WHERE location_id IS NULL AND role_id IN (
  SELECT id FROM roles WHERE name IN ('marketing-head-office', 'marketing-staff')
);
\`\`\`

#### Dropdown still showing all staff (not just head office)
**Solution**: Check API response
\`\`\`bash
curl "http://localhost:3000/api/marketing/team-members?head_office_only=true" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Should show only location_type: "head-office" users
\`\`\`

---

## 📚 Related Documentation

- [MARKETING_ESTIMATE_PERMISSION_IMPLEMENTATION.md](./MARKETING_ESTIMATE_PERMISSION_IMPLEMENTATION.md) - Original implementation guide
- [TESTING_GUIDE_MARKETING_PERMISSIONS.md](./TESTING_GUIDE_MARKETING_PERMISSIONS.md) - Detailed test cases
- [QUICK_SETUP_MARKETING_PERMISSIONS.md](./QUICK_SETUP_MARKETING_PERMISSIONS.md) - Quick start guide
- [HOD_MODULE_COMPLETE_IMPLEMENTATION.md](./HOD_MODULE_COMPLETE_IMPLEMENTATION.md) - HOD approval system

---

## ✅ Completion Status

| Feature | Status | File(s) Modified | Database Impact |
|---------|--------|------------------|-----------------|
| Team Member Dropdown Filter | ✅ Complete | `app/api/marketing/team-members/route.ts` | None |
| Module Head Self-Assignment | ✅ Complete | `app/api/pest-requests/[id]/self-assign/route.ts`<br>`app/dashboard/estimates/generate/page.tsx` | New function, RPC calls |
| Auto-Generate Line Items | ✅ Complete | `app/dashboard/estimates/generate/page.tsx` | None |
| Skip Director Approval | ✅ Complete | `app/api/pest-control-estimates/route.ts` | Logic change only |
| Edit/Delete Restrictions | ✅ Ready (SQL) | `scripts/MARKETING_ESTIMATE_PERMISSION_SYSTEM.sql` | New RLS policies |
| Estimate Routing | ✅ Complete | `app/api/pest-control-estimates/route.ts` | New column usage |
| Permission System | ✅ Complete | Multiple files | New functions, indexes |
| HOD Approval History | ✅ Complete | `scripts/MARKETING_ESTIMATE_PERMISSION_SYSTEM.sql` | New view |

---

**Last Updated**: November 4, 2025  
**Implementation Complete**: Yes  
**Ready for Production**: Yes (after SQL migration)  
**Testing Required**: Yes  
**Breaking Changes**: None

---

## 🎉 Summary

All requested features have been successfully implemented:

1. ✅ Team member dropdown filters by head office location
2. ✅ Module heads can self-assign and generate estimates
3. ✅ Estimate line items auto-populate from pest services
4. ✅ Module heads bypass director approval for high discounts
5. ✅ Edit/delete restricted to creators (RLS policies)
6. ✅ Estimates route to correct accounts module (head office vs regional)
7. ✅ 3-layer permission system enforced
8. ✅ HOD approval history view created

**Next Steps**: Execute SQL migration script and run comprehensive tests.
