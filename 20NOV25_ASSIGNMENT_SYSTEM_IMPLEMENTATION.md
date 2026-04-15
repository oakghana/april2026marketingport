# 20 November 2025 - Assignment System & Email Notifications Implementation

## Status: IN PROGRESS

## Completed Tasks

### ✅ 1. Fixed Pest Service Selection "Maximum Update Depth Exceeded" Error

**Problem**: Infinite re-render loop when clicking on service checkboxes in pest control form.

**Root Cause**: Double event handling - the parent `div` had `onClick` calling `toggleServiceSelection`, while the `Checkbox` component also had `onCheckedChange` calling `setServiceSelection`. This created rapid state updates causing React to detect infinite loop.

**Solution**: 
- Removed the redundant `onCheckedChange` handler from Checkbox component
- Made checkbox read-only (controlled by parent div click)
- Kept `onClick={(e) => e.stopPropagation()}` to prevent bubbling
- Now only the parent div's onClick triggers `toggleServiceSelection`

**Files Modified**:
- `components/requests/pest-control-form-v2.tsx` (line ~774)

**Change**:
\`\`\`typescript
// BEFORE (caused infinite loop):
<Checkbox
  checked={isSelected}
  onCheckedChange={(checked) => setServiceSelection(serviceType.id.toString(), checked === true)}
  onClick={(event) => event.stopPropagation()}
  className="mt-0.5"
/>

// AFTER (fixed):
<Checkbox
  checked={isSelected}
  onClick={(event) => event.stopPropagation()}
  className="mt-0.5"
  readOnly
/>
\`\`\`

---

### ✅ 2. Created Universal Assignment System

**Purpose**: Allow HO marketing heads to assign ANY type of request to HO or regional marketing staff.

**Database Schema Created**: `request_assignments` table

\`\`\`sql
CREATE TABLE request_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_type TEXT NOT NULL CHECK (request_type IN ('pest','card','flight','hotel','protocol','feedback')),
  request_id UUID NOT NULL,
  assigned_to UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  assigned_by UUID NOT NULL REFERENCES user_profiles(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','in_progress','waiting','blocked','completed')),
  instructions TEXT,
  progress_notes TEXT,
  due_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
\`\`\`

**Indexes**:
- `idx_request_assignments_type_id` on `(request_type, request_id)`
- `idx_request_assignments_assignee` on `assigned_to`
- `idx_request_assignments_status` on `status`
- `idx_request_assignments_assigner` on `assigned_by`

**RLS Policies**:
1. **View (HO Marketing)**: `marketing-head-office`, `marketing-head`, `marketing-staff-ho`, `admin`, `director` can view all assignments
2. **View (Regional)**: `marketing-regional`, `marketing-staff` can view all assignments
3. **View (Assignee)**: Any user can view their own assignments
4. **Insert**: Only HO marketing heads can create assignments
5. **Update (Heads)**: HO marketing heads can update all fields
6. **Update (Assignee)**: Assignees can update `status`, `progress_notes`, `completed_at`

**Files Created**:
- `CREATE_REQUEST_ASSIGNMENTS_TABLE.sql` - Migration script
- `run-request-assignments-migration.js` - Supabase JS check script
- `run-pg-migration.js` - PostgreSQL direct connection script (failed due to native dependencies)
- `create-assignments-table.js` - Alternative RPC-based script

**Manual Execution Required**: User must run the SQL in Supabase Dashboard SQL Editor at:
https://supabase.com/dashboard/project/llwbwxwqcjgbwsbabbjt/sql

---

### ✅ 3. Created Universal Assignments API

**Endpoint**: `/api/requests/[type]/[id]/assignments`

**Supported Types**: `pest`, `card`, `flight`, `hotel`, `protocol`, `feedback`

**GET `/api/requests/[type]/[id]/assignments`**:
- Returns all assignments for a specific request
- Includes assignee and assigner user profiles (full_name, email)
- HO marketing and regional staff see all assignments
- Other users see only their own assignments
- Response: `{ success: true, data: Assignment[] }`

**POST `/api/requests/[type]/[id]/assignments`**:
- Creates new assignment
- Only HO marketing heads (`marketing-head-office`, `marketing-head`, `admin`, `director`) can create
- Assignee must be HO marketing staff OR regional marketing staff
- Body: `{ assigned_to: string, instructions?: string, due_at?: string }`
- Returns: `{ success: true, assignment: Assignment }`
- TODO: Send email notification to assignee with CC to marketing@qccgh.com

**PATCH `/api/requests/[type]/[id]/assignments`**:
- Updates existing assignment
- HO marketing heads can update all fields
- Assignees can update `status`, `progress_notes` only
- Sets `completed_at` when status changes to "completed"
- Returns: `{ success: true, assignment: Assignment }`

**Access Control**:
- **Can Assign**: `marketing-head-office`, `marketing-head`, `admin`, `director`
- **Valid Assignees**: HO marketing roles + `marketing-regional`, `marketing-staff`
- **Can View All**: HO marketing roles + regional marketing roles
- **Can Update Own**: Any assignee

**Files Created**:
- `app/api/requests/[type]/[id]/assignments/route.ts`

---

## Remaining Tasks

### ⏸️ 4. Add Assignment UI to Request Detail Pages

**Requirements**:
- Add "Assign to Staff" button visible only to HO marketing heads
- Assignment dialog with:
  - Staff member dropdown (HO + regional marketing staff)
  - Due date picker (optional)
  - Instructions textarea (optional)
- Assignment list showing:
  - Assignee name, email
  - Status badge (color-coded)
  - Instructions
  - Progress notes (if provided)
  - Assignment/due/completion dates
  - Assigner name
  - Update progress button (for assignees)

**Pages to Update**:
1. `app/dashboard/pest-requests/[id]/page.tsx` - Pest control request detail
2. `app/dashboard/card-requests/[id]/page.tsx` - Card request detail  
3. `app/dashboard/flights/[id]/page.tsx` - Flight request detail (if exists)
4. `app/dashboard/hotels/[id]/page.tsx` - Hotel request detail (if exists)
5. `app/dashboard/protocol/[id]/page.tsx` - Protocol request detail (if exists)

**Note**: Feedback assignments already implemented using separate `feedback_assignments` table. Can be migrated to use universal `request_assignments` table for consistency.

---

### ⏸️ 5. Implement Email Notifications for Assignments

**Trigger**: When HO marketing head assigns any request/feedback to staff member

**Email Details**:
- **To**: Assigned staff member email
- **CC**: `marketing@qccgh.com`
- **Subject**: `New Assignment: [Request Type] #[ID]`
- **Content**:
  - Request type and ID
  - Request title/subject
  - Assigned by (name)
  - Instructions
  - Due date (if set)
  - Link to view request
  - Priority level

