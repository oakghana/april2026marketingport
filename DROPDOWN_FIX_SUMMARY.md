# Dropdown Population Fix - Department & Rank

## Issue
Department and Rank dropdowns were not populating in the admin user creation form.

## Root Cause
API response format mismatch between backend and frontend:

### Before Fix:
- **Departments API** returned: `{departments: [{id, department_name, description}]}`
- **Ranks API** returned: `[{id, rank_name, level}]` (unwrapped array)

### Frontend Expected:
- `{departments: [{id, name}]}`
- `{ranks: [{id, name}]}`

## Solution Applied

### 1. Fixed Departments API (`app/api/lookup/departments/route.ts`)
\`\`\`typescript
// Changed from:
const transformed = (data || []).map(dept => ({
  id: dept.id,
  department_name: dept.name,  // ❌ Wrong property name
  description: dept.description
}))

// To:
const transformed = (data || []).map(dept => ({
  id: dept.id,
  name: dept.name,  // ✅ Correct property name
  description: dept.description
}))
\`\`\`

### 2. Fixed Ranks API (`app/api/lookup/ranks/route.ts`)
\`\`\`typescript
// Changed from:
const mapped = data?.map(rank => ({
  id: rank.id,
  rank_name: rank.name,  // ❌ Wrong property name
  level: rank.level
})) || []
return NextResponse.json(mapped)  // ❌ Unwrapped array

// To:
const mapped = data?.map(rank => ({
  id: rank.id,
  name: rank.name,  // ✅ Correct property name
  level: rank.level
})) || []
return NextResponse.json({ ranks: mapped })  // ✅ Wrapped in object
\`\`\`

## Verification
✅ Locations API already correct: `{locations: [...]}`
✅ Roles API already correct: `{roles: [...]}`
✅ Departments API now correct: `{departments: [{id, name}]}`
✅ Ranks API now correct: `{ranks: [{id, name}]}`

## Testing
Navigate to: `http://localhost:3000/dashboard/admin/users/create`

Expected behavior:
- Department dropdown should populate with all departments
- Rank dropdown should populate with all ranks
- Both should be searchable using the SearchableSelect component
- Users can add new departments/ranks on the fly

## Impact
This fix ensures that all dropdown fields in the user creation form work correctly, allowing administrators to properly assign departments and ranks to new users.

## Date Fixed
October 31, 2025
