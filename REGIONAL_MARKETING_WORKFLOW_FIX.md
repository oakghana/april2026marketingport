# Regional Marketing Workflow Fix - 5 November 2025

## Overview
Fixed pest request workflow and access control for regional marketing module to ensure proper separation between head office and regional operations.

## Issues Fixed

### 1. ❌ Incorrect Action Buttons
**Problem:** Regional marketing staff were seeing "Claim Request" button, which is a head office workflow feature.

**Solution:** 
- Removed "Claim Request" button for regional marketing
- Regional staff now only see "Generate Estimate" action
- No assignment required at regional level - staff can directly generate estimates

### 2. ❌ Incorrect Access Control
**Problem:** Regional marketing could potentially see requests from head office or other regions.

**Solution:**
- Strict location filtering: Regional staff ONLY see requests from their specific location
- Explicitly exclude head office requests from regional view
- Added double-layer filtering: positive filter (their location) + negative filter (exclude head office)

### 3. ❌ Claim Status Column Visible
**Problem:** Regional marketing saw "Claim Status" column despite not using the claim system.

**Solution:**
- Hide "Claim Status" column for regional marketing
- Column only visible for head office staff who use the claim/assignment workflow

## Changes Made

### Frontend: `app/dashboard/pest-requests/page.tsx`

#### 1. Removed Claim Button for Regional Marketing
\`\`\`tsx
// OLD: Regional marketing saw claim button
{isRegionalMarketing && (
  <ClaimButton ... />
)}

// NEW: Only head office sees claim button
{isHeadOfficeStaff && !isRegionalMarketing && (
  <ClaimButton ... />
)}
\`\`\`

#### 2. Split Generate Estimate Logic
\`\`\`tsx
// Regional marketing: No assignment required
{isRegionalMarketing && canGenerateEstimate && (
  <Button ... onClick={() => handleGenerateEstimateClick(request)}>
    Generate Estimate
  </Button>
)}

// Head office: Requires assignment first
{!isRegionalMarketing && canGenerateEstimate && 
  (request.status === "approved" || request.status === "assigned") && (
  <Button ... onClick={() => handleGenerateEstimateClick(request)}>
    Generate Estimate
  </Button>
)}
\`\`\`

#### 3. Hide Claim Status Column
\`\`\`tsx
// OLD: Column visible for regional
{isRegionalMarketing && <TableHead>CLAIM STATUS</TableHead>}

// NEW: Column only for head office
{isHeadOfficeStaff && !isRegionalMarketing && <TableHead>CLAIM STATUS</TableHead>}
\`\`\`

### Backend: `app/api/pest-requests/route.ts`

#### 1. Enhanced Location Detection
\`\`\`typescript
let userLocationType: string | null = null

// Capture location type for stricter filtering
userLocationType = (userProfile.locations as any)?.type || ""
isRegionalMarketing = roleName.includes("regional-marketing") && !isHeadOffice
\`\`\`

#### 2. Strict Location Filtering
\`\`\`typescript
// CRITICAL: Regional marketing MUST ONLY see their specific location
if (isRegionalMarketing && userLocationId) {
  // Positive filter: Match their location
  query = query.eq("location_id", userLocationId)
  
  // Negative filter: Explicitly exclude head office
  const { data: headOfficeLocations } = await supabase
    .from("locations")
    .select("id")
    .eq("type", "head-office")
  
  if (headOfficeLocations && headOfficeLocations.length > 0) {
    const headOfficeIds = headOfficeLocations.map(loc => loc.id)
    query = query.not("location_id", "in", `(${headOfficeIds.join(",")})`)
  }
}
\`\`\`

#### 3. Added Debug Logging
\`\`\`typescript
console.log("[v0] User access:", {
  userId: authUser.id,
  roleName,
  userLocationId,
  userLocationType,
  isRegionalMarketing,
  isHeadOffice
})
\`\`\`

## Workflow Rules (As Implemented)

### Regional Marketing
✅ See ONLY their location's requests  
✅ Cannot see head office requests  
✅ Cannot see other regional locations  
✅ No "Claim Request" button  
✅ No "Claim Status" column  
✅ Direct "Generate Estimate" action (no assignment required)  
✅ Can work on any request from their location immediately  

### Head Office Marketing
✅ See ALL requests (all locations)  
✅ "Claim Request" button visible  
✅ "Claim Status" column visible  
✅ Must assign requests before working on them  
✅ "Generate Estimate" only after assignment/approval  

## Testing Checklist

### Regional Marketing User
- [ ] Login as regional marketing user
- [ ] Verify ONLY seeing requests from your region
- [ ] Verify NOT seeing head office requests
- [ ] Verify "Claim Request" button is hidden
- [ ] Verify "Claim Status" column is hidden
- [ ] Verify "Generate Estimate" button is visible
- [ ] Click "Generate Estimate" and verify it works without assignment

### Head Office Marketing User
- [ ] Login as head office marketing user
- [ ] Verify seeing requests from ALL locations
- [ ] Verify "Claim Request" button is visible
- [ ] Verify "Claim Status" column is visible
- [ ] Verify can claim and assign requests
- [ ] Verify "Generate Estimate" appears after assignment

## Database Requirements
No database changes required - uses existing schema and RLS policies.

## Related Files
- `app/dashboard/pest-requests/page.tsx` - UI logic and action buttons
- `app/api/pest-requests/route.ts` - API filtering and access control
- `components/requests/ClaimButton.tsx` - Claim button component (unchanged)
- `components/requests/RequestLockBadge.tsx` - Lock badge component (unchanged)

## Notes
- This fix ensures proper separation of concerns between regional and head office operations
- Regional staff have a simplified workflow without claims/assignments
- Head office maintains full control and assignment capabilities
- Location-based filtering is enforced at both UI and API levels for security
