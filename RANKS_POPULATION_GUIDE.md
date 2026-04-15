# Ranks Population Guide

## Overview
This guide explains how to populate the ranks table with 45 COCOBOD positions and verify that all dropdowns are working correctly.

## Step 1: Run the SQL Script in Supabase

1. **Open Supabase SQL Editor**
   - Go to your Supabase dashboard
   - Navigate to: `Dashboard` → `SQL Editor`

2. **Run Script 33**
   - Open file: `scripts/33-populate-ranks-cocobod.sql`
   - Copy the entire contents
   - Paste into Supabase SQL Editor
   - Click "Run" or press Ctrl+Enter

3. **Verify Success**
   - You should see success messages in the output
   - Check that 45 ranks were inserted

## Step 2: Verify in Table Editor

1. **Open Table Editor**
   - Go to: `Dashboard` → `Table Editor`
   - Select the `ranks` table

2. **Confirm Data**
   - You should see 45 rows
   - Check that positions include:
     - Director, Deputy Director, Managing Director
     - Various Officers (Assistant, Senior, Principal)
     - Managers (Audit, HR, Estate, Civil Works)
     - Board positions (Chairman, Member, Secretary)
     - CEO, Financial Secretary
     - Support staff (Security Officer, Caretaker, Labourer)

## Step 3: Test API Endpoint

### Test via Browser
Open: `http://localhost:3000/api/lookup/ranks`

You should see JSON response like:
\`\`\`json
[
  {
    "id": "uuid-here",
    "rank_name": "Director",
    "level": 1
  },
  {
    "id": "uuid-here",
    "rank_name": "Deputy Director",
    "level": 2
  },
  ...
]
\`\`\`

### Expected Response Format
- Array of objects
- Each object has: `id`, `rank_name`, `level`
- Ordered by `level` (ascending)

## Ranks API Implementation

### Location: `app/api/lookup/ranks/route.ts`

\`\`\`typescript
import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export async function GET() {
  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!, 
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const columns = ["id", "name as rank_name", "level"]
  const { data, error } = await supabaseAdmin
    .from("ranks")
    .select(columns.join(", "))
    .order("level")

  if (error) {
    return NextResponse.json({ error: "Failed to fetch ranks" }, { status: 500 })
  }

  return NextResponse.json(data || [])
}
\`\`\`

### Key Features
- Uses Supabase Admin Client (bypasses RLS)
- Returns `rank_name` (aliased from `name`)
- Sorted by `level` for hierarchical order
- Uses array join to prevent Turbopack string minification issues

## Components Using Ranks API

### 1. Pest Control Form
**File:** `components/requests/pest-control-form.tsx`

**Usage:**
\`\`\`typescript
const ranksResponse = await fetch("/api/lookup/ranks")
const ranksData = await ranksResponse.json()
setRanks(Array.isArray(ranksData) ? ranksData : [])
\`\`\`

**Dropdown Rendering:**
\`\`\`tsx
<Select name="rank_id">
  <SelectTrigger>
    <SelectValue placeholder="Select rank" />
  </SelectTrigger>
  <SelectContent>
    {ranks.map((rank) => (
      <SelectItem key={rank.id} value={rank.id}>
        {rank.rank_name}
      </SelectItem>
    ))}
  </SelectContent>
</Select>
\`\`\`

### 2. User Creation Form
**File:** `app/dashboard/admin/users/create/page.tsx`

- Fetches ranks for user profile creation
- Same API endpoint and rendering pattern

### 3. User Edit Form
**File:** `app/dashboard/admin/users/[id]/edit/page.tsx`

- Fetches ranks for updating user profiles
- Pre-selects current user's rank

### 4. Admin Lookup Management
**File:** `app/dashboard/admin/lookup/page.tsx`

- Uses `/api/admin/lookup/ranks` (admin-specific endpoint)
- For managing ranks table (CRUD operations)

## All 45 Ranks Populated

| Level | Position Name |
|-------|---------------|
| 1 | Director |
| 2 | Deputy Director |
| 3 | Managing Director |
| 4 | Deputy Managing Director |
| 5 | Executive Director |
| 6 | Assistant Officer |
| 7 | Officer |
| 8 | Senior Officer |
| 9 | Principal Officer |
| 10 | Audit Manager |
| 11 | Deputy Audit Manager |
| 12 | Deputy Accounts Manager |
| 13 | Accounts Officer |
| 14 | Estate Manager |
| 15 | Deputy Estate Manager |
| 16 | Principal Works Superintendent |
| 17 | Works Superintendent |
| 18 | Civil Works Manager |
| 19 | Deputy Civil Works Manager |
| 20 | Human Resources Manager |
| 21 | Deputy HR Manager |
| 22 | HR Secretary |
| 23 | Legal Manager |
| 24 | Marketing/Public Relations Officer |
| 25 | Deputy Marketing/Public Relations Manager |
| 26 | Research Manager |
| 27 | Deputy Research Manager |
| 28 | Senior Administration Officer |
| 29 | Principal Administration Officer |
| 30 | Senior Estate Officer |
| 31 | Senior Medical Manager |
| 32 | Quality Control Manager |
| 33 | Deputy Quality Control Manager |
| 34 | Training School Head |
| 35 | Headmaster |
| 36 | Security Officer |
| 37 | Senior Caretaker |
| 38 | Labourer |
| 39 | Financial Secretary |
| 40 | Board Chairman |
| 41 | Board Member |
| 42 | Board Secretary |
| 43 | Chief Executive Officer |
| 44 | Management Representative |
| 45 | Secretary |

## Troubleshooting

### Issue: Ranks dropdown is empty

**Check:**
1. Verify data exists in Supabase: `SELECT * FROM ranks ORDER BY level;`
2. Test API directly: `http://localhost:3000/api/lookup/ranks`
3. Check browser console for errors
4. Verify RLS policies allow public read access

