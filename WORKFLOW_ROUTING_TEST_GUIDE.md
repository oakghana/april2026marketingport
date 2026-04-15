# Workflow Routing Test Guide

## Overview
This guide documents the testing procedures for the revised workflow routing system implemented on November 1, 2025.

## What Changed
The workflow routing system now supports:
1. **Immediate Marketing Visibility**: Staff requests are immediately visible to location marketing (status: "visible")
2. **HO Marketing Head Override**: Head Office Marketing Head can view and assign all staff requests regardless of HOD approval status
3. **Greater Accra Bypass**: Client requests from Greater Accra region bypass HOD approval and route directly to HO Marketing

## Test Scenarios

### Test 1: Staff Request → Immediate Marketing Visibility
**Objective**: Verify that when a staff member submits a request, it's immediately visible to their location's marketing team

**Steps**:
1. Login as a **staff member** (not HOD)
2. Navigate to one of: Pest Requests, Meeting Requests, or Business Card Requests
3. Submit a new request (fill in all required fields)
4. Note the request ID/number

**Verification**:
- Login as **Marketing Regional** (same location as the staff)
- Navigate to: Dashboard → Marketing → Pending Requests (`/dashboard/marketing/pending-requests`)
- **Expected**: The newly submitted request appears in the table with status badge "Visible" or "Pending"
- **Expected**: HOD Status badge shows "Pending" (yellow)
- **Expected**: "Assign" button is available

