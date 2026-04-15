# Test User Credentials & Quick Test Steps

## Available Test Users

Based on the database seed data, you should have the following test users set up in Supabase Auth:

### Admin User
- **Email**: `ohemengappiah@qccgh.com`
- **Password**: `ghana`
- **Role**: Admin
- **Location**: Head Office - Accra
- **Department**: Administration

### Additional Users (if created)
- Check your Supabase Dashboard > Authentication > Users for other test accounts
- Look for users with roles: `hod`, `marketing-head`, `marketing-regional`, `staff`

---

## Quick Test Commands

### 1. Test Immediate Marketing Visibility

**Step 1**: Login as Staff
\`\`\`
URL: http://localhost:3000
Email: [staff-user@example.com]
Password: [password]
\`\`\`

**Step 2**: Create Pest Request
\`\`\`
Navigate to: Dashboard > Pest Requests > New Request
Fill in form and submit
Note the Request Number
\`\`\`

**Step 3**: Login as Marketing Regional (Same Location)
\`\`\`
URL: http://localhost:3000
Email: [marketing-regional@example.com]
Password: [password]
\`\`\`

**Step 4**: Check Pending Requests
\`\`\`
Navigate to: Dashboard > Marketing > Pending Requests
Expected: See the new request with "Visible" status
\`\`\`

---

### 2. Test HO Marketing Head Override

**Login as Marketing Head (Head Office)**
\`\`\`
URL: http://localhost:3000
Email: [marketing-head@example.com]
Password: [password]
\`\`\`

**Check Pending Requests**
\`\`\`
Navigate to: Dashboard > Marketing > Pending Requests
Expected: 
- Info card shows "Head Office Marketing Scope"
- Table shows requests from ALL locations
- Some requests show HOD Status: "Pending" (not yet approved)
- Some requests show HOD Status: "Approved"
\`\`\`

---

### 3. Create Test Users (If Needed)

If you don't have enough test users, you can create them in Supabase Dashboard:

**Go to**: Supabase Dashboard > Authentication > Users > Add User

**Create These Users**:

1. **Staff User** (IT Department, Kumasi)
   - Email: `staff.kumasi@test.com`
   - Password: `test123`
   - Then add profile in SQL Editor:
   \`\`\`sql
   INSERT INTO user_profiles (
     user_id, email, full_name, role, department_id, location_id
   ) VALUES (
     '[auth-user-id-from-supabase]',
     'staff.kumasi@test.com',
     'Staff Kumasi',
     'staff',
     (SELECT id FROM departments WHERE name = 'IT' LIMIT 1),
     (SELECT id FROM locations WHERE name LIKE '%Kumasi%' LIMIT 1)
   );
   \`\`\`

2. **HOD User** (IT Department, Kumasi)
   - Email: `hod.kumasi@test.com`
   - Password: `test123`
   - Profile SQL:
   \`\`\`sql
   INSERT INTO user_profiles (
     user_id, email, full_name, role, department_id, location_id
   ) VALUES (
     '[auth-user-id]',
     'hod.kumasi@test.com',
     'HOD Kumasi',
     'hod',
     (SELECT id FROM departments WHERE name = 'IT' LIMIT 1),
     (SELECT id FROM locations WHERE name LIKE '%Kumasi%' LIMIT 1)
   );
   \`\`\`

3. **Marketing Regional** (Kumasi)
   - Email: `marketing.kumasi@test.com`
   - Password: `test123`
   - Profile SQL:
   \`\`\`sql
   INSERT INTO user_profiles (
     user_id, email, full_name, role, department_id, location_id
   ) VALUES (
     '[auth-user-id]',
     'marketing.kumasi@test.com',
     'Marketing Kumasi',
     'marketing-regional',
     (SELECT id FROM departments WHERE name = 'Marketing' LIMIT 1),
     (SELECT id FROM locations WHERE name LIKE '%Kumasi%' LIMIT 1)
   );
   \`\`\`

4. **Marketing Head** (Head Office)
   - Email: `marketing.head@test.com`
   - Password: `test123`
   - Profile SQL:
   \`\`\`sql
   INSERT INTO user_profiles (
     user_id, email, full_name, role, department_id, location_id
   ) VALUES (
     '[auth-user-id]',
     'marketing.head@test.com',
     'Marketing Head',
     'marketing-head',
     (SELECT id FROM departments WHERE name = 'Marketing' LIMIT 1),
     (SELECT id FROM locations WHERE name = 'Head Office - Accra' LIMIT 1)
   );
   \`\`\`

5. **Client User** (Greater Accra)
   - Email: `client.accra@test.com`
   - Password: `test123`
   - Profile SQL:
   \`\`\`sql
   INSERT INTO user_profiles (
     user_id, email, full_name, role, location_id
   ) VALUES (
     '[auth-user-id]',
     'client.accra@test.com',
     'Client Accra',
     'client',
     (SELECT id FROM locations WHERE region = 'Greater Accra' LIMIT 1)
   );
   \`\`\`

---

## Verification Checklist

### After Each Test:
- [ ] Check browser console for errors
- [ ] Check Network tab for API response status
- [ ] Verify database entries match expected workflow

### Browser Console Check:
\`\`\`javascript
// Open browser console (F12) and run:
console.log('Test workflow loaded successfully');
\`\`\`

### Database Queries:

**Check workflow entries:**
\`\`\`sql
SELECT 
  aw.request_type,
  aw.request_id,
  aw.approval_level,
  aw.status,
  aw.hod_approved,
  up.full_name as approver
FROM approval_workflow aw
LEFT JOIN user_profiles up ON up.user_id = aw.approver_id
ORDER BY aw.created_at DESC
LIMIT 20;
\`\`\`

**Check locations and regions:**
\`\`\`sql
SELECT id, name, region FROM locations ORDER BY region;
\`\`\`

---

## Expected Results Summary

| Test Scenario | Staff Submits | HOD Sees | Marketing Regional Sees | Marketing Head Sees |
|---------------|---------------|----------|------------------------|---------------------|
| Staff Request (Kumasi) | ✅ Creates request | ✅ In approvals list | ✅ Immediately visible | ✅ Immediately visible (all locations) |
| HOD Approves | N/A | ✅ Approves | ✅ Status updates to "Approved" | ✅ Status updates |
| Greater Accra Client | ✅ Creates request | ❌ Does NOT see | ❌ Does NOT see (regional) | ✅ Sees directly (bypassed HOD) |

---

## Troubleshooting

### Request Not Appearing
1. Check user's role in database: `SELECT role FROM user_profiles WHERE email = '[email]'`
2. Check user's location: `SELECT location_id FROM user_profiles WHERE email = '[email]'`
3. Check request status: `SELECT status FROM pest_requests WHERE id = '[request-id]'`

### Marketing Page Not Loading
1. Verify user has role `marketing-head` or `marketing-regional`
2. Check browser console for authentication errors
3. Verify `/api/marketing/pending-requests` endpoint returns 200 status

### Assignment Not Working
1. Check team members API: `GET /api/marketing/team-members`
2. Verify dropdown populates with team members
3. Check approvals API response: `POST /api/approvals`

---

## Server Running
✅ Development server should be running at: **http://localhost:3000**

To check server status:
\`\`\`powershell
Get-Process -Name node | Select-Object Id, ProcessName, StartTime
\`\`\`

To view server logs:
- Open terminal where `pnpm dev` is running
- Watch for API calls and errors

---

## Next Steps After Testing

1. ✅ Verify all 5 test scenarios pass
2. 📝 Document any bugs or unexpected behavior
3. 🔄 Fix issues if found
4. ✅ Mark todo task as complete
5. ➡️ Move to next task: Run card_requests SQL migration
