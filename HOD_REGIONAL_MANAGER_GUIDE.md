# HOD vs Regional Manager Role Distinction

## 🎯 Role Definition

The system now distinguishes between department heads based on their **location**:

### 1. **HOD** (Head of Department)
- **Location**: Head Office ONLY
- **Title Display**: "Head of Department"
- **Scope**: Manages the entire department across ALL locations
- **Access**: Can see all staff in their department (Head Office + all regional branches)
- **Authority**: Department-wide approval authority
- **Example**: HOD Marketing at Head Office oversees Marketing department nationwide

### 2. **Regional Manager** (Department Head at Branch)
- **Location**: Regional Branch (Kumasi, Takoradi, Tamale, etc.)
- **Title Display**: "Regional Manager"  
- **Scope**: Manages the department at THEIR BRANCH ONLY
- **Access**: Can see only staff in their department at their specific location
- **Authority**: Branch-level approval authority for their department
- **Example**: Regional Manager Marketing at Kumasi oversees Marketing staff at Kumasi Branch only

---

## 📊 Comparison Table

| Aspect | HOD (Head Office) | Regional Manager (Branch) |
|--------|------------------|---------------------------|
| **Role Name** | `hod` | `regional-manager` |
| **Display Name** | Head of Department | Regional Manager |
| **Location** | Head Office | Kumasi/Takoradi/Tamale Branch |
| **Department Scope** | All locations | Single branch only |
| **Staff Visibility** | All department staff nationwide | Department staff at their branch |
| **Request Approval** | Department requests (all locations) | Department requests (branch only) |
| **Reporting Structure** | Reports to Director | Reports to HOD / Director |
| **Permission Scope** | `department` | `department-location` |

---

## 🔄 Workflow Examples

### Example 1: Marketing Department

