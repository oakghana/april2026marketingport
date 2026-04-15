# Head Office Accounts - Invoice Raising Complete Guide

## Issues Fixed

### 1. Database Schema Issue
**Problem**: `managing_director_signature_url` column missing from `service_certificates` table
**Solution**: Created migration `ADD_MD_SIGNATURE_TO_SERVICE_CERTIFICATES.sql`
\`\`\`sql
ALTER TABLE service_certificates 
ADD COLUMN IF NOT EXISTS managing_director_signature_url TEXT;
\`\`\`

### 2. Invoice Routing Authorization
**Problem**: Head Office Accounts users getting blocked when trying to raise invoices for head-office-accounts estimates
**Solution**: 
- Updated `app/api/invoices/route.ts` to properly recognize `accounts-head-office` role
- Added debug logging to track authorization checks
- Fixed role check to include: `["accounts", "accounts-head-office", "admin", "director"]`

### 3. Regional vs Head Office Routing
**Problem**: Confusion between regional and head office accounts invoice handling
**Solution**:
- **Head Office Accounts**: Can ONLY raise invoices for estimates with `target_accounts_type = 'head-office-accounts'`
- **Regional Accounts**: Can ONLY raise invoices for estimates with `target_accounts_type = 'regional-accounts'` from their own location
- Head Office Accounts can VIEW regional estimates but CANNOT raise invoices for them

---

## Step-by-Step: Raising an Invoice (Head Office Accounts)

### Prerequisites
1. User must have role: `accounts-head-office` or `accounts`
2. Estimate must have:
   - Status: `sent_to_accounts` or `approved`
   - JCR Number assigned
   - `target_accounts_type`: `'head-office-accounts'`

### Process Flow

#### Step 1: Navigate to Estimates
\`\`\`
Dashboard → All Estimates
Filter: Status = "Sent to Accounts"
\`\`\`

#### Step 2: Select Estimate
- Click on estimate with JCR number
- Verify it shows:
  - ✅ JCR Number assigned
  - ✅ Status: Sent to Accounts
  - ✅ Chemicals/Services populated

#### Step 3: Click "Raise Invoice"
- Button location: Estimate view page, top right
- System checks:
  - ✅ User is Head Office Accounts
  - ✅ Estimate target_accounts_type matches user role
  - ✅ JCR number exists
  - ✅ No duplicate invoice already exists

#### Step 4: Review Auto-Populated Data
System auto-fills:
- **Line Items**: From estimate's `chemicals_used`
- **Client Name**: From estimate
- **Client Email**: From estimate  
- **Client Phone**: From estimate
- **JCR Number**: From estimate
- **Discount/Commission**: From estimate

#### Step 5: Edit (Optional)
- Modify client information if needed
- Add/remove line items
- Update quantities or rates
- Add comments

#### Step 6: Submit Invoice
\`\`\`javascript
POST /api/invoices
{
  estimate_id: "uuid",
  invoice_date: "2025-11-23",
  terms_of_payment: "within 14 days",
  customer_number: "CUST001",
  line_items: [...],
  client_name: "...",
  client_email: "...",
  client_phone: "..."
}
\`\`\`

#### Step 7: Success
- Invoice created with status: `draft` or `pending`
- Estimate marked: `invoice_generated = true`
- Redirect to: `/dashboard/invoices/all`

---

## Authorization Matrix

| User Role | Head Office Estimates | Regional Estimates |
|-----------|---------------------|-------------------|
| **accounts-head-office** | ✅ Create Invoices<br>✅ Send Reminders<br>✅ View All | ✅ View Only<br>❌ Cannot Create Invoices<br>❌ Cannot Send Reminders |
| **regional-accounts** | ✅ View Only<br>❌ Cannot Create Invoices | ✅ Create Invoices (own location)<br>❌ Send Reminders<br>✅ View own location |
| **accounts** (legacy) | ✅ Same as accounts-head-office | ✅ Same as accounts-head-office |

---

## Error Messages Explained

### "This estimate is routed to Head Office Accounts..."
**Cause**: User with `regional-accounts` role trying to raise invoice for `head-office-accounts` estimate
**Fix**: Only Head Office Accounts team can work on this estimate

### "This estimate is routed to Regional Accounts..."  
**Cause**: User with `accounts-head-office` role trying to raise invoice for `regional-accounts` estimate
**Fix**: Regional Accounts team from the specific location must handle this

### "JCR number is required before generating invoice"
**Cause**: Estimate missing JCR number
**Fix**: Marketing team must assign JCR number first

### "Invoice already exists for this estimate"
**Cause**: Attempting to create duplicate invoice
**Fix**: User gets warning prompt to confirm if they want to proceed

### "invalid input syntax for type uuid: 'undefined'"
**Cause**: `pest_request_id` was undefined when creating certificate
**Fix**: Updated `/api/service-certificates/route.ts` to conditionally include pest_request_id

### "Could not find the 'managing_director_signature_url' column..."
**Cause**: Column missing from database schema
**Fix**: Run `ADD_MD_SIGNATURE_TO_SERVICE_CERTIFICATES.sql` migration

---

## Database Migrations Required

### 1. Add MD Signature Column
\`\`\`bash
# In Supabase SQL Editor
# Run: ADD_MD_SIGNATURE_TO_SERVICE_CERTIFICATES.sql
\`\`\`

### 2. Verify User Role Assignment  
\`\`\`bash
# In Supabase SQL Editor
# Run: CHECK_AND_FIX_HEAD_OFFICE_ACCOUNTS_ROLE.sql
\`\`\`

This script will:
- Check current role for Adwoa (Head Office Accounts user)
- Verify `accounts-head-office` role exists
- Update user role if needed
- Confirm location is set to Head Office

---

## Testing Checklist

### As Head Office Accounts User
- [ ] Login as Miss Adwoa Achiaa Ofosu
- [ ] Navigate to Dashboard → Should show pink sidebar
- [ ] Go to All Estimates
- [ ] Filter by "Sent to Accounts"
- [ ] Select estimate with JCR number (e.g., 1-JCR-34-HO)
- [ ] Click "Raise Invoice"
- [ ] Verify no error: "This estimate is routed to Head Office Accounts..."
- [ ] Verify line items auto-populate
- [ ] Verify client details auto-populate
- [ ] Submit invoice
- [ ] Check invoice appears in All Invoices
- [ ] Check estimate shows `invoice_generated = true`

### Certificate Generation
- [ ] Select estimate with JCR and status "sent_to_accounts"
- [ ] Click "Generate Certificate"
- [ ] Upload MD signature (optional)
- [ ] Fill service dates
- [ ] Submit
- [ ] Verify no error: "managing_director_signature_url column"
- [ ] Certificate created successfully

### Payment Reminders
- [ ] Navigate to Payment Reminders
- [ ] Should see list of overdue invoices
- [ ] Can send reminders (Head Office only)
- [ ] Regional accounts see "View Only" message

---

## Code Changes Summary

### Files Modified

1. **`app/api/service-certificates/route.ts`**
   - Removed `managing_director_signature_url` from insertPayload (temporarily until migration runs)
   - Conditionally include `pest_request_id` only if it has valid value

2. **`app/api/invoices/route.ts`**
   - Updated `isHeadOfficeAccounts` check to include `accounts-head-office`
   - Added debug console logging for authorization
   - Fixed regional vs head office routing logic

### Files Created

1. **`ADD_MD_SIGNATURE_TO_SERVICE_CERTIFICATES.sql`**
   - Migration to add missing column

2. **`CHECK_AND_FIX_HEAD_OFFICE_ACCOUNTS_ROLE.sql`**
   - Script to verify and fix user role assignment

3. **`HEAD_OFFICE_ACCOUNTS_INVOICE_GUIDE.md`** (this file)
   - Complete documentation for invoice raising process

---

## Regional Accounts vs Head Office Accounts

### Regional Accounts View (View Only Mode)
When regional accounts user views payment reminders or tries to raise invoices for head office estimates:

\`\`\`
⚠️ Regional Accounts - View Only Mode

You can view overdue invoices for your location (Kumasi Regional Office), 
but only Head Office Accounts can send payment reminders.

Contact Head Office Accounts if you need to send reminders to clients.
\`\`\`

### Head Office Accounts View (Full Access)
When head office accounts user views payment reminders and invoices:

\`\`\`
✅ Head Office Accounts - Full Access

You can:
- View all invoices (head office and regional)
- Raise invoices for head-office-accounts estimates
- Send payment reminders to clients
- Manage all head office financial operations

Note: Regional estimates can only have invoices raised by their
respective regional accounts team.
\`\`\`

---

## Next Steps

1. **Run Database Migrations**
   \`\`\`sql
   -- In Supabase SQL Editor:
   -- 1. ADD_MD_SIGNATURE_TO_SERVICE_CERTIFICATES.sql
   -- 2. CHECK_AND_FIX_HEAD_OFFICE_ACCOUNTS_ROLE.sql
   \`\`\`

2. **Test Invoice Creation**
   - Login as Head Office Accounts user
   - Select head-office-accounts estimate
   - Raise invoice
   - Verify success

3. **Test Certificate Generation**
   - Select estimate with sent_to_accounts status
   - Generate certificate
   - Verify MD signature field works

4. **Verify Access Control**
   - Test as regional accounts (should see view-only message)
   - Test as head office accounts (should have full access)

---

## Support

If issues persist:

1. Check browser console for authorization logs:
   \`\`\`
   [Invoice API] Authorization check: {...}
   [Invoice API] Role flags: {...}
   \`\`\`

2. Verify user role in database:
   \`\`\`sql
   SELECT up.email, r.name as role
   FROM user_profiles up
   JOIN roles r ON up.role_id = r.id
   WHERE up.email = 'user@example.com';
   \`\`\`

3. Confirm estimate routing:
   \`\`\`sql
   SELECT 
     estimate_number,
     jcr_number,
     target_accounts_type,
     status
   FROM estimates_table
   WHERE id = 'estimate-uuid';
   \`\`\`
