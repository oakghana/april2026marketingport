# HOD MODULE COMPLETE IMPLEMENTATION PLAN

## ✅ COMPLETED WORK

### 1. Client Location Dropdown Fixed
**File:** `components/requests/pest-control-form-v2.tsx`

- ✅ Replaced manual text input with Select dropdown
- ✅ Fetches from `locations` table (live data)
- ✅ Shows location name + region for clarity
- ✅ Sends `assigned_location_id` to route clients to regional marketing
- ✅ Form submission updated to use location ID instead of text

\`\`\`typescript
// Client can now select: "Head Office - Greater Accra", "Kumasi Branch - Ashanti", etc.
<Select value={assignedLocationId || undefined} onValueChange={setAssignedLocationId} required>
  {locations.map((loc) => (
    <SelectItem key={loc.id} value={loc.id}>
      {loc.name} - {loc.region}
    </SelectItem>
  ))}
</Select>
\`\`\`

### 2. HOD Stats API Created
**File:** `app/api/dashboard/hod-stats/route.ts`

- ✅ **NEW ENDPOINT:** `GET /api/dashboard/hod-stats`
- ✅ Filters requests by:
  - Head Office location ONLY (location_id = 1)
  - HOD's department_id
  - Staff requests only (is_from_non_staff = false)
- ✅ Returns counts for all three request types:
  - `meeting_requests`: { pending, approved, rejected }
  - `card_requests`: { pending, approved, rejected }
  - `pest_requests`: { pending, approved, rejected }
  - `total_pending`: Combined count
- ✅ Regional HODs get empty results (they don't use approval workflow)

**Business Logic:**
\`\`\`
Head Office Staff Request → HOD (by department) → Marketing Head Office
Regional Office Staff Request → Regional Marketing (NO HOD)
Client Request → Regional Marketing (NO HOD)
\`\`\`

### 3. Email Notification Service Created
**File:** `lib/email-service.ts`

- ✅ `sendEmail(options)` function using nodemailer
- ✅ Reads SMTP config from `system_settings` table
- ✅ `getHODApprovalEmailHTML()` - Beautiful approval email template
- ✅ `getHODRejectionEmailHTML()` - Rejection email template with reason

**Email Features:**
- Professional branded design
- Shows request details (type, ID, department, date)
- Approval: Green gradient header with ✅ icon
- Rejection: Red header with ❌ icon + rejection reason
- Direct link to dashboard
- Mobile-responsive HTML

---

## 🔄 IN PROGRESS - Email Integration

### What Needs to be Done:

We need to update the HOD approval endpoints to send emails. Currently, the HOD approval page fetches requests but doesn't have a dedicated approval action endpoint with email notifications.

**Options:**

#### Option A: Update Individual Request Endpoints
Each request type (pest/meeting/card) already has update endpoints. We can enhance these to:
1. Detect when status changes to `hod_approved` or `hod_rejected`
2. Send email notification to requesting staff member
3. Update `request_status` from `hod_review` → `hod_approved`
4. Set `hod_approval_date`, `hod_approved_by`, `hod_comments`

**Files to modify:**
- `app/api/pest-requests/[id]/route.ts` (PATCH method)
- `app/api/meeting-requests/[id]/route.ts` (PATCH method)
- `app/api/card-requests/[id]/route.ts` (PATCH method)

#### Option B: Create Unified HOD Approval Endpoint
Create new endpoint: `POST /api/hod-approvals/[id]/approve`

**Pros:**
- Single source of truth for approval logic
- Easier to maintain email notifications
- Can handle all three request types

**Cons:**
- Adds new API endpoint
- Need to ensure frontend calls this instead of direct updates

### Recommended: Option A (Update Individual Endpoints)

**Why?** 
- Uses existing architecture
- No frontend changes needed
- HOD approval page can continue using current flow

**Implementation Steps:**

1. **Import email service** in each route file
2. **Detect HOD approval** in PATCH handler
3. **Fetch requester email** from user_profiles
4. **Send email notification**
5. **Update status** to route to Marketing Head Office

**Example Code (for each route):**

\`\`\`typescript
import { sendEmail, getHODApprovalEmailHTML, getHODRejectionEmailHTML } from "@/lib/email-service"

// Inside PATCH handler, after validation:

if (updates.request_status === "hod_approved" || updates.hod_approved === true) {
  // Fetch requester details
  const { data: requester } = await supabase
    .from("user_profiles")
    .select("full_name, email")
    .eq("id", existingRequest.requested_by)
    .single()

  if (requester?.email) {
    const emailHTML = getHODApprovalEmailHTML({
      staffName: requester.full_name,
      requestType: "Pest Control", // or "Meeting" or "Card"
      requestId: id,
      hodName: hodProfile.full_name,
      department: hodProfile.department_name,
      approvalDate: new Date().toLocaleDateString()
    })

    await sendEmail({
      to: requester.email,
      subject: `✅ Your ${requestType} Request Has Been Approved`,
      html: emailHTML
    })
  }

  // Update status to route to Marketing
  updates.request_status = "hod_approved"
  updates.hod_approval_date = new Date().toISOString()
  updates.hod_approved_by = authUser.id
}
\`\`\`

---

## ⏳ PENDING WORK

### 4. Client Request Routing Logic

**Current State:**
- Client requests may still go through HOD workflow

**Required Changes:**
- Update request creation APIs to check `is_from_non_staff` flag
- Skip HOD assignment for client requests
- Route directly to regional marketing based on `assigned_location_id`

**Files to Update:**
- `app/api/pest-requests/route.ts` (POST method)
- `app/api/meeting-requests/route.ts` (POST method) 
- `app/api/card-requests/route.ts` (POST method)

**Logic:**
\`\`\`typescript
if (is_from_non_staff) {
  requestData.request_status = "pending" // Goes to marketing, not HOD
  requestData.hod_id = null // No HOD assignment
  requestData.department_id = null // Clients don't have departments
  requestData.assigned_location_id = body.assigned_location_id // Route to regional office
}
\`\`\`

### 5. Counter Badges on HOD Navigation

**Goal:** Show pending counts next to menu items

**Files to Update:**
- `components/dashboard/dashboard-layout.tsx` (HOD navigation section)

**Implementation:**
\`\`\`typescript
// Fetch stats when user is HOD
const [hodStats, setHodStats] = useState(null)

useEffect(() => {
  if (user?.role_name === 'hod') {
    fetch('/api/dashboard/hod-stats')
      .then(res => res.json())
      .then(setHodStats)
  }
}, [user])

// Update navigation items
if (role === "hod") {
  return [
    { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
    { 
      icon: CheckSquare, 
      label: "Approvals", 
      href: "/dashboard/approvals",
      badge: hodStats?.total_pending || 0
    },
    { 
      icon: FileText, 
      label: "Meeting Requests", 
      href: "/dashboard/meeting-requests",
      badge: hodStats?.meeting_requests.pending || 0
    },
    { 
      icon: CreditCard, 
      label: "Card Requests", 
      href: "/dashboard/card-requests",
      badge: hodStats?.card_requests.pending || 0
    },
    { 
      icon: Bug, 
      label: "Pest Requests", 
      href: "/dashboard/pest-requests",
      badge: hodStats?.pest_requests.pending || 0
    },
    { icon: BarChart3, label: "Reports", href: "/dashboard/reports" },
    { icon: HelpCircle, label: "Help Console", href: "/dashboard/help" },
  ]
}

// Render with Badge component
{item.badge && item.badge > 0 && (
  <Badge variant="destructive" className="ml-auto">
    {item.badge}
  </Badge>
)}
\`\`\`

### 6. HOD Dashboard Update

**File:** `components/dashboards/hod-dashboard.tsx`

**Update to use new API:**
\`\`\`typescript
// Replace current API call
const { data } = await fetch('/api/dashboard/hod-stats').then(r => r.json())

// Display all three request type counts
<Card>
  <CardHeader>
    <CardTitle>Meeting Requests</CardTitle>
  </CardHeader>
  <CardContent>
    <div>Pending: {data.meeting_requests.pending}</div>
    <div>Approved: {data.meeting_requests.approved}</div>
    <div>Rejected: {data.meeting_requests.rejected}</div>
  </CardContent>
</Card>

// Repeat for card_requests and pest_requests
\`\`\`

---

## 🎯 BUSINESS RULES SUMMARY

### Staff Request Workflow

#### Head Office Staff:
\`\`\`
Staff Creates Request
  ↓
HOD Reviews (filtered by department)
  ├─ Approves → Email Sent → Marketing Head Office
  └─ Rejects → Email Sent → Request Closed
\`\`\`

#### Regional Office Staff:
\`\`\`
Staff Creates Request
  ↓
Regional Marketing (NO HOD approval needed)
\`\`\`

### Client Request Workflow

\`\`\`
Client Creates Request
  ↓
Selects Location from Dropdown
  ↓
Regional Marketing (based on selected location)
  ↓
NO HOD APPROVAL EVER
\`\`\`

### HOD Visibility Rules

- ✅ HOD sees: Head Office + Their Department Only
- ❌ HOD does NOT see: Regional office requests
- ❌ HOD does NOT see: Client requests
- ❌ HOD does NOT see: Other departments

### Marketing Department HODs (Special Case)

**Question for Client:**
> "SHOULD THE HOD OF HEAD OF DEPARTMENT AT THE HEAD OFFICE ONLY HAVE ESTIMATE APPROVALS IF THEY ARE IN THE MARKETING DEPARTMENT?"

**Answer Needed:**
- If HOD is in Marketing Department → Can they approve estimates?
- If HOD is in Finance/HR/IT Department → Should they see estimates at all?

**Current Implementation:**
The approvals page (`app/dashboard/approvals/page.tsx`) only allows:
- `marketing-head`
- `regional-marketing`

**Proposed Change:**
\`\`\`typescript
const isMarketingHOD = user.role_name === "hod" && user.department_name === "Marketing"
const canAccessApprovals = ["marketing-head", "regional-marketing"].includes(user.role_name) || isMarketingHOD
\`\`\`

---

## 📊 DATABASE REQUIREMENTS

### Existing Columns (Already in database):
- ✅ `request_status` (VARCHAR) - holds "hod_review", "hod_approved", "hod_rejected"
- ✅ `hod_approved` (BOOLEAN) - legacy column, still used
- ✅ `hod_approval_date` (TIMESTAMP)
- ✅ `hod_approved_by` (UUID)
- ✅ `hod_comments` (TEXT)
- ✅ `department_id` (INTEGER)
- ✅ `is_from_non_staff` (BOOLEAN)
- ✅ `assigned_location_id` (INTEGER)

### No Database Changes Needed! ✅

---

## 🚀 NEXT STEPS

### Immediate (This Session):
1. ✅ **Decide on email integration approach** (Option A or B)
2. ✅ **Update 3 request PATCH endpoints** to send emails
3. ✅ **Test email sending** with HOD approval/rejection

### Phase 2 (Next Session):
4. Update client request routing logic
5. Add counter badges to HOD navigation
6. Update HOD dashboard to use new API
7. Test complete workflow end-to-end

### Testing Checklist:
- [ ] Head Office staff request → HOD approval → Email sent
- [ ] Head Office staff request → HOD rejection → Email sent with reason
- [ ] Regional staff request → Bypasses HOD → Goes to regional marketing
- [ ] Client request → Bypasses HOD → Goes to assigned location marketing
- [ ] HOD dashboard shows correct counts (Head Office + Department only)
- [ ] Counter badges display on HOD sidebar
- [ ] Marketing HOD can access estimate approvals (if approved)
- [ ] Non-marketing HOD cannot access estimate approvals

---

## 🔒 PROTECTED MODULES

**NO CHANGES ALLOWED WITHOUT EXPLICIT APPROVAL:**
- ✅ Staff module (working perfectly)
- ✅ Client module (working perfectly)
- ✅ Marketing module (working perfectly)

**ONLY MODIFYING:**
- 🔧 HOD module endpoints
- 🔧 Request routing logic
- 🔧 Email notifications

---

## 📝 CLIENT APPROVAL REQUIRED

**Please confirm:**
1. ✅ Should we proceed with Option A (update individual endpoints)?
2. ✅ Should Marketing Department HODs have access to estimate approvals?
3. ✅ Are you ready to test email notifications (SMTP must be configured)?
4. ✅ Should I proceed with implementing email notifications now?

**Once approved, I will:**
1. Update pest_requests/[id]/route.ts with email notifications
2. Update meeting_requests/[id]/route.ts with email notifications
3. Update card_requests/[id]/route.ts with email notifications
4. Test with sample approval/rejection

**Estimated time:** 15-20 minutes to implement + 10 minutes testing
