# Head Office Accounts Module - Invoice Raising Simulation

## Overview
This document outlines the complete invoice raising workflow for the Head Office Accounts module with all access control fixes applied.

## Changes Implemented

### 1. Access Control Fixes

#### Payment Reminders Page
- **Changed**: "Regional Account - View Only Mode" → "Regional Accounts - View Only Mode"
- **Changed**: "Head Office accounts" → "Head Office Accounts" (capitalization consistency)
- **Changed**: "Regional Office - View Only" → "Regional Accounts - View Only"
- **Updated**: Access control to properly recognize `accounts-head-office` role
- **Result**: Head Office Accounts staff can send payment reminders, Regional Accounts staff can only view

#### Navigation & Menu Access
- **Added**: `accounts-head-office` role to "All Chemicals" menu item
- **Result**: Head Office Accounts can now access the chemicals module

#### API Route Protections
Updated the following APIs to recognize `accounts-head-office` role:
1. `/api/invoices/route.ts` - Invoice listing and creation
2. `/api/payment-reminders/route.ts` - Payment reminder management
3. Invoice raise page route guard

### 2. Role Definitions

#### Head Office Accounts (`accounts-head-office`)
- **Full Access**: All invoices, estimates, payments, chemicals
- **Can Raise Invoices**: From JCR estimates
- **Can Send Reminders**: Payment reminders via email/SMS
- **Can Manage**: Clients, chemicals, certificates
- **Dashboard**: Dedicated Head Office Accounts dashboard

#### Regional Accounts (`regional-accounts`)
- **View Access**: Invoices for their location only
- **Can Raise Invoices**: For their location (with restrictions)
- **Cannot Send Reminders**: Must contact Head Office Accounts
- **Limited Scope**: Location-based filtering applies

#### Standard Accounts (`accounts`)
- **Legacy Role**: Treated as Head Office Accounts
- **Full Access**: Same permissions as `accounts-head-office`

## Invoice Raising Simulation

### Prerequisites
1. User logged in with `accounts-head-office` role
2. JCR estimates available in system (status: `approved` or `sent_to_accounts`)
3. Client data properly configured

### Step-by-Step Workflow

