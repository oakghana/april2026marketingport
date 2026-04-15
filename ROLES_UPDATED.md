# Updated Roles in the Application

## 📋 All Roles (Updated - Now 11 Roles)

1. **`admin`** - Administrator
   - Full system access
   - Can do everything

2. **`director`** - Director
   - Executive level access
   - High-level oversight and approvals

3. **`hod`** - Head of Department ⭐ UPDATED
   - Department head at **Head Office ONLY**
   - Oversees entire department across ALL locations
   - Can see all department staff nationwide
   - Department-wide approval authority

4. **`regional-manager`** - Regional Manager ✨ NEW
   - Department head at **Regional Branch** (Kumasi/Takoradi/Tamale)
   - Oversees department at THEIR BRANCH ONLY
   - Can see only branch staff in their department
   - Branch-level approval authority

5. **`marketing-head`** - Marketing Head
   - Marketing team lead
   - **Can assign tasks to marketing-head-office staff**
   - Oversees all marketing operations

6. **`marketing-head-office`** - Marketing Head Office
   - Head office marketing staff
   - **Receives task assignments from marketing-head**
   - Handles client and staff requests at Head Office
   - Can create and update estimates
   - Works on team projects assigned by marketing-head

7. **`marketing-regional`** - Regional Marketing
   - Regional marketing staff
   - Create/manage estimates at regional branches

8. **`accounts`** - Accounts
   - Financial management
   - Create/manage invoices and payments

9. **`regional-account`** - Regional Account
   - Regional financial staff
   - Regional financial operations

10. **`staff`** - Staff
    - General staff member
    - Basic user access

11. **`client`** - Client
    - External client
    - View their own documents

---

## 🆕 HOD vs Regional Manager Distinction

### Why Two Roles?

Previously, "HOD" was used for both Head Office and branch department heads, causing confusion. Now:

| Role | Location | Scope | Who Uses It |
|------|----------|-------|-------------|
| **HOD** | Head Office | Nationwide department | National department leads |
| **Regional Manager** | Branch | Single branch only | Branch department leads |

### Visual Hierarchy

\`\`\`
DEPARTMENT STRUCTURE:

Head Office
├── HOD Marketing (hod)
│   └── Oversees: All Marketing staff (HO + all branches)
└── Staff

Kumasi Branch
├── Regional Manager Marketing (regional-manager)
│   └── Oversees: Kumasi Marketing staff ONLY
└── Staff

Takoradi Branch
├── Regional Manager Marketing (regional-manager)
│   └── Oversees: Takoradi Marketing staff ONLY
└── Staff
\`\`\`

### Permission Differences

**HOD (Head Office)**
- ✅ See all department staff nationwide
- ✅ Approve requests from any location
- ✅ Department-wide reporting
- ✅ Can override regional decisions

**Regional Manager (Branch)**
- ✅ See department staff at their branch ONLY
- ✅ Approve requests from their branch
- ✅ Branch-level reporting
- ❌ Cannot see other branches

---

## 🔄 Role Assignment Guide

### When Creating Users:

**At Head Office:**
- Department Lead → Use **`hod`** role
- Example: National Marketing Manager

**At Regional Branch:**
- Department Lead → Use **`regional-manager`** role
- Example: Kumasi Branch Marketing Manager

**Migration from Old System:**
\`\`\`sql
-- Change branch HODs to Regional Managers
UPDATE user_profiles 
SET role_id = (SELECT id FROM roles WHERE name = 'regional-manager')
WHERE role_id = (SELECT id FROM roles WHERE name = 'hod')
AND location_id IN (
  SELECT id FROM locations WHERE type = 'regional'
);
\`\`\`

---

## 🔄 Workflow: Marketing Head Office

### How it works:

\`\`\`
CLIENT/STAFF REQUEST
        ↓
MARKETING HEAD (reviews)
        ↓
ASSIGNS TO → MARKETING HEAD OFFICE STAFF
        ↓
HEAD OFFICE STAFF (works on request)
        ↓
CREATES ESTIMATE
        ↓
SUBMITS FOR APPROVAL
\`\`\`

### Key Differences:

| Role | Location | Assignment | Permissions |
|------|----------|-----------|-------------|
| `marketing-head` | Head Office | **Assigns tasks** to team | Create/Update estimates, Manage team |
| `marketing-head-office` | Head Office | **Receives tasks** from head | Create/Update estimates, Execute work |
| `marketing-regional` | Regional Branch | Self-managed | Create/Update estimates |

---

## 📝 To Apply This Update:

### Option 1: Fresh Setup (New Database)
Run `scripts/99-complete-setup.sql` - it now includes the new role!

### Option 2: Existing Database
Run `scripts/add-marketing-head-office-role.sql` to add the role without recreating everything.

---

## 👥 Creating a Marketing Head Office User:

After running the SQL scripts, you can create users with this role via:
1. `/setup-users` page, OR
2. Manual SQL script (modify `create-admin-user.sql` and change role to `marketing-head-office`)

Example:
\`\`\`sql
SELECT id FROM roles WHERE name = 'marketing-head-office';
-- Use this role_id when creating the user profile
\`\`\`
