# Regional Marketing Request Claiming System - Implementation Complete

## ✅ Files Created

### 1. Database Migration
**Location:** `prisma/migrations/20251104_regional_marketing_claims/migration.sql`

**What it does:**
- Adds claim fields to pest_requests, meeting_requests, card_requests tables:
  - `claimed_by` (UUID) - Who claimed the request
  - `claimed_at` (TIMESTAMPTZ) - When it was claimed
  - `claim_expires_at` (TIMESTAMPTZ) - When the claim expires (2 hours)
  - `claimed_by_name` (TEXT) - Display name of claimer
- Creates indexes for performance
- Creates `release_expired_claims()` function to auto-release expired claims
- Creates `can_claim_request()` helper function
- Updates RLS policies for regional marketing claim-based access
- Includes rollback scripts if needed

**Action Required:** Run this SQL script in your Supabase SQL Editor

### 2. API Endpoints

#### Claim Endpoint
**Location:** `app/api/requests/[id]/claim/route.ts`

**Features:**
- POST endpoint to claim a request
- Validates user is regional-marketing role
- Checks if request is from same location
- Prevents double-claiming
- Auto-extends claim if already claimed by current user
- Sets 2-hour expiration
- Returns claim details

#### Release Endpoint
**Location:** `app/api/requests/[id]/release/route.ts`

**Features:**
- POST endpoint to release a claim
- Validates user owns the claim (or is admin/HOD)
- Clears all claim fields
- Returns success message

#### Claim Status Endpoint
**Location:** `app/api/requests/[id]/claim-status/route.ts`

**Features:**
- GET endpoint to check claim status
- Auto-releases expired claims first
- Returns detailed claim information:
  - Whether claimed
  - Who claimed it
  - Minutes remaining
  - Whether current user can edit
- Used for real-time status checks

### 3. UI Components

#### ClaimButton
**Location:** `components/requests/ClaimButton.tsx`

**Features:**
- Shows "Claim Request" button when unclaimed
- Shows "Release Claim" button when claimed by current user
- Hides when claimed by someone else
- Loading states with spinners
- Toast notifications for success/error
- Callback for parent component updates

#### RequestLockBadge
**Location:** `components/requests/RequestLockBadge.tsx`

**Features:**
- Shows "Available" badge when unclaimed (gray)
- Shows "Claimed by You" badge when user has claim (green)
- Shows "Claimed by [Name]" badge when locked by others (red)
- Displays minutes remaining
- Compact design for table rows

#### RequestLockAlert
**Location:** `components/requests/RequestLockAlert.tsx`

**Features:**
- Shows success alert when user has claim (green)
- Shows warning alert when locked by someone else (red)
- Displays claimer name and expiration time
- Auto-renew reminder when claim is expiring soon
- Prominent display at top of forms

### 4. Utility Functions
**Location:** `lib/utils/request-claims.ts`

**Functions:**
- `getClaimStatus()` - Fetch claim status from API
- `claimRequest()` - Claim a request
- `releaseRequest()` - Release a claim
- `canEditRequest()` - Check if user can edit based on claim
- `formatClaimExpiration()` - Format time remaining as readable string
- `isClaimExpiringSoon()` - Check if claim expires in <30 minutes
- `setupClaimStatusRefresh()` - Auto-refresh status at intervals
- `extendClaimIfNeeded()` - Auto-extend claim when user is working

## 📝 Next Steps: Integration

