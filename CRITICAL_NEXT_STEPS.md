# CRITICAL NEXT STEPS - Invoice Line Items & Payment Reminders

**Date:** November 5, 2025  
**Status:** TWO CRITICAL ISSUES IDENTIFIED

---

## ISSUE 1: Invoice Line Items Not Populating ⚠️

### Root Cause
The `chemicals_used` JSONB column **does not exist in the database yet**. The API tries to fetch it, but Postgres returns null because the column hasn't been created.

### Evidence
1. **File:** `app/dashboard/invoices/raise/page.tsx` (Line 104-145)
   - `handleEstimateSelection` function expects `estimate.chemicals_used` array
   - Console logs: `"[v0] Chemicals used:", estimate.chemicals_used`
   - Function has fallback: "No chemicals found, adding empty row"

2. **File:** `app/api/pest-control-estimates/route.ts` (Line 65)
   - API queries: `chemicals_used` from `estimates_table`
   - Query succeeds but column doesn't exist → returns null

3. **File:** `FIX_ESTIMATE_SCHEMA_ERRORS.sql` (Line 112)
   - **NOT EXECUTED YET:** `ALTER TABLE estimates_table ADD COLUMN chemicals_used JSONB DEFAULT '[]'::jsonb;`
   - This migration must run before line items can populate

### The Fix
\`\`\`sql
-- Execute in Supabase SQL Editor NOW:
ALTER TABLE estimates_table ADD COLUMN chemicals_used JSONB DEFAULT '[]'::jsonb;
\`\`\`

### Testing After Fix
1. Generate a new estimate with chemicals (or update existing estimate)
2. Go to Invoices → Raise Invoice
3. Select an estimate
4. **Expected:** Line items auto-populate with chemical name, quantity, rate, UOM
5. Check browser console for: `"[v0] Auto-populated line items:"`

---

## ISSUE 2: Payment Reminders - "User profile not found" ⚠️

### Root Cause
The `app/api/invoices/overdue/route.ts` was using explicit FK join names that may not match Supabase schema:
\`\`\`typescript
// OLD (PROBLEMATIC):
roles!user_profiles_role_id_fkey(name, display_name)
locations!user_profiles_location_id_fkey(name, type)
\`\`\`

### Fix Applied (Just Now)
**File:** `app/api/invoices/overdue/route.ts` (Lines 1-32)

Changes:
1. Switched to admin client for better permissions:
   \`\`\`typescript
   const supabase = getSupabaseAdminClient()
   const sessionSupabase = await createClient()
   \`\`\`

2. Simplified FK joins (let Postgres infer names):
   \`\`\`typescript
   roles!inner(name, display_name)
   locations(name, type)
   \`\`\`

3. Added error logging:
   \`\`\`typescript
   console.error("[Overdue API] Profile error:", profileError)
   if (profileError || !userProfile) {
     throw new Error("User profile not found")
   }
   \`\`\`

### Testing Required
1. Login as regional marketing staff
2. Navigate to Payment Reminders page
3. **Expected:** List of overdue invoices appears
4. **Check:** Browser console for any profile errors
5. **Verify:** Regional marketing can see invoices from their location

---

## ISSUE 3: Accounts Module - View JCR Line Items 📋

### User Request
> "enable the accounts module users to see all jcr line items entires"

### Current State
- Accounts staff can see estimates list
- They can generate invoices
- **Missing:** Detailed view of individual estimate line items (chemicals, quantities, rates)

### Proposed Solution
Create an API endpoint to fetch estimate details with chemicals:

**File to Create:** `app/api/pest-control-estimates/[id]/line-items/route.ts`

\`\`\`typescript
import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/admin-client"
import { createClient } from "@/utils/supabase/server"

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const sessionSupabase = await createClient()
    const { data: { user } } = await sessionSupabase.auth.getUser()
    
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const supabase = getSupabaseAdminClient()
    
    // Fetch estimate with chemicals
    const { data: estimate, error } = await supabase
      .from("estimates_table")
      .select("id, estimate_number, jcr_number, chemicals_used, subtotal, total_amount")
      .eq("id", params.id)
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ 
      success: true, 
      estimate,
      lineItems: estimate.chemicals_used || []
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
\`\`\`

---

## EXECUTION PRIORITY

### 1️⃣ IMMEDIATE (Do Now)
Execute SQL migrations in Supabase:

\`\`\`sql
-- RUN THIS IN SUPABASE SQL EDITOR:

-- Script 1: FIX_ESTIMATE_SCHEMA_ERRORS.sql
-- (Copy entire file contents - 744 lines)
-- This adds chemicals_used column + permission functions

-- Script 2: FIX_CHEMICALS_ACCESS_AND_SEED.sql  
-- (Copy entire file contents - 118 lines)
-- This fixes chemicals dropdown

-- Script 3: Reload PostgREST cache
NOTIFY pgrst, 'reload schema';
\`\`\`

**Why Immediate:** Invoice generation is broken without this. Estimates can't store chemical data.

### 2️⃣ HIGH (Test After Migration)
- Test invoice line items population
- Test payment reminders page
- Verify regional marketing workflow end-to-end

### 3️⃣ MEDIUM (Enhancement)
- Create line items detail endpoint for accounts module
- Add UI component to view estimate details in accounts dashboard

---

## VERIFICATION CHECKLIST

After executing SQL migrations:

- [ ] Estimates API returns `chemicals_used` array
- [ ] Generate new estimate → chemicals populate in JSONB
- [ ] Raise invoice → line items auto-fill from estimate
- [ ] Payment reminders page loads without errors
- [ ] Regional marketing sees overdue invoices in their location
- [ ] Accounts staff can view estimate details (after endpoint created)

---

## FILES MODIFIED (Last Session)

### Payment Reminders Fix
- `app/api/invoices/overdue/route.ts` - Switched to admin client, simplified FK joins

### Regional Marketing Access (Already Working)
- `app/api/pest-requests/route.ts` - Fixed role name check (✅ VERIFIED)
- `app/api/card-requests/[id]/route.ts` - Added location-based permissions (✅ COMPLETE)

### Invoice Auto-Population (Waiting for DB Migration)
- `app/dashboard/invoices/raise/page.tsx` - Has `handleEstimateSelection` (⏸️ NEEDS MIGRATION)

---

## COMMIT STATUS

**Last Commit:** `10ac5d6`  
**Message:** "fix: Allow regional marketing access to payment reminders and fix role name check"  
**Branch:** main  
**Status:** Pushed ✅

**Uncommitted Changes:**
- `app/api/invoices/overdue/route.ts` (admin client + simplified FK joins)

---

## NEXT IMMEDIATE ACTION

**STOP CODING. EXECUTE SQL FIRST.**

1. Open Supabase Dashboard → SQL Editor
2. Copy contents of `FIX_ESTIMATE_SCHEMA_ERRORS.sql`
3. Execute
4. Copy contents of `FIX_CHEMICALS_ACCESS_AND_SEED.sql`
5. Execute
6. Run: `NOTIFY pgrst, 'reload schema';`
7. Test invoice generation
8. Then return to code fixes

**The application cannot function properly until the database schema is updated.**