**Solution:**
- Run Script 33 if ranks table is empty
- Check API returns 200 status
- Ensure dev server is running

### Issue: API returns 500 error

**Possible Causes:**
1. `NEXT_PUBLIC_SUPABASE_URL` not set in `.env.local`
2. `SUPABASE_SERVICE_ROLE_KEY` not set in `.env.local`
3. Ranks table doesn't exist
4. RLS policies blocking access

**Solution:**
\`\`\`bash
# Check environment variables
cat .env.local

# Should contain:
NEXT_PUBLIC_SUPABASE_URL=your-project-url
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
\`\`\`

### Issue: Wrong column format (name instead of rank_name)

**Check API Response:**
- Should return `rank_name`, NOT `name`
- If returning `name`, update form to use `rank.name` instead of `rank.rank_name`

**Or Update API:**
- Ensure API uses: `columns = ["id", "name as rank_name", "level"]`

### Issue: Dropdown shows UUID instead of rank name

**Fix in Component:**
\`\`\`tsx
// Wrong
<SelectItem value={rank.id}>{rank.id}</SelectItem>

// Correct
<SelectItem value={rank.id}>{rank.rank_name}</SelectItem>
\`\`\`

## Testing Checklist

- [ ] Script 33 executed successfully in Supabase
- [ ] Table editor shows 45 ranks
- [ ] API endpoint returns 200 status
- [ ] API returns array with id, rank_name, level
- [ ] Pest control form rank dropdown populates
- [ ] User creation form rank dropdown populates
- [ ] User edit form rank dropdown populates
- [ ] Can select and submit a rank
- [ ] Selected rank saves correctly to database

## Next Steps

After populating ranks:

1. **Test Pest Control Form**
   - Navigate to: `http://localhost:3000/dashboard/pest-control/create`
   - Verify all dropdowns populate:
     - Departments ✓
     - Ranks ✓ (now with 45 positions)
     - Locations ✓
     - Service Types ✓
     - Clients ✓

2. **Test User Management**
   - Create new user with rank selection
   - Edit existing user and change rank
   - Verify rank displays correctly in user profile

3. **Verify Permissions**
   - Different ranks may have different permissions
   - Test role-based access control if implemented

## Related Files

### SQL Scripts
- `scripts/02-create-lookup-tables.sql` - Creates ranks table
- `scripts/33-populate-ranks-cocobod.sql` - Populates 45 COCOBOD ranks
- `scripts/19-populate-ranks.sql` - Old script (4 basic ranks)

### API Routes
- `app/api/lookup/ranks/route.ts` - Public ranks endpoint
- `app/api/admin/lookup/ranks/route.ts` - Admin ranks management

### Components
- `components/requests/pest-control-form.tsx` - Main form using ranks
- `app/dashboard/admin/users/create/page.tsx` - User creation
- `app/dashboard/admin/users/[id]/edit/page.tsx` - User editing

## Support

If you encounter issues:

1. Check terminal output for API errors
2. Check browser console for frontend errors
3. Verify Supabase connection in dashboard
4. Test API endpoints directly in browser
5. Check RLS policies in Supabase

---

**Last Updated:** October 29, 2025
**Version:** 1.0
**Status:** Ready for production