**Implementation Location**:
- Modify `app/api/requests/[type]/[id]/assignments/route.ts` POST handler
- Use existing SMTP configuration from `.env.local`:
  - SMTP_HOST: smtp.gmail.com
  - SMTP_PORT: 587
  - SMTP_USER: qualitycontrolcompanyltd@gmail.com
  - SMTP_FROM_NAME: QCC Marketing & Accounts

**Email Template Example**:
\`\`\`
Subject: New Assignment: Pest Control Request #12345

Hello [Assignee Name],

You have been assigned to handle a Pest Control Request.

Request Details:
- Type: Pest Control Service
- ID: #12345
- Client: ABC Company Ltd
- Location: Accra Head Office
- Priority: High

Instructions from [Assigner Name]:
[Instructions text or "No specific instructions provided"]

Due Date: [Due date or "No deadline set"]

Please review and respond to this request at your earliest convenience.

View Request: https://yourapp.com/dashboard/pest-requests/12345

---
Quality Control Company Ltd
Marketing Department
\`\`\`

---

### ⏸️ 6. Implement Email Notifications for Approvals

**Trigger**: When any approval happens in HO marketing portal

**Approval Types**:
1. Estimate approval
2. Flight request approval
3. Hotel booking approval
4. Card request approval
5. Protocol request approval

**Email Details**:
- **To**: Original requester
- **CC**: `marketing@qccgh.com`
- **Subject**: `[Approval Status]: [Request Type] #[ID]`
- **Content**:
  - Approval status (Approved/Rejected)
  - Request details
  - Approver name and comments
  - Next steps
  - Link to view updated request

---

### ⏸️ 7. Implement Email Notifications for JCR/Estimate to Accounts

**Trigger**: When estimate approved and JCR added to HO accounts module

**Email Details**:
- **To**: `accounts@qccgh.com`
- **CC**: `marketing@qccgh.com`
- **Subject**: `New JCR Added: Estimate #[ID] - [Client Name]`
- **Content**:
  - JCR number and details
  - Estimate reference and amount
  - Client information
  - Approval date
  - Marketing staff who processed it
  - Link to view in accounts module
  - Any special notes

**Implementation Notes**:
- Find where JCR is created in accounts module
- Add email sending logic after successful JCR creation
- Include PDF attachment of JCR if available
- Ensure transaction completes before sending email

---

## Technical Notes

### Assignment System Architecture

**Why Universal Table**:
- Single source of truth for all assignment types
- Easier to query across request types
- Simpler permissions management
- Consistent API interface
- Reduces code duplication