#### Step 1: Access Invoice Raising Page
\`\`\`
Navigation: Dashboard → Raise Invoice
URL: /dashboard/invoices/raise
Access: accounts-head-office, accounts, regional-accounts, director, admin
\`\`\`

**What Happens:**
- Route guard validates user role
- Page loads with estimate selection interface
- Fetches all available estimates from API
- Displays estimates with JCR numbers prominently

#### Step 2: View Available Estimates
The page displays estimates in tabs:
- **All Estimates**: All estimates in the system
- **JCR Estimates**: Only estimates with JCR numbers (ready for invoicing)
- **Already Invoiced**: Estimates that have invoices generated

**Estimate Display Includes:**
- JCR Number (if assigned)
- Estimate Number
- Client Name & Location
- Total Amount
- Creation Date
- Invoice Status (Generated/Not Generated)
- Action Buttons (Raise Invoice / View Invoice)

#### Step 3: Select JCR Estimate
When user clicks "Raise Invoice" on a JCR estimate:
1. **Validation Checks:**
   - Estimate has JCR number ✓
   - Estimate status is `approved` or `sent_to_accounts` ✓
   - No existing invoice for this estimate ✓

2. **Auto-Population:**
   - Client name, email, phone
   - Location details
   - Line items from estimate's chemicals_used array
   - Each line item includes:
     * Service Against (pest type)
     * JCR Number
     * Chemical Name
     * Unit of Measure
     * Quantity
     * Rate/Unit Cost
     * Total Amount

3. **Editable Fields:**
   - Invoice Date (defaults to today)
   - Terms of Payment
   - Customer Number
   - Client Information (name, email, phone)
   - Comments/Notes
   - Line items (can add/remove/edit)

#### Step 4: Review and Edit Invoice Details
\`\`\`typescript
// Invoice Form Structure
{
  estimateId: string,           // From selected estimate
  invoiceDate: string,          // Today by default
  termsOfPayment: string,       // e.g., "Net 30 days"
  customerNumber: string,       // Optional
  clientName: string,           // Auto-filled from estimate
  clientEmail: string,          // Auto-filled from estimate
  clientPhone: string,          // Auto-filled from estimate
  comments: string,             // Optional notes
  lineItems: [
    {
      against: string,          // Service against (pest type)
      jcrNo: string,            // JCR number
      chemical: string,         // Chemical name
      uom: string,              // Unit of measure
      quantity: number,         // Quantity
      rate: number,             // Unit cost
      total: number             // quantity * rate
    }
  ],
  discount: number,             // From estimate
  commission: number,           // From estimate
  subtotal: number,             // Sum of line items
  grandTotal: number            // After discount and commission
}
\`\`\`

#### Step 5: Submit Invoice
**API Call:** `POST /api/invoices`

**Request Payload:**
\`\`\`json
{
  "estimateId": "uuid-here",
  "invoiceDate": "2025-11-23",
  "termsOfPayment": "Net 30 days",
  "customerNumber": "CUST-001",
  "clientName": "ABC Company Ltd",
  "clientEmail": "client@abccompany.com",
  "clientPhone": "+233244123456",
  "comments": "Payment due within 30 days",
  "lineItems": [...],
  "source": "estimate",
  "generated_from_estimate": true
}
\`\`\`

**Backend Processing:**
1. Validate user has `accounts-head-office` or equivalent role
2. Check estimate exists and has JCR number
3. Verify no existing invoice for this estimate
4. Generate invoice number (format: `INV-YYYY-MM-XXXXX`)
5. Calculate totals with discount and commission
6. Create invoice record in database
7. Update estimate's `invoice_generated` flag to `true`
8. Store estimate ID in invoice's `extra` JSONB field
9. Create workflow status entry
10. Return created invoice with ID

**Response:**
\`\`\`json
{
  "success": true,
  "data": {
    "id": "invoice-uuid",
    "invoice_number": "INV-2025-11-00123",
    "total_amount": 5000.00,
    "status": "pending",
    "due_date": "2025-12-23",
    "estimate_id": "estimate-uuid",
    "created_at": "2025-11-23T10:30:00Z"
  }
}
\`\`\`

#### Step 6: View Generated Invoice
After successful creation:
1. User redirected to invoice detail page: `/dashboard/invoices/{id}`
2. Invoice displays:
   - Invoice number
   - Client information
   - Line items with details
   - Payment terms
   - Total amount
   - Status badge (Pending)
   - Actions:
     * Download PDF
     * Email to Client
     * Record Payment
     * Send Payment Reminder

#### Step 7: Send Payment Reminder (Head Office Only)
**Navigation:** Dashboard → Send Payment Reminders

**For Head Office Accounts:**
- Full access to all overdue invoices
- Can select multiple invoices
- Can send via Email or SMS
- Can customize reminder message
- Reminders sent immediately

**For Regional Accounts:**
- **View Only Mode** displayed prominently
- Shows: "Regional Accounts - View Only Mode"
- Message: "You can view overdue invoices for your location, but only Head Office Accounts can send payment reminders. Contact Head Office Accounts if you need to send reminders to clients."
- Cannot select invoices
- Cannot send reminders
- Send button disabled

## Access Summary Table

| Feature | Head Office Accounts | Regional Accounts |
|---------|---------------------|-------------------|
| Dashboard Access | ✓ Full Dashboard | ✓ Limited View |
| View All Estimates | ✓ Yes | ✓ Location Only |
| Raise Invoices | ✓ Any JCR Estimate | ✓ Location Only |
| View All Invoices | ✓ Yes | ✓ Location Only |
| Generate Certificates | ✓ Yes | ✗ No |
| Access Chemicals | ✓ Yes | ✗ No |
| Send Payment Reminders | ✓ Yes | ✗ No (View Only) |
| View Payment Reminders | ✓ All | ✓ Location Only |
| Record Payments | ✓ Yes | ✓ Location Only |
| Client Management | ✓ Yes | ✓ Location Only |
| Payment Summary | ✓ Full Access | ✓ Limited View |

## Menu Items (Head Office Accounts)

\`\`\`
Head Office Accounts Navigation:
├── Dashboard (Pink Theme)
├── Raise Invoice
├── All Invoices
├── Payment Summary
├── Payment Receipts
├── All Chemicals ← NEWLY ADDED
├── Client Details
└── Send Payment Reminders
\`\`\`

## Testing Checklist

### Invoice Raising Tests
- [ ] Login as `accounts-head-office` user
- [ ] Navigate to Raise Invoice page
- [ ] Verify all JCR estimates are visible
- [ ] Select a JCR estimate
- [ ] Verify auto-population of client and line items
- [ ] Edit invoice details (client info, terms, etc.)
- [ ] Submit invoice
- [ ] Verify invoice created successfully
- [ ] Check estimate now shows "Invoice Generated" status
- [ ] View created invoice detail page
- [ ] Download PDF invoice
- [ ] Verify invoice appears in All Invoices list

### Payment Reminder Tests
- [ ] Navigate to Payment Reminders page as Head Office Accounts
- [ ] Verify no "View Only" warning appears
- [ ] Select overdue invoices
- [ ] Compose reminder message
- [ ] Send email reminders
- [ ] Verify reminders sent successfully
- [ ] Logout and login as Regional Accounts
- [ ] Navigate to Payment Reminders page
- [ ] Verify "Regional Accounts - View Only Mode" warning appears
- [ ] Verify send button is disabled
- [ ] Verify cannot select invoices

### Chemicals Access Tests
- [ ] Login as `accounts-head-office` user
- [ ] Verify "All Chemicals" appears in sidebar menu
- [ ] Navigate to /dashboard/chemicals
- [ ] Verify full access to chemicals list
- [ ] Verify can view chemical details
- [ ] Logout and login as Regional Accounts
- [ ] Verify "All Chemicals" does NOT appear in sidebar

### General Access Tests
- [ ] Verify Head Office Accounts dashboard loads
- [ ] Check all financial metrics display correctly
- [ ] Verify JCR estimates card shows correct count
- [ ] Test "Raise Invoice" button from dashboard
- [ ] Verify all estimates load correctly
- [ ] Check invoice filtering works
- [ ] Verify payment summary access
- [ ] Test client details access

## Common Issues & Solutions

### Issue: "Permission Denied" Error
**Solution:** Verify user has `accounts-head-office`, `accounts`, or equivalent role

### Issue: Cannot See JCR Estimates
**Solution:** Check estimates have:
- JCR number assigned
- Status is `approved` or `sent_to_accounts`
- Not already invoiced

### Issue: Line Items Not Auto-Populating
**Solution:** Verify estimate has `chemicals_used` array with proper structure

### Issue: Regional Accounts Cannot Send Reminders
**Expected Behavior:** This is correct. Only Head Office Accounts can send reminders.

### Issue: Chemicals Menu Not Visible
**Solution:** Verify user role is `accounts-head-office` or `accounts`, not `regional-accounts`

## API Endpoints Reference

### Invoice Management
- `GET /api/invoices` - List all invoices (filtered by role)
- `POST /api/invoices` - Create new invoice from estimate
- `GET /api/invoices/{id}` - Get invoice details
- `PUT /api/invoices/{id}` - Update invoice
- `GET /api/invoices/{id}/pdf` - Download invoice PDF

### Estimate Management
- `GET /api/pest-control-estimates` - List estimates
- `GET /api/pest-control-estimates/{id}` - Get estimate details

### Payment Reminders
- `GET /api/payment-reminders` - List payment reminders
- `POST /api/payment-reminders` - Send payment reminder

### Chemicals
- `GET /api/chemicals` - List all chemicals
- `GET /api/chemicals/{id}` - Get chemical details

## Database Tables Involved

### invoices
\`\`\`sql
- id (UUID)
- invoice_number (TEXT)
- estimate_id (UUID, FK to estimates_table)
- client_id (INTEGER, FK to clients)
- total_amount (DECIMAL)
- due_date (DATE)
- status (TEXT) -- pending, paid, overdue
- location_id (UUID, FK to locations)
- prepared_by (UUID, FK to user_profiles)
- extra (JSONB) -- Contains source, generated_from_estimate flags
\`\`\`

### estimates_table
\`\`\`sql
- id (UUID)
- estimate_number (TEXT)
- jcr_number (TEXT)
- invoice_generated (BOOLEAN)
- invoice_id (UUID, nullable)
- chemicals_used (JSONB[])
\`\`\`

### payment_reminders
\`\`\`sql
- id (UUID)
- invoice_id (UUID, FK to invoices)
- reminder_type (TEXT) -- manual, automatic
- sent_by (UUID, FK to user_profiles)
- status (TEXT) -- sent, pending, failed
\`\`\`

## Role-Based Access Control (RBAC)

### Head Office Accounts Role Properties
\`\`\`typescript
{
  role_name: "accounts-head-office",
  normalized_name: "accounts-head-office",
  level: 70,
  permissions: {
    invoices: { create: true, read: true, update: true, delete: false },
    estimates: { create: false, read: true, update: false, delete: false },
    payments: { create: true, read: true, update: true, delete: false },
    reminders: { create: true, read: true, update: false, delete: false },
    chemicals: { create: false, read: true, update: false, delete: false },
    certificates: { create: true, read: true, update: true, delete: false },
    clients: { create: false, read: true, update: true, delete: false }
  },
  location_scope: "all"
}
\`\`\`

### Regional Accounts Role Properties
\`\`\`typescript
{
  role_name: "regional-accounts",
  normalized_name: "regional-accounts",
  level: 60,
  permissions: {
    invoices: { create: true, read: true, update: true, delete: false },
    estimates: { create: false, read: true, update: false, delete: false },
    payments: { create: true, read: true, update: true, delete: false },
    reminders: { create: false, read: true, update: false, delete: false },
    chemicals: { create: false, read: false, update: false, delete: false },
    certificates: { create: false, read: false, update: false, delete: false },
    clients: { create: false, read: true, update: false, delete: false }
  },
  location_scope: "location_only"
}
\`\`\`

## Success Metrics

1. **Invoice Generation Rate**: 100% of JCR estimates can be converted to invoices
2. **Access Control**: Regional Accounts see "View Only" message on payment reminders
3. **Menu Visibility**: Chemicals menu appears for Head Office Accounts only
4. **API Response Time**: Invoice creation < 2 seconds
5. **Error Rate**: < 1% invoice creation failures
6. **User Feedback**: Clear error messages and success notifications

## Completion Status

✅ Access control fixed for Head Office Accounts role  
✅ Payment reminders page updated with correct terminology  
✅ Chemicals menu added to accounts-head-office navigation  
✅ API routes updated to recognize accounts-head-office  
✅ Invoice raising page route guard updated  
✅ Regional vs Head Office distinction clarified throughout  

## Next Steps

1. Test invoice raising with actual JCR estimates
2. Verify payment reminder access control
3. Test chemicals module access
4. Validate all API endpoints with accounts-head-office role
5. Create training documentation for accounts staff
6. Monitor system logs for access issues
