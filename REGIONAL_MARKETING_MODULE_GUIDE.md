# Regional Marketing Module Implementation Guide

## Date: November 4, 2025
## Status: 🚧 IN PROGRESS

---

## Requirements Overview

### Key Differences: Regional Marketing vs Head Office Marketing

| Feature | Head Office Marketing | Regional Marketing |
|---------|----------------------|-------------------|
| **Task Assignment** | ✅ HOD assigns tasks to team | ❌ No assignment system |
| **Flight Requests** | ✅ Can create/manage | ❌ Not accessible |
| **Hotel Bookings** | ✅ Can create/manage | ❌ Not accessible |
| **Meeting Requests** | ✅ Full access | ✅ Full access |
| **Card Requests** | ✅ Full access | ✅ Full access |
| **Pest Control Requests** | ✅ Full access | ✅ Full access |
| **Estimates** | ✅ Full access | ✅ Full access |
| **Request Locking** | ❌ Not needed (assigned) | ✅ Required (claim system) |
| **Accounts Routing** | → Head Office Accounts | → Regional Accounts |
| **Filtering** | Location-based | Location-based only |
| **User Profiles** | Used for assignment | ❌ Not used |

---

## Regional Marketing Workflow

### 1. Request Claiming System (No Assignment)

**Problem:** Without HOD assignment, multiple regional staff could work on the same request.

**Solution:** Implement request locking/claiming mechanism

