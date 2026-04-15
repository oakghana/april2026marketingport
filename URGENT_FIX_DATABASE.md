# 🚀 QUICK FIX: Run This in Supabase NOW

## The Error You're Seeing:
\`\`\`
column pest_requests.hod_approved does not exist
\`\`\`

## Why It's Happening:
The application code is looking for database columns that haven't been created yet. You need to run a migration script.

---

## ⚡ IMMEDIATE SOLUTION

### Step 1: Open Supabase
1. Go to https://supabase.com
2. Login to your project
3. Click on **SQL Editor** in the left sidebar

### Step 2: Copy the Migration Script
Open this file in your project:
\`\`\`
scripts/EXECUTE_IN_SUPABASE.sql
\`\`\`

### Step 3: Paste and Run
1. Copy the ENTIRE contents of `EXECUTE_IN_SUPABASE.sql`
2. Paste it into the Supabase SQL Editor
3. Click **Run** (or press Ctrl+Enter)

### Step 4: Verify Success
You should see:
- ✅ Multiple "ALTER TABLE" statements executed
- ✅ Green success messages
- ✅ Verification query results showing the new columns
- ✅ A success message at the end

### Step 5: Refresh Your App
1. Go back to your browser where the app is running
2. Press **Ctrl+Shift+R** (hard refresh) or **F5**
3. The errors should be gone!

---

## 📋 What This Migration Does

### Adds to `pest_requests` table:
- `hod_approved` - Boolean for approval status
- `hod_approval_date` - Timestamp of approval
- `hod_comments` - HOD's comments
- `hod_id` - Which HOD approved it
- `head_of_department_id` - Link to HOD user

### Adds to `meeting_requests` table:
- Same HOD approval fields as above
- `department_id` - Department reference
- `location_id` - Location reference

### Adds to `card_requests` table:
- Same HOD approval fields as above
- `department_id` - Department reference
- `location_id` - Location reference

### Performance Indexes:
- 15 indexes created for fast queries

---

## ✅ After Running the Script

Your app will now have:
1. ✅ HOD Approval workflow working
2. ✅ No more "column does not exist" errors
3. ✅ HOD dropdown in forms
4. ✅ Auto-approval for HOD requests
5. ✅ Purple "HOD Approved" badges

---

## 🆘 If You Get Errors

### Error: "relation does not exist"
**Solution**: Run the main setup scripts first (scripts 00-07)

### Error: "column already exists"
**Solution**: This is fine! The script uses `IF NOT EXISTS` so it won't create duplicates

### Error: "permission denied"
**Solution**: Make sure you're using the Supabase SQL Editor (not your local terminal)

---

## 📞 Need Help?

The script is safe to run multiple times. It uses:
- `IF NOT EXISTS` - Won't create duplicates
- `BEGIN/COMMIT` - Rolls back if any error occurs
- Verification queries - Shows you what was created

Just copy, paste, and run! 🎉
