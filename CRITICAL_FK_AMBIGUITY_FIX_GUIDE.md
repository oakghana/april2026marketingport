# CRITICAL: Foreign Key Ambiguity Fix Guide

## Problem
Multiple API routes are failing with "Profile not found" errors because they use `!inner` joins without explicit foreign key names. When `user_profiles` table has multiple foreign keys to the same table (like `locations`), Supabase cannot determine which relationship to use.

## Root Cause
\`\`\`typescript
// ❌ FAILS - Ambiguous relationship
.select("roles!inner(name), locations!inner(type)")

// ✅ WORKS - Explicit FK name
.select("roles!user_profiles_role_id_fkey!inner(name), locations!user_profiles_location_id_fkey!inner(type)")
\`\`\`

## Quick Fix for Critical Routes

### Already Fixed ✅
1. `app/api/marketing/team-members/route.ts` - Fixed with explicit FK
2. `app/api/pest-requests/[id]/claim/route.ts` - Fixed with explicit FK

### Still Need Fixing (Critical for Assignment Operations) 🔴

The following routes need **immediate** fixing as they're blocking core functionality:

1. **All `pest-requests` routes** with `!inner` joins:
   - `app/api/pest-requests/route.ts` (line 26, 207)
   - `app/api/pest-requests/[id]/unlock/route.ts` (line 35, 169)

2. **Meeting/Card requests routes**:
   - `app/api/meeting-requests/[id]/route.ts` (line 27, 102, 259)
   - `app/api/card-requests/[id]/route.ts` (line 28, 108, 195)
   - `app/api/meeting-requests/route.ts` (line 35, 130)
   - `app/api/card-requests/route.ts` (line 43, 86)

3. **Estimates routes**:
   - `app/api/pest-control-estimates/route.ts` (line 23, 194-195)
   - `app/api/pest-control-estimates/[id]/route.ts` (line 96-97)

4. **Invoices routes**:
   - `app/api/invoices/route.ts` (line 21, 154)
   - `app/api/invoices/pending-estimates/route.ts` (line 21)

5. **Reports routes**: (Lower priority)
   - All routes in `app/api/reports/*/route.ts`

## Find & Replace Pattern

### For `roles` relationship:
\`\`\`typescript
// Find
roles!inner(

// Replace with
roles!user_profiles_role_id_fkey!inner(
\`\`\`

### For `locations` relationship on user_profiles:
\`\`\`typescript
// Find  
locations!inner(

// Replace with
locations!user_profiles_location_id_fkey!inner(
\`\`\`

## Automated Fix Script

Run this PowerShell script to fix all occurrences:

\`\`\`powershell
# Fix roles FK
Get-ChildItem -Path "app/api" -Filter "*.ts" -Recurse | ForEach-Object {
    $content = Get-Content $_.FullName -Raw
    $updated = $content -replace 'roles!inner\(', 'roles!user_profiles_role_id_fkey!inner('
    if ($content -ne $updated) {
        Set-Content $_.FullName -Value $updated -NoNewline
        Write-Host "Fixed roles FK in: $($_.FullName)"
    }
}

# Fix locations FK (only on user_profiles)
Get-ChildItem -Path "app/api" -Filter "*.ts" -Recurse | ForEach-Object {
    $content = Get-Content $_.FullName -Raw
    # Only replace locations!inner when it follows user profile context
    $updated = $content -replace '(user_profiles.*?)locations!inner\(', '$1locations!user_profiles_location_id_fkey!inner('
    if ($content -ne $updated) {
        Set-Content $_.FullName -Value $updated -NoNewline
        Write-Host "Fixed locations FK in: $($_.FullName)"
    }
}
\`\`\`

## Testing After Fix

1. Test assignment operations in pest requests
2. Test claim/release functionality
3. Test estimate generation
4. Test invoice creation
5. Verify team member dropdown loads correctly

## Why This Happened

The `user_profiles` table has multiple foreign keys pointing to `locations`:
- `location_id` (user's primary location)
- `marketing_manager_id` (references users at head office)
- `regional_manager_id` (references users at head office)

Without explicit FK names, Supabase cannot determine which relationship to traverse.

## Prevention

Always use explicit FK names in Supabase queries when:
1. The table has multiple FKs to the same target table
2. Using `!inner` joins
3. The relationship might be ambiguous

## Status

- [x] Identified root cause
- [x] Fixed critical marketing team-members route
- [x] Fixed pest-requests claim route
- [ ] Fix remaining pest-requests routes
- [ ] Fix meeting/card requests routes
- [ ] Fix estimates routes
- [ ] Fix invoices routes
- [ ] Comprehensive testing

## Priority Order

1. **HIGHEST**: `pest-requests` routes (blocking assignments)
2. **HIGH**: `meeting-requests` and `card-requests` routes
3. **MEDIUM**: `estimates` and `invoices` routes
4. **LOW**: `reports` routes (read-only operations)