\`\`\`
STRUCTURE:
├── Head Office
│   ├── HOD Marketing (hod role)
│   │   └── Sees: All Marketing staff nationwide
│   └── Marketing Staff (Head Office)
│
├── Kumasi Branch  
│   ├── Regional Manager Marketing (regional-manager role)
│   │   └── Sees: Marketing staff at Kumasi Branch ONLY
│   └── Marketing Staff (Kumasi)
│
└── Takoradi Branch
    ├── Regional Manager Marketing (regional-manager role)
    │   └── Sees: Marketing staff at Takoradi Branch ONLY
    └── Marketing Staff (Takoradi)
\`\`\`

### Request Approval Flow

**Scenario 1: Pest Request from Kumasi Marketing Staff**
\`\`\`
Staff (Kumasi) → Regional Manager Marketing (Kumasi) → Approved
\`\`\`

**Scenario 2: Head Office sees big picture**
\`\`\`
HOD Marketing (Head Office) → Can view ALL requests from:
  - Head Office Marketing staff
  - Kumasi Marketing staff
  - Takoradi Marketing staff
  - Tamale Marketing staff
\`\`\`

**Scenario 3: Regional Manager limited view**
\`\`\`
Regional Manager Marketing (Kumasi) → Can view requests from:
  - Kumasi Marketing staff ONLY
  ❌ Cannot see Head Office or other branches
\`\`\`

---

## 🛠️ Implementation Details

### Database Setup

**1. Add Role (Fresh Database)**
Run `scripts/99-complete-setup.sql` - it now includes `regional-manager` role automatically.

**2. Add Role (Existing Database)**
Run `scripts/add-regional-manager-role.sql` to upgrade existing database.

### User Assignment

**When to use HOD:**
- User is department head at **Head Office**
- Needs to see department operations across ALL locations
- Example: National Marketing Manager

**When to use Regional Manager:**
- User is department head at a **regional branch**
- Only needs to see their branch operations
- Example: Kumasi Branch Marketing Manager

### Migration Script

If you have existing users who are HODs at regional branches, update them:

\`\`\`sql
-- Example: Change Kumasi Marketing HOD to Regional Manager
UPDATE user_profiles 
SET role_id = (SELECT id FROM roles WHERE name = 'regional-manager')
WHERE id = '<user-uuid-here>' 
AND location_id = (SELECT id FROM locations WHERE name = 'Kumasi Branch');
\`\`\`

---

## 🔐 Row Level Security (RLS)

Both roles have similar permissions but with different **scope**:

### HOD Policies
\`\`\`sql
-- HOD at Head Office sees ALL department staff
WHERE manager.role = 'hod' 
AND manager.department_id = staff.department_id
\`\`\`

### Regional Manager Policies
\`\`\`sql
-- Regional Manager sees only same-location department staff
WHERE manager.role = 'regional-manager'
AND manager.department_id = staff.department_id  
AND manager.location_id = staff.location_id
\`\`\`

---

## 📝 Code References

### TypeScript Role Definition
**File**: `lib/role-permissions.ts`
\`\`\`typescript
hod: {
  scope: "department",  // All locations in department
  canApprove: true
},
"regional-manager": {
  scope: "department-location",  // Single location only
  canApprove: true
}
\`\`\`

### Dashboard Routing
**File**: `app/dashboard/page.tsx`
\`\`\`typescript
case "hod":
case "regional-manager":
  return <HODDashboard user={user} />
\`\`\`
*Both roles use the same dashboard, but see different data based on RLS policies*

---

## ✅ Best Practices

### 1. Role Assignment Guidelines
- ✅ **DO**: Assign `hod` to Head Office department leads
- ✅ **DO**: Assign `regional-manager` to branch department leads
- ❌ **DON'T**: Assign `hod` to branch staff (use `regional-manager`)
- ❌ **DON'T**: Mix roles - each location should have consistent role naming

### 2. Organizational Hierarchy
\`\`\`
RECOMMENDED STRUCTURE:

National Level:
  └── HOD (hod) - Head Office

Regional Level:
  ├── Regional Manager (regional-manager) - Kumasi
  ├── Regional Manager (regional-manager) - Takoradi  
  └── Regional Manager (regional-manager) - Tamale
\`\`\`

### 3. Permission Testing
After assignment, verify:
- HOD sees nationwide department data ✓
- Regional Manager sees only branch data ✓
- Staff at branches report to Regional Manager ✓
- HOD can override regional decisions if needed ✓

---

## 🆕 What Changed?

### Before (Single HOD Role)
\`\`\`
HOD = Department head (unclear if Head Office or Branch)
- Confusing for multi-location setups
- No clear distinction in permissions
\`\`\`

### After (HOD + Regional Manager)
\`\`\`
HOD = Head Office department head (nationwide scope)
Regional Manager = Branch department head (branch scope)
- Clear role distinction
- Location-based access control
- Better organizational alignment
\`\`\`

---

## 📞 Support Scenarios

**Q: I'm setting up a new branch. What roles do I need?**
A: For each department at the branch, assign a `regional-manager` role, not `hod`.

**Q: Can a Regional Manager see Head Office data?**
A: No. Regional Managers are restricted to their branch location only.

**Q: Can an HOD see regional branch data?**
A: Yes! HODs at Head Office have department-wide visibility including all branches.

**Q: What if I have co-HODs at Head Office?**
A: Both can have `hod` role. They'll see the same department-wide data.

**Q: What about accounts and marketing roles?**
A: Those are separate:
- `accounts` / `regional-account` for financial roles
- `marketing-head` / `marketing-regional` for marketing-specific roles
- `hod` / `regional-manager` for general department heads

---

## 📚 Related Documentation

- `ROLES_UPDATED.md` - Complete role list and descriptions
- `99-complete-setup.sql` - Database setup with all roles
- `add-regional-manager-role.sql` - Migration script for existing databases
- `RLS_POLICIES_GUIDE.md` - Row Level Security documentation