### Step 1: Run Database Migration
\`\`\`sql
-- Open Supabase SQL Editor and run:
-- prisma/migrations/20251104_regional_marketing_claims/migration.sql
\`\`\`

### Step 2: Update Request List Pages

You need to update these pages to show claim status and buttons:
- `app/dashboard/pest-requests/page.tsx`
- `app/dashboard/meeting-requests/page.tsx`
- `app/dashboard/card-requests/page.tsx`

**Add to the table:**
\`\`\`typescript
import { RequestLockBadge } from "@/components/requests/RequestLockBadge";
import { ClaimButton } from "@/components/requests/ClaimButton";

// In your fetch, include claim fields:
const { data: requests } = await supabase
  .from("pest_requests")
  .select("*, claimed_by, claimed_at, claim_expires_at, claimed_by_name")
  // ... rest of query

// In your table columns, add:
{
  header: "Status",
  cell: ({ row }) => (
    <RequestLockBadge
      isClaimed={!!row.claimed_by}
      isClaimedByCurrentUser={row.claimed_by === currentUserId}
      claimedByName={row.claimed_by_name}
      minutesRemaining={calculateMinutesRemaining(row.claim_expires_at)}
    />
  ),
},
{
  header: "Action",
  cell: ({ row }) => (
    <ClaimButton
      requestId={row.id}
      requestType="pest"
      isClaimed={!!row.claimed_by}
      isClaimedByCurrentUser={row.claimed_by === currentUserId}
      onClaimChange={() => fetchRequests()}
    />
  ),
}
\`\`\`

### Step 3: Update Request Detail/Edit Pages

Update these pages to show lock alerts and disable editing:
- `app/dashboard/pest-requests/[id]/page.tsx`
- `app/dashboard/meeting-requests/[id]/page.tsx`
- `app/dashboard/card-requests/[id]/page.tsx`

**Add at the top:**
\`\`\`typescript
import { RequestLockAlert } from "@/components/requests/RequestLockAlert";
import { ClaimButton } from "@/components/requests/ClaimButton";
import { getClaimStatus } from "@/lib/utils/request-claims";

// In your component:
const [claimStatus, setClaimStatus] = useState<ClaimStatus | null>(null);

useEffect(() => {
  const cleanup = setupClaimStatusRefresh(
    requestId,
    "pest", // or "meeting" or "card"
    setClaimStatus,
    60000 // Refresh every minute
  );
  return cleanup;
}, [requestId]);

// In your JSX, before the form:
<RequestLockAlert
  isClaimed={claimStatus?.is_claimed || false}
  isClaimedByCurrentUser={claimStatus?.claimed_by_current_user || false}
  claimedByName={claimStatus?.claimed_by_name}
  minutesRemaining={claimStatus?.minutes_remaining}
/>

<ClaimButton
  requestId={requestId}
  requestType="pest"
  isClaimed={claimStatus?.is_claimed || false}
  isClaimedByCurrentUser={claimStatus?.claimed_by_current_user || false}
  onClaimChange={() => {
    // Refresh status
    getClaimStatus(requestId, "pest").then(setClaimStatus);
  }}
/>

// Disable form inputs when locked:
<Input
  disabled={!claimStatus?.can_edit}
  // ... other props
/>
\`\`\`

### Step 4: Update Request Update APIs

Modify these endpoints to validate claims before allowing updates:
- `app/api/pest-requests/[id]/route.ts` (PUT/PATCH)
- `app/api/meeting-requests/[id]/route.ts` (PUT/PATCH)
- `app/api/card-requests/[id]/route.ts` (PUT/PATCH)

**Add validation:**
\`\`\`typescript
// Before updating, check claim:
const { data: request } = await supabase
  .from("pest_requests")
  .select("claimed_by, claim_expires_at")
  .eq("id", params.id)
  .single();

// For regional marketing users, validate claim
if (userProfile.role_name === "regional-marketing") {
  if (!request.claimed_by || request.claimed_by !== user.id) {
    return NextResponse.json(
      { error: "You must claim this request before editing it" },
      { status: 403 }
    );
  }

  if (new Date(request.claim_expires_at) < new Date()) {
    return NextResponse.json(
      { error: "Your claim has expired. Please claim the request again." },
      { status: 403 }
    );
  }

  // Auto-extend claim when saving
  const newExpiration = new Date();
  newExpiration.setHours(newExpiration.getHours() + 2);
  
  // Include in your update:
  await supabase
    .from("pest_requests")
    .update({
      // ... your other updates
      claim_expires_at: newExpiration.toISOString(),
    })
    .eq("id", params.id);
}
\`\`\`

### Step 5: Update Estimate Creation for Regional Marketing

Modify `app/api/pest-control-estimates/route.ts` to auto-set accounts routing:

\`\`\`typescript
// Get user role
const { data: profile } = await supabase
  .from("user_profiles")
  .select("role_name")
  .eq("id", user.id)
  .single();

// Determine target accounts type
const targetAccountsType = profile.role_name === "regional-marketing"
  ? "regional-accounts"
  : "head-office-accounts";

// Include in estimate creation:
await supabase
  .from("pest_control_estimates")
  .insert({
    // ... other fields
    target_accounts_type: targetAccountsType,
  });
\`\`\`

### Step 6: Update Navigation Menu

Modify `components/dashboard-layout.tsx` to hide flights/hotels for regional marketing:

\`\`\`typescript
// Get user role
const shouldShowFlightsHotels = userRole !== "regional-marketing";

// Filter menu items:
const menuItems = allMenuItems.filter(item => {
  if (!shouldShowFlightsHotels && 
      (item.href.includes("/flights") || item.href.includes("/hotels"))) {
    return false;
  }
  return true;
});
\`\`\`

### Step 7: Create "My Work" Page (Optional but Recommended)

Create `app/dashboard/my-work/page.tsx` to show regional staff's claimed requests:

\`\`\`typescript
// Fetch all requests claimed by current user
const { data: pestRequests } = await supabase
  .from("pest_requests")
  .select("*")
  .eq("claimed_by", user.id)
  .eq("location_id", userProfile.location_id);

// Similar for meeting_requests and card_requests
// Show in a unified view with tabs or sections
\`\`\`

## 🧪 Testing Checklist

### Database Testing
- [ ] Run migration SQL successfully
- [ ] Verify claim columns exist in all 3 tables
- [ ] Test `release_expired_claims()` function manually
- [ ] Test `can_claim_request()` function with sample data

### API Testing (Use Postman or Thunder Client)
- [ ] POST /api/requests/{id}/claim - Claim unclaimed request
- [ ] POST /api/requests/{id}/claim - Try to claim already-claimed request (should fail)
- [ ] POST /api/requests/{id}/claim - Claim your own request (should extend)
- [ ] GET /api/requests/{id}/claim-status - Check status of unclaimed request
- [ ] GET /api/requests/{id}/claim-status - Check status of claimed request
- [ ] POST /api/requests/{id}/release - Release your own claim
- [ ] POST /api/requests/{id}/release - Try to release someone else's claim (should fail)

### UI Testing
- [ ] ClaimButton appears on request list pages
- [ ] Clicking "Claim Request" shows success toast
- [ ] Badge shows "Claimed by You" after claiming
- [ ] Badge shows minutes remaining
- [ ] "Release Claim" button appears after claiming
- [ ] RequestLockAlert shows at top of detail pages
- [ ] Form inputs are disabled when request is locked by someone else
- [ ] Status refreshes automatically every minute

### Concurrent Access Testing
- [ ] User A claims request
- [ ] User B cannot edit same request (form disabled)
- [ ] User B sees "Claimed by User A" badge
- [ ] After 2 hours, claim expires and User B can claim
- [ ] User A's edits auto-extend the claim

### Regional Marketing Workflow Testing
- [ ] Regional marketing user can see requests from their location only
- [ ] Must claim request before editing
- [ ] Flights and hotels menu items are hidden
- [ ] Estimates route to regional-accounts (check target_accounts_type)
- [ ] Multiple regional staff cannot edit same request simultaneously

## 🚨 Important Notes

1. **Claim Expiration:** Claims expire after 2 hours. If a user leaves a request open but inactive, it auto-releases.

2. **Auto-Extension:** When a user with an active claim saves changes, the claim is automatically extended by 2 hours.

3. **Location-Based Access:** Regional marketing users can only claim requests from their own location.

4. **Admin Override:** Admins, directors, HODs, and regional-HODs can release any claim, even if owned by someone else.

5. **RLS Policies:** The migration includes RLS policies that enforce claim-based access at the database level. Even if someone bypasses the UI, they cannot edit locked requests.

6. **Cron Job:** If you have Supabase Pro+, uncomment the pg_cron section in the migration to auto-release expired claims every hour. Otherwise, claims are released when the claim-status endpoint is called.

## 🔄 Migration Rollback

If you need to rollback the changes, run the commented rollback section at the bottom of the migration SQL file. This will:
- Drop all RLS policies
- Drop helper functions
- Drop indexes
- Drop claim columns from all tables

## 📚 Additional Resources

- See `REGIONAL_MARKETING_MODULE_GUIDE.md` for comprehensive architecture
- See individual component files for detailed prop documentation
- See `lib/utils/request-claims.ts` for utility function usage examples

## ✨ Features Summary

**For Regional Marketing Staff:**
- ✅ Claim requests to work on them
- ✅ Auto-extend claims when actively working
- ✅ See who else has claimed requests
- ✅ Cannot double-edit same request
- ✅ Claims auto-expire after 2 hours of inactivity
- ✅ Location-based filtering (only see your location's requests)
- ✅ All estimates route to regional accounts automatically

**For Head Office Marketing:**
- ✅ Continues using assignment system (not affected by claims)
- ✅ Has access to flights and hotels
- ✅ Can see all locations

**For Admins/HODs:**
- ✅ Can release any claim
- ✅ Can edit any request regardless of claim status
- ✅ Full visibility and override capabilities

## 🎯 Next Implementation Priority

1. **Immediate:** Run database migration
2. **High Priority:** Update request list pages with badges and claim buttons
3. **High Priority:** Update request detail pages with alerts and claim validation
4. **Medium Priority:** Update API endpoints to validate claims before updates
5. **Medium Priority:** Update navigation menu to hide flights/hotels
6. **Low Priority:** Create "My Work" page for quick access to claimed requests

Let me know when you're ready to proceed with the integration!