**Database Check** (optional):
\`\`\`sql
SELECT * FROM approval_workflow 
WHERE request_id = '<your-request-id>' 
AND request_type = '<pest|meeting|card>'
ORDER BY approval_level;
\`\`\`
**Expected Result**: Two workflow entries:
- Level 1: HOD approval (status: pending)
- Level 2: Marketing (status: visible)

---

### Test 2: HOD Approval → Status Update
**Objective**: Verify that when HOD approves a request, the status updates for marketing

**Pre-requisite**: Complete Test 1 above

**Steps**:
1. Login as **HOD** (Head of Department)
2. Navigate to: Dashboard → HOD Approvals (`/dashboard/hod-approvals`)
3. Find the request submitted in Test 1
4. Click "Approve" button
5. Confirm approval in dialog

**Verification**:
- Login as **Marketing Regional** (same location)
- Navigate to: Dashboard → Marketing → Pending Requests
- **Expected**: The request's main Status badge shows "HOD Approved" or "Approved"
- **Expected**: HOD Status badge shows "Approved" (green)
- **Expected**: "Assign" button is still available

**Database Check** (optional):
\`\`\`sql
SELECT * FROM approval_workflow 
WHERE request_id = '<your-request-id>' 
AND approval_level = 1;
\`\`\`
**Expected Result**: Level 1 status changed from "pending" to "approved"

---

### Test 3: HO Marketing Head Sees All Pending
**Objective**: Verify that Head Office Marketing Head can see ALL staff requests regardless of location or HOD approval

**Pre-requisite**: Have multiple requests from different locations (some HOD-approved, some not)

**Steps**:
1. Login as **Marketing Head** (Head Office role)
2. Navigate to: Dashboard → Marketing → Pending Requests

**Verification**:
- **Expected**: Info card at top states "Head Office Marketing Scope"
- **Expected**: Table shows requests from ALL locations (not just one location)
- **Expected**: Table includes requests where HOD Status is still "Pending" (not yet approved)
- **Expected**: Table includes requests where HOD Status is "Approved"
- **Expected**: Each request shows location name and region in the "Location" column

**Key Point**: HO Marketing Head should see requests BEFORE HOD approves them (proactive assignment capability)

---

### Test 4: Greater Accra Client Bypass
**Objective**: Verify that non-staff client requests from Greater Accra region bypass HOD approval

**Important Note**: This test requires:
- A **non-staff user** (client account, not internal staff)
- User's location must have region = "Greater Accra"

**Steps**:
1. Login as **non-staff client** from Greater Accra location
2. Submit a pest/meeting/card request

**Verification**:
- Login as **HOD** → navigate to HOD Approvals
- **Expected**: The Greater Accra client request does NOT appear (it bypassed HOD)

- Login as **Marketing Head** (Head Office)
- Navigate to: Dashboard → Marketing → Pending Requests
- **Expected**: The Greater Accra client request appears in the table
- **Expected**: HOD Status badge shows "N/A" or is not applicable (because it bypassed HOD level)

**Database Check**:
\`\`\`sql
SELECT * FROM approval_workflow 
WHERE request_id = '<your-request-id>';
\`\`\`
**Expected Result**: Only ONE workflow entry at level 2 (marketing), no level 1 (HOD) entry

---

### Test 5: Assignment Flow
**Objective**: Verify that marketing can assign requests to team members

**Steps**:
1. Login as **Marketing Regional** or **Marketing Head**
2. Navigate to: Dashboard → Marketing → Pending Requests
3. Click "Assign" button on any request
4. Select a team member from the dropdown
5. Click "Assign Request"

**Verification**:
- **Expected**: Success toast notification appears
- **Expected**: Request disappears from pending list OR status updates to "Assigned"
- **Expected**: Assigned team member can see the request in their dashboard

**Database Check**:
\`\`\`sql
SELECT assigned_to, status FROM approval_workflow 
WHERE request_id = '<your-request-id>' 
AND approval_level = 2;
\`\`\`
**Expected Result**: `assigned_to` field populated with user ID, status changed to "assigned"

---

## API Endpoints Used

### `/api/marketing/pending-requests` (GET)
- **HO Marketing Head**: Returns ALL staff requests (pest/meeting/card) regardless of HOD approval
- **Regional Marketing**: Returns only own location's requests
- **Filters**: Excludes rejected/cancelled requests
- **Response**: Enriched data with services, requester info, location info, HOD approval status

### `/api/marketing/team-members` (GET)
- Returns marketing team members for assignment dropdown
- **HO Marketing Head**: All marketing users
- **Regional Marketing**: Only own location's marketing users

### `/api/approvals` (POST)
- **Action**: "assign"
- **Body**: `{ action, request_type, request_id, assigned_to }`
- Updates approval_workflow and creates audit log entry

---

## Troubleshooting

### Request Not Appearing for Marketing
**Check**:
1. Is the requester a staff member? (Non-staff clients have different routing)
2. Is the marketing user's location matching the requester's location? (Regional marketing only sees own location)
3. Is the request status rejected or cancelled? (These are filtered out)

### HOD Approval Not Updating Status
**Check**:
1. Verify `/api/approvals` endpoint returned success
2. Check browser console for JavaScript errors
3. Verify workflow entry exists in database for level 1 (HOD)

### Greater Accra Bypass Not Working
**Check**:
1. Verify requester's location has region = "Greater Accra" (exact match, case-sensitive)
2. Verify requester is NOT a staff member (bypass only applies to clients)
3. Check `approval_workflow` table - should only have level 2 entry

---

## Database Queries for Testing

### View All Workflow Entries for a Request
\`\`\`sql
SELECT 
  aw.*,
  up.full_name as approver_name,
  up.role as approver_role
FROM approval_workflow aw
LEFT JOIN user_profiles up ON up.user_id = aw.approver_id
WHERE request_id = '<your-request-id>'
ORDER BY approval_level;
\`\`\`

### View All Pending Requests for Marketing
\`\`\`sql
-- HO Marketing Head view
SELECT 
  pr.id,
  pr.request_number,
  pr.requested_by,
  up.full_name,
  l.name as location,
  l.region,
  aw.status as workflow_status,
  aw.hod_approved
FROM pest_requests pr
JOIN user_profiles up ON up.user_id = pr.requested_by
JOIN locations l ON l.id = up.location_id
LEFT JOIN approval_workflow aw ON aw.request_id = pr.id AND aw.request_type = 'pest'
WHERE pr.status NOT IN ('rejected', 'cancelled')
  AND up.role IN ('staff', 'hod', 'ceo', 'admin')
ORDER BY pr.created_at DESC;
\`\`\`

### Check Location Regions
\`\`\`sql
SELECT id, name, region FROM locations ORDER BY region, name;
\`\`\`

---

## Success Criteria

✅ **Test 1 Pass**: Staff request appears immediately in marketing pending list with "Visible" status
✅ **Test 2 Pass**: HOD approval changes status from "Pending" to "Approved" for marketing view
✅ **Test 3 Pass**: HO Marketing Head sees requests from multiple locations, including pre-HOD approval
✅ **Test 4 Pass**: Greater Accra client requests bypass HOD and go directly to marketing
✅ **Test 5 Pass**: Marketing can successfully assign requests to team members

---

## Notes
- All tests should be performed with the development server running (`pnpm dev`)
- Browser console should be open to catch any JavaScript errors
- Network tab should be monitored to verify API calls are successful
- Recommended test order: Test 1 → Test 2 → Test 3 → Test 4 → Test 5
