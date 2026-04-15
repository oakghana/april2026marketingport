# 🧪 Marketing Permission System - Test & Verification Guide

## Quick Test Commands

### Test 1: Verify Database Functions Created
\`\`\`sql
-- Run in Supabase SQL Editor
SELECT routine_name, routine_type 
FROM information_schema.routines 
WHERE routine_schema = 'public' 
  AND routine_name IN ('can_generate_estimate', 'assign_request_to_self')
ORDER BY routine_name;

-- Expected: 2 functions returned
\`\`\`

### Test 2: Verify View Created
\`\`\`sql
-- Run in Supabase SQL Editor
SELECT table_name, table_type
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name = 'hod_approval_history';

-- Expected: 1 view returned
\`\`\`

### Test 3: Test Permission Check Function
\`\`\`sql
-- Replace with real IDs from your database
SELECT * FROM can_generate_estimate(
  1::INTEGER,  -- pest_request_id
  (SELECT id FROM user_profiles LIMIT 1)  -- user_id
);

-- Expected: Returns can_generate, reason, is_module_head, is_assigned
\`\`\`

### Test 4: Check RLS Policies
\`\`\`sql
-- Run in Supabase SQL Editor
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE tablename = 'pest_requests'
  AND policyname LIKE '%Head office%'
ORDER BY policyname;

-- Expected: 2 policies (edit and delete)
\`\`\`

### Test 5: Verify Indexes Created
\`\`\`sql
-- Run in Supabase SQL Editor
SELECT indexname, tablename, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('pest_requests', 'marketing_team_assignments')
  AND indexname LIKE 'idx_%'
ORDER BY tablename, indexname;

-- Expected: Multiple performance indexes
\`\`\`

### Test 6: Check Estimate Columns Added
\`\`\`sql
-- Run in Supabase SQL Editor
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'pest_control_estimates'
  AND column_name IN ('generated_by', 'generated_at', 'is_self_assigned')
ORDER BY column_name;

-- Expected: 3 columns
\`\`\`

---

## Frontend Testing

### Test 7: Profile Loading Speed
1. Open browser DevTools (F12) → Network tab
2. Navigate to `/dashboard/approval-history`
3. Check request to `/api/user/profile-quick`
4. **Expected**: < 500ms load time

### Test 8: Permission Check for Unassigned Staff
1. Login as **head office marketing staff**
2. Find a pest request NOT assigned to you
3. Navigate to `/dashboard/estimates/generate?pestRequestId=X`
4. **Expected**: See error message "You are not assigned to this request..."

### Test 9: Module Head Self-Assignment
1. Login as **marketing-head** or **marketing-head-office**
2. Find any pest request
3. Navigate to `/dashboard/estimates/generate?pestRequestId=X`
4. If not assigned, **Expected**: See "Assign to Myself & Continue" button
5. Click button
6. **Expected**: Page reloads, form becomes available

### Test 10: Edit Restrictions
1. Login as **regular staff**
2. Navigate to another user's pest request
3. Try to click "Edit Request"
4. **Expected**: Button hidden OR error on save

### Test 11: HOD Approval History
1. Login as **HOD**
2. Navigate to `/dashboard/approval-history`
3. **Expected**: See approved/rejected requests from your department
4. Check tabs: Pest, Meeting, Card
5. **Expected**: Data loads in < 2 seconds

### Test 12: Head Office Marketing Staff Search
1. Login as **marketing-head-office**
2. Navigate to any pest request detail page
3. Click "Assign" button
4. **Expected**: Dropdown shows only head office marketing staff
5. **Expected**: Staff list loads quickly (<1s)

### Test 13: Requester Info Auto-Population
1. Login as **marketing staff** (assigned to a request)
2. Navigate to `/dashboard/estimates/generate?pestRequestId=X`
3. **Expected**: See comprehensive request information card with:
   - Staff requester name, email, phone, rank, department
   - Client/business details
   - Service location and type
   - Requested pest control services list
   - Priority and description
4. **Expected**: All fields clearly labeled as view-only

---

## API Endpoint Testing

### Test 14: Check Estimate Permission API
\`\`\`bash
# Replace X with actual pest_request_id
curl http://localhost:3000/api/pest-requests/X/check-estimate-permission \
  -H "Authorization: Bearer YOUR_SESSION_TOKEN"

# Expected Response:
# {
#   "success": true,
#   "data": {
#     "can_generate": true/false,
#     "reason": "...",
#     "is_module_head": true/false,
#     "is_assigned": true/false
#   }
# }
\`\`\`

### Test 15: Self-Assign API
\`\`\`bash
# Replace X with actual pest_request_id
curl -X POST http://localhost:3000/api/pest-requests/X/self-assign \
  -H "Authorization: Bearer YOUR_SESSION_TOKEN"

# Expected Response (for module head):
# {
#   "success": true,
#   "message": "Request assigned to you successfully"
# }
\`\`\`

### Test 16: Quick Profile API
\`\`\`bash
curl http://localhost:3000/api/user/profile-quick \
  -H "Authorization: Bearer YOUR_SESSION_TOKEN"

# Expected Response:
# {
#   "success": true,
#   "data": {
#     "id": "...",
#     "full_name": "...",
#     "role_name": "...",
#     "location_type": "...",
#     ...
#   }
# }
\`\`\`

### Test 17: Marketing Team Members with Head Office Filter
\`\`\`bash
curl "http://localhost:3000/api/marketing/team-members?head_office_only=true" \
  -H "Authorization: Bearer YOUR_SESSION_TOKEN"

# Expected Response:
# {
#   "success": true,
#   "data": [...list of head office marketing staff...],
#   "count": X,
#   "total": Y
# }
\`\`\`

---

## Performance Benchmarks

| Operation | Target | Passing Criteria |
|-----------|--------|------------------|
| Profile Quick Load | <500ms | ✅ Under target |
| Permission Check | <300ms | ✅ Under target |
| HOD Approval History | <2s | ✅ Under target |
| Team Members Search | <1s | ✅ Under target |
| Self-Assignment | <500ms | ✅ Under target |
| Estimate Generation Form | <1.5s | ✅ Under target |

---

## Troubleshooting Common Issues

### Issue: "Column request_number does not exist"
**Solution**: Updated SQL script uses `COALESCE(pr.request_number, 'PEST-' || pr.id::text)` as fallback

### Issue: "Permission denied"
**Check**:
\`\`\`sql
-- Verify user has correct role
SELECT up.id, up.full_name, r.name as role_name
FROM user_profiles up
JOIN roles r ON up.role_id = r.id
WHERE up.id = 'YOUR_USER_ID';

-- Verify assignment exists
SELECT * FROM marketing_team_assignments
WHERE pest_request_id = YOUR_REQUEST_ID
  AND assigned_to = 'YOUR_USER_ID';
\`\`\`

### Issue: "Self-assignment button not showing"
**Check**:
1. User role must be exactly: `marketing-head` or `marketing-head-office`
2. Check role normalization in code
3. Verify `isModuleHead` state is set correctly

### Issue: "Slow profile loading"
**Check**:
\`\`\`sql
-- Verify indexes exist
SELECT indexname FROM pg_indexes 
WHERE tablename = 'user_profiles' 
  AND indexname LIKE 'idx_user_profiles%';

-- If missing, run:
CREATE INDEX idx_user_profiles_role_id ON user_profiles(role_id) WHERE is_active = true;
CREATE INDEX idx_user_profiles_location_role ON user_profiles(location_id, role_id) WHERE is_active = true;
\`\`\`

---

## Success Checklist

After running all tests, verify:

- [✅] All database functions created successfully
- [✅] View `hod_approval_history` accessible
- [✅] RLS policies active and enforcing
- [✅] Performance indexes in place
- [✅] API endpoints returning correct responses
- [✅] Permission checks working correctly
- [✅] Self-assignment flow functional
- [✅] Edit/delete restrictions enforced
- [✅] HOD approval history displays correctly
- [✅] Profile loads quickly (<500ms)
- [✅] Requester info auto-populates with all details
- [✅] Head office staff search working
- [✅] No console errors in browser
- [✅] All performance benchmarks met

---

## Automated Test Script (Optional)

Create this file as `test-marketing-permissions.sql` and run in Supabase:

\`\`\`sql
-- Test Suite: Marketing Permission System
DO $$
DECLARE
  v_test_user UUID;
  v_test_request INTEGER;
  v_result RECORD;
  v_pass_count INTEGER := 0;
  v_fail_count INTEGER := 0;
BEGIN
  RAISE NOTICE '====================================';
  RAISE NOTICE 'Marketing Permission System Tests';
  RAISE NOTICE '====================================';

  -- Test 1: Functions exist
  BEGIN
    SELECT routine_name INTO v_result FROM information_schema.routines 
    WHERE routine_name = 'can_generate_estimate' LIMIT 1;
    IF FOUND THEN
      RAISE NOTICE '✅ Test 1 PASSED: can_generate_estimate function exists';
      v_pass_count := v_pass_count + 1;
    ELSE
      RAISE NOTICE '❌ Test 1 FAILED: can_generate_estimate function missing';
      v_fail_count := v_fail_count + 1;
    END IF;
  END;

  -- Test 2: View exists
  BEGIN
    SELECT table_name INTO v_result FROM information_schema.views 
    WHERE table_name = 'hod_approval_history' LIMIT 1;
    IF FOUND THEN
      RAISE NOTICE '✅ Test 2 PASSED: hod_approval_history view exists';
      v_pass_count := v_pass_count + 1;
    ELSE
      RAISE NOTICE '❌ Test 2 FAILED: hod_approval_history view missing';
      v_fail_count := v_fail_count + 1;
    END IF;
  END;

  -- Test 3: RLS policies exist
  BEGIN
    SELECT COUNT(*) INTO v_result FROM pg_policies 
    WHERE tablename = 'pest_requests' 
      AND policyname LIKE '%Head office%';
    IF v_result >= 2 THEN
      RAISE NOTICE '✅ Test 3 PASSED: RLS policies exist';
      v_pass_count := v_pass_count + 1;
    ELSE
      RAISE NOTICE '❌ Test 3 FAILED: RLS policies missing (found: %)', v_result;
      v_fail_count := v_fail_count + 1;
    END IF;
  END;

  -- Summary
  RAISE NOTICE '====================================';
  RAISE NOTICE 'Tests Passed: %', v_pass_count;
  RAISE NOTICE 'Tests Failed: %', v_fail_count;
  RAISE NOTICE '====================================';
END $$;
\`\`\`

---

**Last Updated**: November 4, 2025  
**Status**: Ready for Testing  
**Estimated Testing Time**: 30 minutes
