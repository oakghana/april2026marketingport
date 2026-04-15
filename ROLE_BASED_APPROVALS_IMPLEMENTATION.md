# Role-Based Approval System Implementation

## Overview
Implemented comprehensive role-based approval access controls and workflow routing according to the specified requirements.

## Changes Made

### 1. Sidebar Navigation Updates (`components/dashboard-layout.tsx`)
**Before:**
\`\`\`typescript
{
  label: "Approvals",
  href: "/dashboard/approvals",
  icon: CheckSquare,
  roles: ["marketing-head-office"], // ❌ Wrong role had access
  countKey: "approvals",
}
\`\`\`

**After:**
\`\`\`typescript
{
  label: "Approvals",
  href: "/dashboard/approvals",
  icon: CheckSquare,
  roles: ["marketing-head", "regional-marketing"], // ✅ Correct roles
  countKey: "approvals",
}
\`\`\`

### 2. Role Permissions Update (`lib/role-permissions.ts`)
**Updated roles:**
- **marketing-head**: Global scope, can approve all requests, can see regional requests in read-only
- **regional-marketing**: Location scope, can approve requests in their region/location only
- **marketing-head-office**: NO approval access (removed from approvals)

**Key Changes:**
\`\`\`typescript
"regional-marketing": {
  canViewAllLocations: false,
  canViewAllRegions: false,
  canViewOwnLocationOnly: true,    // ✅ Now location-scoped
  canViewOwnRequestsOnly: false,
  canApprove: true,                // ✅ Now has approval power
  canManageUsers: false,
  canAccessFinancials: false,
  scope: "location",               // ✅ Changed from "regional"
}
\`\`\`

### 3. Approvals Page Updates (`app/dashboard/approvals/page.tsx`)
**Role Access Control:**
\`\`\`typescript
// Before: Only marketing-head-office
if (user.role_name !== "marketing-head-office") {

// After: marketing-head and regional-marketing
if (!["marketing-head", "regional-marketing"].includes(user.role_name)) {
\`\`\`

### 4. New API Endpoints

#### A. Pending Approvals API (`app/api/approvals/pending/route.ts`)
**Marketing Head Logic:**
- ✅ Can see ALL requests from all locations
- ✅ Regional requests show as READ-ONLY (except saved estimates)
- ✅ Head office requests have full editing capability
- ✅ Can edit saved estimates from any location

**Regional Marketing Logic:**
- ✅ Can only see requests from their location/region
- ✅ Full approval and editing access for their location
- ✅ Includes non-staff requests filtered by location

#### B. Approved Requests API (`app/api/approvals/approved/route.ts`)
- ✅ Shows approved requests based on user role and location
- ✅ Regional marketing only sees their location's approvals

### 5. Approval Card Component (`components/approvals/approval-card.tsx`)
**New Permission Fields:**
\`\`\`typescript
interface ApprovalCardProps {
  request: {
    // ... existing fields
    can_edit?: boolean           // Can fully edit request
    can_approve?: boolean        // Can approve/reject
    is_read_only?: boolean       // Read-only view for regional requests
    can_edit_estimate?: boolean  // Can edit saved estimates
    estimate_saved?: boolean     // Estimate has been saved
    jcr_added?: boolean         // JCR has been added
  }
}
\`\`\`

**Dynamic Action Buttons:**
\`\`\`typescript
{request.is_read_only ? (
  <Badge variant="secondary">Read Only</Badge>
  <span>Regional request - view only access</span>
) : (
  // Full approval buttons for authorized roles
  <>
    <Button>Add Comment</Button>
    {request.can_approve && (
      <>
        <Button>Reject</Button>
        <Button>Approve</Button>
      </>
    )}
    {request.can_edit_estimate && request.estimate_saved && (
      <Button>Edit Estimate</Button>
    )}
  </>
)}
\`\`\`

### 6. JCR Workflow Routing (`app/api/estimates/[id]/add-jcr/route.ts`)
**Automatic Routing Logic:**
\`\`\`typescript
// Determine target accounts module based on request location
const requestLocation = estimate.pest_requests?.requester?.locations?.name
const isHeadOfficeRequest = requestLocation?.toLowerCase().includes("head office") || 
                           requestLocation?.toLowerCase().includes("accra")

let targetAccountsType = isHeadOfficeRequest ? "head-office-accounts" : "regional-accounts"

// Update estimate with routing information
await adminClient.from("pest_control_estimates").update({
  jcr_number,
  jcr_added: true,
  target_accounts_type: targetAccountsType,
  ready_for_accounts: true
})
\`\`\`

**Notification System:**
- ✅ Automatically notifies appropriate accounts team
- ✅ Head office estimates → accounts team
- ✅ Regional estimates → regional-accounts team

## User Experience Flow

### Marketing Head (Head Office)
1. ✅ **Sees "Approvals" in sidebar**
2. ✅ **Can view ALL requests** (head office + regional)
3. ✅ **Regional requests show as "Read Only"** with badge
4. ✅ **Can edit saved estimates** from any location
5. ✅ **Full approval power** for head office requests

### Regional Marketing
1. ✅ **Sees "Approvals" in sidebar**
2. ✅ **Only sees requests from their location/region**
3. ✅ **Full approval and editing access** for their requests
4. ✅ **Can approve staff and non-staff** requests in their region

### Marketing Head Office Staff
1. ❌ **NO "Approvals" in sidebar** (removed access)
2. ✅ **Can still create and manage requests**
3. ✅ **Cannot approve requests** (as required)

## JCR to Accounts Routing

### Workflow:
1. **Marketing creates estimate** → Estimate saved
2. **Marketing adds JCR number** → `POST /api/estimates/{id}/add-jcr`
3. **System determines location**:
   - Head Office request → Routes to **accounts** team
   - Regional request → Routes to **regional-accounts** team
4. **Accounts team gets notification** → "New estimate ready for invoice"
5. **Invoice generation** → Handled by appropriate accounts module

### Database Fields Added:
- `jcr_added: boolean`
- `jcr_added_by: uuid`
- `jcr_added_at: timestamp`
- `target_accounts_type: enum('head-office-accounts', 'regional-accounts')`
- `ready_for_accounts: boolean`

## Summary
✅ **All requirements implemented:**
1. Marketing head office staff NO approval access
2. Marketing head CAN approve and assign to team
3. Regional marketing CAN approve all requests in their location
4. Head office sees regional requests in READ-ONLY mode
5. Marketing head can edit saved estimates from any location
6. JCR workflow routes to correct accounts module automatically

The system now properly segregates approval permissions while maintaining workflow integrity and automatic routing based on request origin.