\`\`\`typescript
// When a regional marketing staff opens a request to work on it:
1. Check if request is already claimed
2. If not claimed, allow "Claim Request" button
3. Once claimed:
   - Lock request to that staff member
   - Other staff see "Being worked on by [Name]"
   - Only the claiming staff can edit/update
4. When estimate completed, release lock
\`\`\`

### 2. Accounts Routing

**Regional Marketing Estimates → Regional Accounts Only**

\`\`\`sql
-- All estimates from regional marketing should have:
target_accounts_type = 'regional-accounts'
location_id = [regional_marketing_user.location_id]
\`\`\`

**Head Office Marketing Estimates → Head Office Accounts**

\`\`\`sql
-- All estimates from head office marketing should have:
target_accounts_type = 'head-office-accounts'
\`\`\`

---

## Database Schema Updates

### 1. Add Request Locking Fields

\`\`\`sql
-- For pest_requests table
ALTER TABLE pest_requests ADD COLUMN IF NOT EXISTS claimed_by UUID REFERENCES user_profiles(id);
ALTER TABLE pest_requests ADD COLUMN IF NOT EXISTS claimed_at TIMESTAMPTZ;
ALTER TABLE pest_requests ADD COLUMN IF NOT EXISTS claim_expires_at TIMESTAMPTZ;

-- For meeting_requests table
ALTER TABLE meeting_requests ADD COLUMN IF NOT EXISTS claimed_by UUID REFERENCES user_profiles(id);
ALTER TABLE meeting_requests ADD COLUMN IF NOT EXISTS claimed_at TIMESTAMPTZ;
ALTER TABLE meeting_requests ADD COLUMN IF NOT EXISTS claim_expires_at TIMESTAMPTZ;

-- For card_requests table
ALTER TABLE card_requests ADD COLUMN IF NOT EXISTS claimed_by UUID REFERENCES user_profiles(id);
ALTER TABLE card_requests ADD COLUMN IF NOT EXISTS claimed_at TIMESTAMPTZ;
ALTER TABLE card_requests ADD COLUMN IF NOT EXISTS claim_expires_at TIMESTAMPTZ;

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_pest_requests_claimed_by ON pest_requests(claimed_by);
CREATE INDEX IF NOT EXISTS idx_meeting_requests_claimed_by ON meeting_requests(claimed_by);
CREATE INDEX IF NOT EXISTS idx_card_requests_claimed_by ON card_requests(claimed_by);
\`\`\`

### 2. Claim Expiration Logic

\`\`\`typescript
// Claims auto-expire after 2 hours of inactivity
const CLAIM_DURATION = 2 * 60 * 60 * 1000; // 2 hours in milliseconds

// When claiming:
claim_expires_at = NOW() + INTERVAL '2 hours'

// Auto-release expired claims via cron job or on-query check
\`\`\`

---

## API Endpoints to Create/Modify

### 1. Claim Request Endpoint

\`\`\`typescript
// POST /api/requests/[id]/claim
{
  "request_type": "pest_request" | "meeting_request" | "card_request",
  "request_id": "uuid"
}

// Response:
{
  "success": true,
  "claimed_by": "user_id",
  "claimed_at": "timestamp",
  "claim_expires_at": "timestamp"
}
\`\`\`

### 2. Release Request Endpoint

\`\`\`typescript
// POST /api/requests/[id]/release
{
  "request_type": "pest_request" | "meeting_request" | "card_request",
  "request_id": "uuid"
}

// Response:
{
  "success": true,
  "message": "Request released successfully"
}
\`\`\`

### 3. Check Claim Status Endpoint

\`\`\`typescript
// GET /api/requests/[id]/claim-status?type=pest_request
// Response:
{
  "is_claimed": true,
  "claimed_by": {
    "id": "uuid",
    "name": "John Doe",
    "email": "john@example.com"
  },
  "claimed_at": "timestamp",
  "claim_expires_at": "timestamp",
  "can_claim": false, // if already claimed by someone else
  "can_work": true // if claimed by current user or not claimed
}
\`\`\`

---

## UI Components Changes

### 1. Regional Marketing Dashboard

**Remove:**
- ❌ Flight Requests card
- ❌ Hotel Bookings card
- ❌ "Assignments" section

**Keep:**
- ✅ Pest Control Requests
- ✅ Meeting Requests
- ✅ Card Requests
- ✅ Estimates

### 2. Request List Pages

**Add Claim Buttons:**

\`\`\`tsx
// For regional-marketing role only
{userRole === 'regional-marketing' && !request.claimed_by && (
  <Button onClick={() => claimRequest(request.id)}>
    <Lock className="h-4 w-4 mr-2" />
    Claim Request
  </Button>
)}

{request.claimed_by && request.claimed_by !== currentUserId && (
  <Badge variant="destructive">
    <Lock className="h-3 w-3 mr-1" />
    Being worked on by {request.claimed_by_name}
  </Badge>
)}

{request.claimed_by === currentUserId && (
  <Button variant="outline" onClick={() => releaseRequest(request.id)}>
    <Unlock className="h-4 w-4 mr-2" />
    Release Request
  </Button>
)}
\`\`\`

### 3. Request View/Edit Pages

**Add Lock Status:**

\`\`\`tsx
// At the top of the page
{request.claimed_by && request.claimed_by !== currentUserId && (
  <Alert variant="destructive">
    <AlertCircle className="h-4 w-4" />
    <AlertTitle>Request Locked</AlertTitle>
    <AlertDescription>
      This request is currently being worked on by {request.claimed_by_name}.
      You cannot make changes until it's released.
    </AlertDescription>
  </Alert>
)}

// Disable form inputs if claimed by someone else
<Input 
  disabled={request.claimed_by && request.claimed_by !== currentUserId}
  // ... other props
/>
\`\`\`

---

## Navigation Menu Updates

### Regional Marketing Menu

\`\`\`typescript
const regionalMarketingMenu = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard
  },
  {
    title: "Pest Control Requests",
    href: "/dashboard/pest-requests",
    icon: Bug
  },
  {
    title: "Meeting Requests",
    href: "/dashboard/meeting-requests",
    icon: Calendar
  },
  {
    title: "Card Requests",
    href: "/dashboard/card-requests",
    icon: CreditCard
  },
  {
    title: "Estimates",
    href: "/dashboard/estimates",
    icon: FileText
  },
  {
    title: "My Work",
    href: "/dashboard/my-work", // Shows only their claimed requests
    icon: Briefcase
  }
  // NO Flight Requests
  // NO Hotel Bookings
  // NO Assignments
]
\`\`\`

---

## Estimate Routing Logic

### Automatic Accounts Type Assignment

\`\`\`typescript
// In estimate creation/update
async function saveEstimate(estimateData) {
  const userRole = await getUserRole();
  const userLocation = await getUserLocation();
  
  let targetAccountsType;
  
  if (userRole === 'regional-marketing' || userRole === 'regional-hod') {
    // Regional marketing estimates go to regional accounts
    targetAccountsType = 'regional-accounts';
  } else if (userRole === 'marketing-head-office' || userRole === 'marketing-head') {
    // Head office marketing estimates go to head office accounts
    targetAccountsType = 'head-office-accounts';
  }
  
  const estimate = {
    ...estimateData,
    target_accounts_type: targetAccountsType,
    location_id: userLocation.id,
    prepared_by: currentUserId
  };
  
  // Save estimate
  await supabase.from('estimates_table').insert(estimate);
}
\`\`\`

---

## Implementation Steps

### Phase 1: Database Setup ✅ PENDING
- [ ] Add claim fields to request tables
- [ ] Add indexes for performance
- [ ] Create claim expiration function

### Phase 2: API Endpoints ✅ PENDING
- [ ] Create `/api/requests/[id]/claim`
- [ ] Create `/api/requests/[id]/release`
- [ ] Create `/api/requests/[id]/claim-status`
- [ ] Update request APIs to include claim info
- [ ] Add claim validation to update endpoints

### Phase 3: UI Components ✅ PENDING
- [ ] Create ClaimButton component
- [ ] Create RequestLockBadge component
- [ ] Create RequestLockAlert component
- [ ] Update request list pages
- [ ] Update request view/edit pages

### Phase 4: Navigation ✅ PENDING
- [ ] Update sidebar for regional-marketing role
- [ ] Remove flight/hotel links for regional staff
- [ ] Add "My Work" page for claimed requests

### Phase 5: Estimate Routing ✅ PENDING
- [ ] Add auto-detection of user role in estimate creation
- [ ] Set target_accounts_type based on role
- [ ] Update pending estimates filter for regional accounts

### Phase 6: Testing ✅ PENDING
- [ ] Test claim/release functionality
- [ ] Test concurrent access prevention
- [ ] Test claim expiration
- [ ] Test estimate routing
- [ ] Test regional accounts invoice generation

---

## Files to Create

1. `app/api/requests/[id]/claim/route.ts` - Claim request endpoint
2. `app/api/requests/[id]/release/route.ts` - Release request endpoint
3. `app/api/requests/[id]/claim-status/route.ts` - Check claim status
4. `components/requests/ClaimButton.tsx` - Claim/release button component
5. `components/requests/RequestLockBadge.tsx` - Lock status badge
6. `components/requests/RequestLockAlert.tsx` - Lock status alert
7. `app/dashboard/my-work/page.tsx` - Regional staff's claimed requests page
8. `lib/utils/request-claims.ts` - Helper functions for claim logic

---

## Files to Modify

1. `app/api/pest-requests/route.ts` - Add claim info to response
2. `app/api/meeting-requests/route.ts` - Add claim info to response
3. `app/api/card-requests/route.ts` - Add claim info to response
4. `app/api/pest-requests/[id]/route.ts` - Validate claim before updates
5. `app/api/meeting-requests/[id]/route.ts` - Validate claim before updates
6. `app/api/card-requests/[id]/route.ts` - Validate claim before updates
7. `app/api/pest-control-estimates/route.ts` - Auto-set target_accounts_type
8. `components/dashboard-layout.tsx` - Update menu based on role
9. `app/dashboard/pest-requests/page.tsx` - Add claim buttons
10. `app/dashboard/meeting-requests/page.tsx` - Add claim buttons
11. `app/dashboard/card-requests/page.tsx` - Add claim buttons
12. `app/dashboard/pest-requests/[id]/page.tsx` - Add lock status
13. `app/dashboard/meeting-requests/[id]/page.tsx` - Add lock status
14. `app/dashboard/card-requests/[id]/page.tsx` - Add lock status

---

## Testing Scenarios

### Scenario 1: Regional Staff Claims Request
1. Regional marketing staff A logs in
2. Views pest control requests list
3. Sees unclaimed request
4. Clicks "Claim Request"
5. Request is now locked to staff A
6. Staff A can edit/work on request

### Scenario 2: Another Staff Tries to Access Claimed Request
1. Regional marketing staff B logs in
2. Views same pest control request
3. Sees "Being worked on by Staff A" badge
4. Cannot claim or edit the request
5. Can only view the request details

### Scenario 3: Claim Expiration
1. Staff A claims request at 10:00 AM
2. Gets distracted, doesn't work on it
3. At 12:00 PM (2 hours later), claim expires
4. Staff B can now claim the request
5. System shows "Claim expired" notification to Staff A

### Scenario 4: Estimate Routing
1. Regional marketing staff creates estimate
2. Adds JCR number
3. Marks as ready for accounts
4. Estimate automatically routed to regional accounts
5. Regional accounts staff sees it in pending estimates
6. Head office accounts staff does NOT see it

### Scenario 5: Release Request
1. Staff A finishes working on request
2. Creates estimate successfully
3. Clicks "Release Request" button
4. Request becomes available for others
5. Request shows in "Available Requests" list

---

## Security Considerations

### 1. Claim Validation
- Only regional-marketing role can claim requests
- Cannot claim if already claimed by someone else (unless expired)
- Cannot release someone else's claim (unless admin/hod)

### 2. Update Validation
\`\`\`typescript
// Before allowing any request update:
async function validateCanUpdate(requestId, userId, userRole) {
  const request = await getRequest(requestId);
  
  // Head office marketing: no claims needed (assigned system)
  if (userRole === 'marketing-head-office') {
    return request.assigned_to === userId;
  }
  
  // Regional marketing: must have claimed the request
  if (userRole === 'regional-marketing') {
    if (!request.claimed_by) {
      throw new Error('Request must be claimed before editing');
    }
    if (request.claimed_by !== userId) {
      throw new Error('Request is claimed by another user');
    }
    if (isClaimExpired(request.claim_expires_at)) {
      throw new Error('Your claim has expired. Please claim again.');
    }
    return true;
  }
  
  return false;
}
\`\`\`

### 3. RLS Policies
\`\`\`sql
-- Regional marketing can only see requests from their location
CREATE POLICY "regional_marketing_select_own_location" ON pest_requests
  FOR SELECT
  USING (
    location_id IN (
      SELECT location_id FROM user_profiles 
      WHERE id = auth.uid() 
      AND role_name = 'regional-marketing'
    )
  );

-- Can only update if claimed by them
CREATE POLICY "regional_marketing_update_own_claims" ON pest_requests
  FOR UPDATE
  USING (
    claimed_by = auth.uid() 
    AND claim_expires_at > NOW()
  );
\`\`\`

---

## Summary

### Key Changes for Regional Marketing:

1. **NO User Profiles for Assignment** - Location-based filtering only
2. **NO Flights & Hotels** - Removed from their menu and access
3. **Request Claiming System** - Must claim before working (prevents double entries)
4. **Auto-Claim Expiration** - 2-hour timeout releases stale claims
5. **Automatic Accounts Routing** - All estimates go to regional accounts
6. **Location-Based Access** - Only see requests from their location
7. **"My Work" Page** - Shows their claimed requests only

### Benefits:

- ✅ Prevents double data entry
- ✅ Clear ownership of who's working on what
- ✅ Automatic routing to correct accounts team
- ✅ Simple workflow (no assignment overhead)
- ✅ Fair distribution (first to claim gets it)
- ✅ Auto-recovery from abandoned work (expiration)

---

*Implementation to begin immediately.*
