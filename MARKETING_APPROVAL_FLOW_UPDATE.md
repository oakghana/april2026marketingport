# Marketing Approval Flow Update

## Overview
Updated the approval workflow to ensure Marketing Head and Regional Marketing Managers see all requests according to their respective scopes, regardless of HOD approval status.

## Changes Made

### 1. **Marketing Head (Head Office) - `/api/approvals/pending/route.ts`**

**Previous Behavior:**
- Only saw requests that were already HOD-approved with `awaiting_marketing_approval` flag set
- Missed requests that were still pending HOD approval

**New Behavior:**
- Sees ALL pending Head Office requests, regardless of HOD approval status
- Requests are categorized:
  - **"Pest Control Request (HOD Approved)"** - Ready for processing and sending to Director
  - **"Pest Control Request (Awaiting HOD Approval)"** - Visible but read-only until HOD approves
- Can only process and approve requests after HOD approval
- Read-only view for requests awaiting HOD approval

**Query Changes:**
\`\`\`typescript
// OLD: Only HOD-approved requests
.eq("hod_approved", true)
.eq("awaiting_marketing_approval", true)

// NEW: All pending Head Office requests
.eq("status", "pending")
.eq("marketing_processed_by_head", false)
// Then filtered client-side to only Head Office locations
\`\`\`

### 2. **Regional Marketing Manager - `/api/approvals/pending/route.ts`**

**Previous Behavior:**
- Required HOD approval before seeing requests (`.eq("hod_approved", true)`)
- Only saw HOD-approved requests from their location

**New Behavior:**
- Sees ALL pending requests from their location/region
- **No HOD approval gate** - can process requests immediately
- Can approve and process requests without waiting for HOD
- Both HOD-approved and pending requests are actionable

**Query Changes:**
\`\`\`typescript
// OLD: Only HOD-approved requests
.eq("hod_approved", true)
.eq("marketing_approved", false)

// NEW: All pending requests from location
.eq("status", "pending")
.eq("marketing_approved", false)
// Filtered to location_id
\`\`\`

### 3. **Marketing Pending Requests API - `/api/marketing/pending-requests/route.ts`**

**Updated Both Roles:**
- **Head Office Marketing Head**: 
  - Fetches ALL pending Head Office requests
  - Filters client-side by location type (head-office, accra)
  - No HOD approval filter
  
- **Regional Marketing Manager**:
  - Fetches ALL pending requests from own location
  - No HOD approval filter
  - Can process immediately

**Query Changes:**
\`\`\`typescript
// Added for all request types (pest, meeting, card):
.eq("status", "pending")
.eq("marketing_approved", false)

// Removed rejection/cancellation filters
// Added location-based filtering after fetch
\`\`\`

## Workflow Flow Summary

### Head Office Flow
\`\`\`
Staff Request → HOD Review → Marketing Head (Visible) → Marketing Head Approval (After HOD) → Director → Completion
                             ↑ Can see but not approve    ↑ Can approve and process
\`\`\`

### Regional Office Flow
\`\`\`
Staff Request → HOD Review (Optional) → Regional Marketing (Can see and approve immediately) → Completion
                                        ↑ No waiting for HOD approval required
\`\`\`

## Key Features

### Marketing Head (Head Office)
✅ Sees all Head Office requests in approval queue  
✅ Visibility into entire pipeline (even pre-HOD approval)  
✅ Can only approve after HOD approval  
✅ Read-only view for awaiting HOD approval  
✅ Maintains proper workflow gates  

### Regional Marketing Manager  
✅ Sees all regional requests immediately  
✅ No HOD approval gate  
✅ Can process and approve independently  
✅ Faster turnaround for regional requests  

## Benefits

1. **Increased Visibility**: Marketing Head can plan ahead by seeing requests before HOD approval
2. **Faster Regional Processing**: Regional offices don't need HOD gate for marketing approval
3. **Better Resource Planning**: Full visibility of pipeline helps with team allocation
4. **Maintains Workflow Integrity**: Head Office still requires HOD approval before marketing can act
5. **Clear Status Indicators**: Requests clearly labeled with HOD approval status

## Files Modified

1. `app/api/approvals/pending/route.ts` - Main approval queue logic
2. `app/api/marketing/pending-requests/route.ts` - Marketing-specific request fetching

## Testing Checklist

- [ ] Login as Marketing Head (Head Office)
- [ ] Navigate to `/dashboard/approvals`
- [ ] Verify all Head Office requests visible (both HOD-approved and pending)
- [ ] Verify requests awaiting HOD are read-only
- [ ] Verify HOD-approved requests are actionable
- [ ] Login as Regional Marketing Manager
- [ ] Navigate to `/dashboard/approvals`
- [ ] Verify all regional requests visible
- [ ] Verify can approve requests without HOD approval gate
- [ ] Create test request from Head Office staff
- [ ] Verify Marketing Head sees it immediately (before HOD)
- [ ] Create test request from Regional staff
- [ ] Verify Regional Marketing Manager sees it immediately

## Notes

- The workflow maintains proper gates for Head Office (HOD → Marketing → Director)
- Regional offices have simplified flow (direct marketing approval)
- All location filtering is done client-side after fetching to avoid PostgREST nested relationship limitations
- Status badges and titles clearly indicate approval stage
- Read-only mode prevents premature actions on awaiting requests
