# HOD Approval System Documentation

## Overview
The HOD (Head of Department) approval system manages the approval workflow for staff requests (pest control, meeting rooms, business cards) before they reach the marketing department.

**IMPORTANT RULES**:
1. **Head Office HODs**: Can approve requests from their department across **ALL locations**
2. **Regional HODs**: Can only approve requests from their department at their **specific location**

This ensures that:
- Head Office HODs have oversight of their entire department
- Regional HODs manage their local staff only

## Workflow

### 1. Staff Member Creates Request
- Staff members create requests (pest control, meeting, or business card)
- Request includes their `department_id` and `location_id`
- Requests are initially in "pending" status
- `hod_approved` field is `NULL`

### 2. HOD Reviews Requests
- HOD users access **HOD Approvals** menu
- **Head Office HODs** see requests where:
  - `department_id` = HOD's department_id **AND**
  - `status` = "pending" **AND**
  - `hod_approved` IS NULL **AND**
  - `is_from_non_staff` = false
  - **ANY location** (all regional offices)
- **Regional HODs** see requests where:
  - `department_id` = HOD's department_id **AND**
  - `location_id` = HOD's location_id **AND**
  - `status` = "pending" **AND**
  - `hod_approved` IS NULL **AND**
  - `is_from_non_staff` = false
  - **Only their location**
- Can view full request details
- Can approve or reject with comments

### 3. HOD Approval Actions

#### Approve
- Sets `hod_approved = true`
- Sets `hod_approval_date` to current timestamp
- Stores optional `hod_comments`
- Stores `hod_id` (approving HOD's user ID)
- Status remains "pending" for marketing assignment
- Creates notification for marketing team
- Request appears in Marketing module for assignment

#### Reject
- Sets `hod_approved = false`
- Sets `hod_approval_date` to current timestamp
- Stores required `hod_comments` (reason for rejection)
- Stores `hod_id` (rejecting HOD's user ID)
- Changes status to "rejected"
- Request does NOT appear in Marketing module
- Requester is notified of rejection

### 4. Marketing Assignment (After HOD Approval)
- Marketing team only sees HOD-approved staff requests
- Non-staff requests bypass HOD approval (go straight to marketing)
- Marketing head assigns approved requests to marketing staff/regional officers
- Normal workflow continues (estimation, invoicing, etc.)

## Database Schema

### New Fields Added to All Request Tables

\`\`\`sql
-- Added to: pest_requests, meeting_requests, card_requests
hod_approved BOOLEAN DEFAULT NULL
hod_approval_date TIMESTAMPTZ DEFAULT NULL
hod_comments TEXT DEFAULT NULL
hod_id UUID REFERENCES user_profiles(id) DEFAULT NULL
\`\`\`

### Field States

| Field | NULL | TRUE | FALSE |
|-------|------|------|-------|
| `hod_approved` | Pending HOD review | Approved by HOD | Rejected by HOD |
| `hod_approval_date` | Not yet reviewed | Approval timestamp | Rejection timestamp |
| `hod_comments` | No comments | Optional approval notes | Required rejection reason |
| `hod_id` | Not reviewed | Approving HOD | Rejecting HOD |

## API Endpoints

### HOD Approval Endpoints

#### Pest Requests
\`\`\`
PATCH /api/pest-requests/[id]/hod-approval
\`\`\`

#### Meeting Requests
\`\`\`
PATCH /api/meeting-requests/[id]/hod-approval
\`\`\`

#### Card Requests
\`\`\`
PATCH /api/card-requests/[id]/hod-approval
\`\`\`

### Request Body
\`\`\`json
{
  "action": "approve" | "reject",
  "comments": "string (required for reject, optional for approve)",
  "hod_id": "uuid"
}
\`\`\`

### Response
\`\`\`json
{
  "success": true,
  "data": { /* updated request */ },
  "message": "Request approved/rejected successfully"
}
\`\`\`

## UI Components

### HOD Approvals Page
**Location:** `/dashboard/hod-approvals`

**Features:**
- Lists all pending requests from department staff
- Shows request type, requester name, date, and details
- Quick actions: View, Approve, Reject
- Approval/Rejection dialog with comments field
- Real-time count badge in navigation menu

### Navigation Menu
**Entry:** "HOD Approvals" (visible only to HOD role)
**Count Badge:** Shows number of pending requests

## Filtering Logic

### Head Office HOD View
\`\`\`typescript
// Shows requests where:
- department_id = HOD's department_id (MUST MATCH)
- location_id = ANY (all locations)
- status = "pending"
- hod_approved IS NULL
- is_from_non_staff = false (staff requests only)
\`\`\`

### Regional HOD View
\`\`\`typescript
// Shows requests where:
- department_id = HOD's department_id (MUST MATCH)
- location_id = HOD's location_id (MUST MATCH)
- status = "pending"
- hod_approved IS NULL
- is_from_non_staff = false (staff requests only)
\`\`\`

**Examples**: 

**Example 1 - Head Office HOD**:
- IT HOD at "Head Office" location
- Will see ALL IT department requests from:
  - Head Office (Accra)
  - Regional Office (Kumasi)
  - Regional Office (Takoradi)
  - All other locations
- Will NOT see requests from other departments

**Example 2 - Regional HOD**:
- Finance HOD at "Kumasi Office" location
- Will ONLY see Finance department requests from Kumasi Office
- Will NOT see:
  - Finance requests from other locations (Accra, Takoradi, etc.)
  - Requests from other departments in Kumasi

### Marketing View
\`\`\`typescript
// Shows requests where:
- is_from_non_staff = true (non-staff requests), OR
- hod_approved = true (HOD-approved staff requests)
\`\`\`

### Staff View
\`\`\`typescript
// Shows only their own requests:
- requested_by = current_user_id
// Regardless of approval status
\`\`\`

## Notification System

### On Approval
\`\`\`typescript
{
  type: "hod_approved_request",
  title: "New HOD Approved Request",
  message: "Request #... has been approved by HOD and requires assignment",
  reference_type: "pest_request" | "meeting_request" | "card_request",
  reference_id: "request_id"
}
\`\`\`

### On Rejection
- Notification sent to requester
- Request no longer visible to marketing
- Requester can view rejection reason in request details

## Migration Script

**File:** `scripts/08-add-hod-approval-fields.sql`

**Run this script to:**
1. Add HOD approval fields to all request tables
2. Create indexes for performance
3. Verify column creation

## Permissions

### HOD Role
- View all department requests pending approval
- Approve/reject requests
- Add comments
- See approval count badge

### Marketing Roles
- See only HOD-approved staff requests
- See all non-staff requests (no HOD approval needed)
- Cannot see rejected requests
- Cannot see staff requests awaiting HOD approval

### Staff Role
- Create requests
- View own requests (all statuses)
- See HOD approval status and comments
- Cannot bypass HOD approval

## Testing Checklist

- [ ] HOD can see pending department requests
- [ ] HOD can approve with/without comments
- [ ] HOD cannot reject without comments
- [ ] Approved requests appear in Marketing module
- [ ] Rejected requests change status to "rejected"
- [ ] Non-staff requests bypass HOD approval
- [ ] Marketing sees only approved staff requests
- [ ] Count badges update correctly
- [ ] Notifications are created on approval
- [ ] Request detail pages show HOD approval info
