# 🎯 HOD LINKAGE & LOCATION-BASED MARKETING ASSIGNMENT SYSTEM

## Overview

This system creates a comprehensive hierarchical structure where:
- **Staff are linked to their HOD** (Head of Department)
- **Clients are auto-assigned to location-based marketing managers**
- **Forms auto-populate HOD information** from user's assignment
- **Approval workflows follow HOD hierarchy** across regions

---

## 📋 Table of Contents

1. [Database Schema Changes](#database-schema-changes)
2. [Migration Script](#migration-script)
3. [Admin Dashboard](#admin-dashboard)
4. [Auto-Assignment Features](#auto-assignment-features)
5. [API Endpoints](#api-endpoints)
6. [Form Integration](#form-integration)
7. [Approval Workflow](#approval-workflow)
8. [Setup Instructions](#setup-instructions)

---

## 1. Database Schema Changes

### New Columns Added:

#### `user_profiles` Table:
\`\`\`sql
-- Staff → HOD linkage
hod_id UUID REFERENCES user_profiles(id)
  -- Each staff member linked to their supervisor/HOD
  
-- Client → Marketing Manager linkage  
assigned_marketing_manager_id UUID REFERENCES user_profiles(id)
  -- Clients auto-assigned to marketing manager based on location
\`\`\`

#### `departments` Table:
\`\`\`sql
-- Department → HOD assignment
hod_id UUID REFERENCES user_profiles(id)
  -- Each department has a designated HOD
\`\`\`

#### `locations` Table:
\`\`\`sql
-- Location → Marketing Manager assignment
marketing_manager_id UUID REFERENCES user_profiles(id)
  -- Each location has a designated marketing manager
  -- Clients registering at this location auto-assigned to this manager
\`\`\`

---

## 2. Migration Script

**File**: `scripts/add-hod-linkage-system.sql`

### What It Does:
✅ Adds all 4 new columns to database
✅ Creates indexes for fast lookups
✅ Creates helper functions:
  - `get_user_hod(user_id)` - Returns user's HOD info
  - `get_location_marketing_manager(location_id)` - Returns location's marketing manager
✅ Creates auto-assignment trigger for clients
✅ Creates views for easy reporting:
  - `staff_with_hod` - All staff with their HOD info
  - `clients_with_marketing_manager` - All clients with assigned marketing manager
✅ Updates RLS policies for HOD/Marketing access

### Run the Script:
\`\`\`sql
-- In Supabase SQL Editor, run:
scripts/add-hod-linkage-system.sql

-- Expected output:
-- ✓ Step 1-10 Complete messages
-- ✅ HOD LINKAGE SYSTEM INSTALLED!
-- Time to run: ~10 seconds
\`\`\`

---

## 3. Admin Dashboard

**Route**: `/dashboard/admin/hod-assignments`

### Features:

#### 3.1 Department HOD Assignments
- Assign a Head of Department to each department
- All staff in that department can reference this HOD
- Example: Assign John Doe as MARKETING Department HOD

#### 3.2 Location Marketing Manager Assignments  
- Assign a marketing manager to each location
- **Automatic client assignment**: When client registers at "Tema Port", they are automatically assigned to Tema Port's marketing manager
- Example:
  - Tema Port → John (Marketing Regional)
  - Kaase → Sarah (Marketing Regional)
  - Greater Accra → Mike (Marketing Head Office)

#### 3.3 Staff → HOD Individual Assignments
- Assign each staff member to their direct supervisor
- Can be different from department HOD (for matrix organizations)
- Example: Junior marketing staff → Senior marketing manager → Marketing HOD

#### 3.4 Client → Marketing Manager Overrides
- View all clients with their auto-assigned marketing manager
- Can manually override if needed
- Shows location-based assignment

### UI Components:
\`\`\`tsx
// Four main sections:
1. Department HOD Assignments (9 departments)
2. Location Marketing Manager Assignments (21 locations)
3. Staff → HOD Assignments (all staff members)
4. Client → Marketing Manager Assignments (all clients)

// Each section has:
- Current assignment display
- Dropdown to select new assignment
- Save button with loading state
- Success/error toast notifications
\`\`\`

---

## 4. Auto-Assignment Features

### 4.1 Client Registration Auto-Assignment

**Trigger**: When new client registers

**Logic**:
\`\`\`sql
1. Client selects location: "Tema Port"
2. System creates user profile
3. Trigger fires: auto_assign_client_to_marketing()
4. Looks up: locations.marketing_manager_id for "Tema Port"
5. Assigns: user_profiles.assigned_marketing_manager_id = Tema Port's manager
6. Client is now linked to Tema Port marketing manager
\`\`\`

**Implementation**:
\`\`\`sql
CREATE TRIGGER trigger_auto_assign_client
  BEFORE INSERT ON user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION auto_assign_client_to_marketing();
\`\`\`

### 4.2 HOD Auto-Population in Forms

**When User Creates Request**:
\`\`\`typescript
// 1. Fetch user's assigned HOD
const response = await fetch("/api/user/my-hod")
const { hod } = await response.json()

// 2. Auto-fill HOD field in form
if (hod) {
  setApproverName(hod.name)
  setApproverEmail(hod.email)
  setApprovedBy(hod.id)
}

// 3. User can still override if needed (optional)
\`\`\`

---

## 5. API Endpoints

### 5.1 Admin HOD Assignment APIs

\`\`\`typescript
// Get all staff with HOD info
GET /api/admin/hod-assignments/staff
Response: { id, full_name, email, role, department, location, hod_name }[]

// Get all clients with marketing manager info
GET /api/admin/hod-assignments/clients
Response: { id, full_name, email, location, marketing_manager_name }[]

// Get departments with HOD
GET /api/admin/hod-assignments/departments
Response: { id, name, hod_name }[]

// Get locations with marketing manager
GET /api/admin/hod-assignments/locations
Response: { id, name, marketing_manager_name }[]

// Get available HODs
GET /api/admin/hod-assignments/hods
Response: { id, full_name, email, role, department }[]

// Get available marketing managers
GET /api/admin/hod-assignments/marketing-managers
Response: { id, full_name, email, role, location }[]
\`\`\`

### 5.2 Assignment Action APIs

\`\`\`typescript
// Assign staff to HOD
POST /api/admin/hod-assignments/assign-hod
Body: { staff_id: UUID, hod_id: UUID }

// Assign client to marketing manager
POST /api/admin/hod-assignments/assign-marketing
Body: { client_id: UUID, marketing_manager_id: UUID }

// Assign department HOD
POST /api/admin/hod-assignments/assign-department-hod
Body: { department_id: number, hod_id: UUID }

// Assign location marketing manager
POST /api/admin/hod-assignments/assign-location-marketing
Body: { location_id: number, marketing_manager_id: UUID }
\`\`\`

### 5.3 User HOD Lookup API

\`\`\`typescript
// Get current user's assigned HOD
GET /api/user/my-hod
Response: {
  hod: {
    id: UUID,
    name: string,
    email: string,
    phone: string,
    role: string,
    department: string
  } | null
}
\`\`\`

---

## 6. Form Integration

### 6.1 Auto-Populate HOD in Pest Control Form

**File**: `components/requests/pest-control-form-v2.tsx`

\`\`\`typescript
// Add to component
const [userHod, setUserHod] = useState<any>(null)

useEffect(() => {
  // Fetch user's HOD
  fetch("/api/user/my-hod")
    .then(res => res.json())
    .then(data => {
      if (data.hod) {
        setUserHod(data.hod)
        // Auto-fill approver fields
        setFormData(prev => ({
          ...prev,
          approved_by: data.hod.id,
          approver_name: data.hod.name,
          approver_email: data.hod.email
        }))
      }
    })
}, [])

// In form JSX - show read-only HOD info
{userHod && (
  <div className="bg-muted p-4 rounded">
    <p className="text-sm">Request will be sent to your HOD:</p>
    <p className="font-semibold">{userHod.name}</p>
    <p className="text-sm text-muted-foreground">{userHod.email}</p>
  </div>
)}
\`\`\`

### 6.2 Apply to All Request Forms

Same pattern for:
- ✅ Pest Control Form
- ✅ Meeting Request Form
- ✅ Card Request Form
- ✅ Service Request Form

---

## 7. Approval Workflow

### 7.1 Request Submission Flow

\`\`\`
Staff submits request
  ↓
Auto-populate approved_by = staff.hod_id
  ↓
Create request in database
  ↓
Send notification to HOD
  ↓
HOD can view in their dashboard (RLS policy allows)
  ↓
HOD approves/rejects
\`\`\`

### 7.2 Regional Approval Flow

\`\`\`
Branch staff submits request
  ↓
Request goes to staff.hod_id (immediate supervisor)
  ↓
If at regional branch, also visible to regional-manager
  ↓
Regional manager can approve based on location matching
  ↓
Request flows to head office if needed
\`\`\`

### 7.3 Client Request Flow

\`\`\`
Client submits service request (e.g., pest control)
  ↓
Auto-assign to: client.assigned_marketing_manager_id
  ↓
Marketing manager receives notification
  ↓
Marketing manager creates estimate
  ↓
Estimate sent to client
\`\`\`

---

## 8. Setup Instructions

### Step 1: Run Migration Script

\`\`\`bash
# 1. Open Supabase Dashboard
# 2. Go to SQL Editor
# 3. Copy entire contents of scripts/add-hod-linkage-system.sql
# 4. Paste and click "Run"
# 5. Verify success message appears
\`\`\`

### Step 2: Assign Marketing Managers to Locations

**Priority Locations** (assign these first):
\`\`\`sql
-- Example assignments (replace UUIDs with actual user IDs)

-- Tema Port
UPDATE locations 
SET marketing_manager_id = 'uuid-of-tema-marketing-manager'
WHERE name = 'Tema Port';

-- Kaase
UPDATE locations 
SET marketing_manager_id = 'uuid-of-kaase-marketing-manager'
WHERE name = 'Kaase';

-- Greater Accra Regional Office
UPDATE locations 
SET marketing_manager_id = 'uuid-of-accra-marketing-manager'
WHERE name = 'Greater Accra Regional Office';

-- Takoradi Port
UPDATE locations 
SET marketing_manager_id = 'uuid-of-takoradi-marketing-manager'
WHERE name = 'Takoradi Port';
\`\`\`

**Or use Admin Dashboard**:
1. Go to `/dashboard/admin/hod-assignments`
2. Scroll to "Location Marketing Manager Assignments"
3. Select marketing manager for each location from dropdown
4. System auto-saves

### Step 3: Assign HODs to Departments

\`\`\`sql
-- Example: Assign HOD to MARKETING department
UPDATE departments 
SET hod_id = 'uuid-of-marketing-hod'
WHERE name = 'MARKETING';

-- Repeat for other departments
-- IT, HR, AUDIT, ACCOUNTS, TRANSPORT, SECURITY, RESEARCH, OPERATIONS
\`\`\`

**Or use Admin Dashboard**:
1. Go to `/dashboard/admin/hod-assignments`
2. Use "Department HOD Assignments" section
3. Select HOD for each department

### Step 4: Assign Staff to Their HODs

\`\`\`sql
-- Example: Assign junior staff to their supervisor
UPDATE user_profiles 
SET hod_id = 'uuid-of-supervisor'
WHERE email = 'staff@example.com';
\`\`\`

**Or use Admin Dashboard** (Recommended):
1. Go to `/dashboard/admin/hod-assignments`
2. Use "Staff → HOD Assignments" section
3. For each staff member, select their HOD from dropdown
4. System auto-saves

### Step 5: Verify Assignments

\`\`\`sql
-- Check staff with HODs
SELECT * FROM staff_with_hod;

-- Check clients with marketing managers
SELECT * FROM clients_with_marketing_manager;

-- Check locations without marketing managers (should be 0)
SELECT name FROM locations WHERE marketing_manager_id IS NULL;

-- Check departments without HODs (should be 0)
SELECT name FROM departments WHERE hod_id IS NULL;
\`\`\`

### Step 6: Test Client Registration

1. Register a new client
2. Select location: "Tema Port"
3. Complete registration
4. Check database:
\`\`\`sql
SELECT 
  full_name,
  email,
  location:locations(name),
  marketing_manager:user_profiles!assigned_marketing_manager_id(full_name)
FROM user_profiles
WHERE email = 'new-client@example.com';
\`\`\`
5. Verify `marketing_manager` is set to Tema Port's manager

### Step 7: Test Form Auto-Population

1. Login as staff member with assigned HOD
2. Create new pest control request
3. Verify HOD information appears automatically
4. Submit request
5. Check HOD's dashboard - request should be visible

---

## 📊 Reporting & Queries

### View All Staff with Their HODs
\`\`\`sql
SELECT * FROM staff_with_hod
ORDER BY department, staff_name;
\`\`\`

### View All Clients with Marketing Managers
\`\`\`sql
SELECT * FROM clients_with_marketing_manager
ORDER BY location, client_name;
\`\`\`

### Find Staff Without HOD Assignment
\`\`\`sql
SELECT full_name, email, department
FROM user_profiles up
JOIN roles r ON up.role_id = r.id
WHERE up.hod_id IS NULL
  AND r.name NOT IN ('client', 'admin', 'director');
\`\`\`

### Find Locations Without Marketing Manager
\`\`\`sql
SELECT name FROM locations 
WHERE marketing_manager_id IS NULL
ORDER BY name;
\`\`\`

### Get HOD's Direct Reports
\`\`\`sql
SELECT 
  staff.full_name AS staff_name,
  staff.email,
  r.display_name AS role,
  d.name AS department
FROM user_profiles staff
JOIN roles r ON staff.role_id = r.id
LEFT JOIN departments d ON staff.department_id = d.id
WHERE staff.hod_id = 'uuid-of-hod'
ORDER BY staff.full_name;
\`\`\`

### Get Marketing Manager's Assigned Clients
\`\`\`sql
SELECT 
  client.full_name AS client_name,
  client.email,
  client.phone,
  l.name AS location
FROM user_profiles client
JOIN locations l ON client.location_id = l.id
WHERE client.assigned_marketing_manager_id = 'uuid-of-marketing-manager'
ORDER BY client.full_name;
\`\`\`

---

## 🎯 Key Benefits

### For Staff:
- ✅ Forms automatically know who to send requests to
- ✅ No need to manually search for HOD
- ✅ Clear approval chain
- ✅ Faster request processing

### For HODs:
- ✅ Automatically see all direct reports' requests
- ✅ Easy dashboard view of pending approvals
- ✅ Clear oversight of team activities

### For Marketing Managers:
- ✅ Automatically assigned clients from their location
- ✅ Know which clients to follow up with
- ✅ Location-based client management
- ✅ Tema Port clients → Tema Port marketing manager

### For Clients:
- ✅ Automatically connected to local marketing contact
- ✅ Location-based service (Tema Port client gets Tema Port service)
- ✅ No confusion about who handles their requests

### For Admins:
- ✅ Easy assignment management through dashboard
- ✅ Clear organizational hierarchy
- ✅ Reporting on staff-HOD relationships
- ✅ Location-based marketing assignments

---

## ⚠️ Important Notes

### Safety:
- ✅ All scripts are production-safe (no data deletion)
- ✅ Can run migration multiple times safely (idempotent)
- ✅ Transaction-wrapped for data integrity
- ✅ Preserves all existing data

### Performance:
- ✅ Indexes added for fast lookups
- ✅ Views created for common queries
- ✅ Trigger only fires on INSERT (not UPDATE)

### Flexibility:
- ✅ Staff can have different HOD than department HOD (matrix org)
- ✅ Client marketing assignments can be overridden manually
- ✅ Multiple HOD levels supported (HOD has HOD)

---

## 🔄 Future Enhancements

### Possible Additions:
- Multi-level approval chains (HOD → Regional Manager → Director)
- Automated escalation if HOD doesn't respond in X days
- Delegation feature (HOD can delegate approval to deputy)
- History tracking of HOD changes
- Bulk assignment tools (assign all marketing staff to marketing HOD)

---

## 🆘 Troubleshooting

### Issue: Client not auto-assigned to marketing manager
**Solution**: 
1. Check location has marketing manager assigned:
   \`\`\`sql
   SELECT name, marketing_manager_id FROM locations WHERE name = 'Tema Port';
   \`\`\`
2. If NULL, assign marketing manager via dashboard or SQL

### Issue: Form not showing HOD information
**Solution**:
1. Check user has HOD assigned:
   \`\`\`sql
   SELECT full_name, hod_id FROM user_profiles WHERE email = 'staff@example.com';
   \`\`\`
2. If NULL, assign HOD via dashboard

### Issue: HOD can't see staff requests
**Solution**: Check RLS policies are updated (should be automatic from migration script)

### Issue: Circular HOD reference (A reports to B, B reports to A)
**Solution**: Fix manually in database - one person must be at top of chain

---

## ✅ Success Checklist

- [ ] Migration script executed successfully
- [ ] All 21 locations have marketing managers assigned
- [ ] All 9 departments have HODs assigned
- [ ] All staff members have HODs assigned
- [ ] Tested client registration → auto-assigns to marketing manager
- [ ] Tested staff request form → auto-populates HOD
- [ ] Verified HOD can see direct reports' requests
- [ ] Verified marketing manager can see assigned clients
- [ ] Admin dashboard accessible at `/dashboard/admin/hod-assignments`

---

**System Status**: ✅ Ready for Production

**Next Steps**: 
1. Run migration script
2. Assign marketing managers to all 21 locations
3. Assign HODs to all 9 departments
4. Assign staff to their HODs
5. Test workflows end-to-end
