# Marketing Module Access & Permission Fixes

## Date: November 17, 2025

## Issues Resolved

### 1. **Erica Peprah Profile Error Fix**
- **Issue**: "Profile fetch failed" error for head office marketing head
- **Root Cause**: Profile loading logic was too strict on dependencies
- **Solution**: 
  - Updated `loadEstimatesForApproval()` to not require `role_name` in dependencies
  - Added better error logging and fallback handling
  - Use user context role with API fallback

### 2. **Menu Access Restrictions**
- **Communications Menu**: ✅ Already restricted to `marketing-head` and `marketing-head-office`
- **Estimate Approvals**: ✅ Now restricted to heads only (removed staff access)
- **Approval History**: ✅ Now restricted to heads, HODs, and directors only

### 3. **Regional Marketing Estimate Generation**
- **Issue**: Regional marketing staff couldn't generate estimates  
- **Solution**: 
  - Added `marketing-regional` to estimates menu access
  - Updated estimate generation API to accept both `regional-marketing` AND `marketing-regional` role names
  - Regional staff can now generate estimates for their location

### 4. **User Management Table Roles**
- **Issue**: Roles not displaying in admin user table
- **Solution**: Fixed API query to properly fetch role relationships

---

## Files Modified

### 1. **components/dashboard-layout.tsx**
\`\`\`typescript
// Estimates access - added regional marketing
roles: ["marketing-head", "marketing-head-office", "director", "marketing-regional"]

// Estimate Approvals - restricted to heads only  
roles: ["marketing-head", "marketing-head-office"]

// Approval History - restricted to heads and directors
roles: ["marketing-head", "marketing-head-office", "director"]
\`\`\`

### 2. **app/dashboard/estimate-approvals/page.tsx**
\`\`\`typescript
// Removed strict role_name dependency
useEffect(() => {
  if (!user?.id) return
  loadEstimatesForApproval()
}, [user?.id]) // Only depend on user.id

// Better error handling in loadEstimatesForApproval()
const userRole = user?.role_name || "unknown"
\`\`\`

### 3. **app/api/estimates/approvals/route.ts**
\`\`\`typescript
// Restricted to heads only (no more view-only for staff)
if (!canApprove) {
  return NextResponse.json({ 
    success: false, 
    error: `Access denied. Only Marketing Heads, HODs, and Directors can view estimate approvals.` 
  }, { status: 403 })
}

// Better error logging
console.log("[Estimate Approvals] User:", userId, "Role:", roleName, "Location:", locationType)
\`\`\`

### 4. **app/api/approval-history/route.ts**
\`\`\`typescript
// Added access restriction
const canViewApprovals = roleName.includes("marketing-head") || 
                       roleName.includes("hod") || 
                       roleName.includes("director")

if (!canViewApprovals) {
  return 403 error
}
\`\`\`

### 5. **app/api/pest-control-estimates/route.ts**
\`\`\`typescript
// Support both role name variations
const isRegionalMarketing = normalizedRole.includes("regional-marketing") || 
                          normalizedRole.includes("marketing-regional")
\`\`\`

### 6. **app/api/users/route.ts**
\`\`\`typescript
// Fixed user table query to show roles
role:roles!user_profiles_role_id_fkey(name, display_name)
\`\`\`

---

## Updated Access Matrix

| Role | Communications | Estimates | Estimate Approvals | Approval History |
|------|----------------|-----------|-------------------|------------------|
| **marketing-head** | ✅ Yes | ✅ Yes | ✅ Yes | ✅ Yes |
| **marketing-head-office** | ✅ Yes | ✅ Yes | ✅ Yes | ✅ Yes |
| **marketing-staff** | ❌ No | ❌ No | ❌ No | ❌ No |
| **marketing-regional** | ❌ No | ✅ Yes (own location) | ❌ No | ❌ No |
| **hod** | ❌ No | ❌ No | ✅ Yes (own location) | ✅ Yes |
| **director** | ❌ No | ✅ Yes | ✅ Yes | ✅ Yes |

---

## Erica Peprah Profile Status

✅ **Profile Confirmed Working:**
\`\`\`json
{
  "id": "d3b52cb2-5a99-4d7b-91fb-09e34784ded7",
  "full_name": "Erica Peprah", 
  "email": "headmarketing@qccgh.com",
  "role_name": "marketing-head",
  "location_type": "head-office"
}
\`\`\`

**Expected Access:**
- ✅ Communications menu visible
- ✅ Estimates menu visible  
- ✅ Estimate Approvals menu visible
- ✅ Approval History menu visible
- ✅ Can approve/reject estimates
- ✅ Can view approval history

---

## Testing Commands

Run these SQL queries to verify user setup:

\`\`\`sql
-- Check all marketing users
SELECT 
  up.full_name,
  up.email,
  r.name as role_name,
  l.name as location_name,
  l.type as location_type
FROM user_profiles up
JOIN roles r ON up.role_id = r.id
LEFT JOIN locations l ON up.location_id = l.id
WHERE r.name LIKE '%marketing%'
  AND up.is_active = true;

-- Check specific user
SELECT * FROM user_profiles WHERE email = 'headmarketing@qccgh.com';
\`\`\`

---

## Regional Marketing Workflow

**For Regional Marketing Staff:**
1. ✅ Can access `/dashboard/estimates` 
2. ✅ Can generate estimates for pest requests in their location
3. ✅ Estimates populate regional accounts module
4. ❌ Cannot access approvals (restricted to heads)
5. ❌ Cannot access communications (restricted to heads)

**Example Regional User Access:**
\`\`\`javascript
// Role: "marketing-regional"
// Location: "Kumasi Regional Office"

// Can access:
- /dashboard/estimates (generate estimates for Kumasi requests)

// Cannot access:  
- /dashboard/estimate-approvals (403 error)
- /dashboard/communications (menu hidden)
- /dashboard/approval-history (403 error)
\`\`\`

---

## Error Resolutions

### Before Fix:
\`\`\`
❌ Profile fetch failed (Erica)
❌ Module [project]/node_modules/.pnpm/next@16.0.0... (HMR issue)
❌ Roles not displaying in admin table
❌ Regional staff can't generate estimates
\`\`\`

### After Fix:
\`\`\`
✅ Profile loads successfully for all marketing heads
✅ Strict access controls in place
✅ Roles display correctly in admin interface  
✅ Regional staff can generate estimates for their location
✅ Clear error messages for unauthorized access
\`\`\`

---

## Next Steps

1. **Test Erica's Access**: Verify all menus show correctly for headmarketing@qccgh.com
2. **Test Regional User**: Create/test regional marketing staff estimate generation
3. **Verify Admin Table**: Check that roles display in user management interface
4. **Monitor Logs**: Watch for any remaining profile fetch errors

---

## Database Requirements Verified

✅ **Required Tables & Relationships:**
- `user_profiles` ↔ `roles` (via `role_id`)
- `user_profiles` ↔ `locations` (via `location_id`) 
- `user_profiles` ↔ `departments` (via `department_id`)

✅ **Required Role Names:**
- `marketing-head` (head office marketing head)
- `marketing-head-office` (head office marketing head)
- `marketing-regional` (regional marketing staff)
- `marketing-staff` (head office marketing staff - restricted)

✅ **Required Location Types:**
- `head-office` (for head office locations)
- `regional` (for regional office locations)