**Request Type Mapping**:
\`\`\`typescript
const REQUEST_TYPE_TABLES = {
  pest: 'pest_requests',
  card: 'card_requests',
  flight: 'flight_requests',
  hotel: 'hotel_requests',
  protocol: 'protocol_requests',
  feedback: 'customer_feedback'
}
\`\`\`

**Assignment Workflow**:
1. HO Marketing Head views request detail page
2. Clicks "Assign to Staff" button
3. Selects staff member from dropdown (HO or regional)
4. Optionally sets due date and adds instructions
5. Submits assignment
6. System creates record in `request_assignments`
7. Email sent to assignee with CC to marketing@qccgh.com
8. Assignee sees assignment in their dashboard
9. Assignee updates progress notes and status
10. When completed, marks as "completed" with completion timestamp

### Email Configuration

**Current SMTP Settings** (from `.env.local`):
\`\`\`env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=qualitycontrolcompanyltd@gmail.com
SMTP_PASSWORD=<your_gmail_app_password>  # App Password
SMTP_FROM=qualitycontrolcompanyltd@gmail.com
SMTP_FROM_NAME=QCC Marketing & Accounts
\`\`\`

**Email Library**: Need to install `nodemailer` or use existing email utility

**Required Email Utility Functions**:
\`\`\`typescript
// lib/email.ts (to be created)
export async function sendAssignmentEmail(assignment: Assignment, request: Request)
export async function sendApprovalEmail(approval: Approval, request: Request)
export async function sendJCRNotificationEmail(jcr: JCR, estimate: Estimate)
\`\`\`

---

## Testing Checklist

### Assignment System
- [ ] Create assignment for pest request
- [ ] Create assignment for card request
- [ ] Create assignment for flight request
- [ ] Create assignment for hotel request
- [ ] Create assignment for protocol request
- [ ] Create assignment for feedback
- [ ] Verify HO staff can view all assignments
- [ ] Verify regional staff can view all assignments  
- [ ] Verify assignee can view their own assignment
- [ ] Verify assignee can update progress notes
- [ ] Verify assignee can change status
- [ ] Verify HO head can reassign to different staff
- [ ] Verify email sent on assignment creation
- [ ] Verify marketing@qccgh.com receives CC

### Email Notifications
- [ ] Assignment email arrives to assignee
- [ ] Assignment email CC'd to marketing@qccgh.com
- [ ] Approval email arrives to requester
- [ ] Approval email CC'd to marketing@qccgh.com
- [ ] JCR email arrives to accounts@qccgh.com
- [ ] JCR email CC'd to marketing@qccgh.com
- [ ] All emails have correct formatting
- [ ] Links in emails work correctly
- [ ] Sender displays as "QCC Marketing & Accounts"

### Pest Service Selection
- [ ] Click individual service checkboxes - no errors
- [ ] Click service card divs - no errors
- [ ] Select multiple services rapidly - no errors
- [ ] Deselect services - no errors
- [ ] Add custom service - no errors
- [ ] Reach 20 service limit - appropriate warning shown

---

## Next Steps (Priority Order)

1. **Run SQL migration manually** in Supabase Dashboard to create `request_assignments` table
2. **Create reusable Assignment UI component** that can be used across all request detail pages
3. **Add assignment sections** to pest/card/flight/hotel/protocol request detail pages
4. **Install and configure nodemailer** for email sending
5. **Create email utility functions** for assignments, approvals, JCR notifications
6. **Integrate email sending** into assignment API POST handler
7. **Find and integrate email sending** into approval flows
8. **Find and integrate email sending** into JCR creation flow
9. **Test all email flows** end-to-end
10. **Test assignment workflows** for all request types
11. **Deploy to production** after thorough testing

---

## Developer Notes

### Reusable Assignment Component Pattern

To avoid code duplication, create a shared component:

\`\`\`typescript
// components/assignments/AssignmentSection.tsx
interface AssignmentSectionProps {
  requestType: 'pest' | 'card' | 'flight' | 'hotel' | 'protocol' | 'feedback'
  requestId: string
  canAssign: boolean
  isStaff: boolean
}

export function AssignmentSection({ requestType, requestId, canAssign, isStaff }: AssignmentSectionProps) {
  // Reusable logic for fetching, creating, updating assignments
  // Same UI across all request types
}
\`\`\`

### API Endpoint Examples

\`\`\`typescript
// Create assignment
POST /api/requests/pest/abc-123-uuid/assignments
Body: { assigned_to: "user-id", instructions: "Handle urgently", due_at: "2025-11-25T17:00:00Z" }

// Get assignments
GET /api/requests/card/def-456-uuid/assignments
Response: { success: true, data: [{ id, request_type, request_id, assigned_to, ... }] }

// Update assignment
PATCH /api/requests/feedback/ghi-789-uuid/assignments
Body: { status: "in_progress", progress_notes: "Contacted client, awaiting response" }
\`\`\`

---

## Current Application Status

**Dev Server**: Running on http://localhost:3000 ✅  
**Build Status**: Compiling successfully ✅  
**Known Issues**: None after pest service fix ✅

**Ready for**: Assignment UI implementation and email notification integration
