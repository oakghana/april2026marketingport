# Accounts Module Workflow - Complete Guide

## Overview
This document outlines the complete accounts workflow implementation with automated payment reminders, location-based access control, and escalation procedures.

## Database Schema Updates

### 1. Payment Reminders Table
Run `scripts/27-create-payment-reminders-table.sql` to create the payment_reminders table:
- Tracks automated and manual payment reminders
- Fields: invoice_id, reminder_type, scheduled_for, sent_at, sent_by, method, status, notes
- Reminder types: before_due, on_due, overdue_7, overdue_14, overdue_30, manual

### 2. Estimate-Invoice Link
Run `scripts/28-add-estimate-invoice-link.sql` to:
- Add `invoice_generated` boolean flag to `pest_control_estimates`
- Add `estimate_id` foreign key to `invoices`
- Create indexes for performance

## API Endpoints

### Invoices Management

#### GET /api/invoices
- **Purpose**: List all invoices with location filtering
- **Access Control**:
  - Head Office (accounts role): See all locations
  - Regional Accounts: See only their location
- **Response**: Array of invoices with client, estimate, location, and prepared_by details

#### POST /api/invoices
- **Purpose**: Create new invoice from estimate or manually
- **Required Fields**:
  - `estimate_id` (if from estimate) OR
  - `client_id`, `total_amount` (if manual)
- **Optional Fields**:
  - `invoice_date` (defaults to today)
  - `payment_terms` (defaults to 30 days)
  - `due_date` (auto-calculated from payment_terms)
  - `notes`
- **Auto-Generated**:
  - `invoice_number`: "INV-{timestamp}-{random}"
  - `location_id`: From estimate or user profile
  - `prepared_by`: Current user ID
- **Workflow**:
  1. Validates estimate if provided
  2. Checks estimate doesn't already have invoice
  3. Generates unique invoice number
  4. Calculates due date based on payment terms
  5. Creates invoice record
  6. Marks estimate as invoice_generated

#### GET /api/invoices/pending
- **Purpose**: List approved estimates awaiting invoice creation
- **Access Control**: Location-based filtering
- **Response**: Approved estimates with request and client details

#### GET /api/invoices/overdue
- **Purpose**: Director/HOD escalation report for overdue invoices
- **Query Parameters**:
  - `threshold` (default: 30) - minimum days overdue
- **Access Control**: Director/HOD/Accounts roles only
- **Response**:
  - Array of overdue invoices with payment details
  - Summary statistics (count, total overdue, average days)
  - Breakdown by location

### Payment Reminders

#### GET /api/payment-reminders
- **Purpose**: List payment reminders with filtering
- **Query Parameters**:
  - `invoice_id` - filter by specific invoice
  - `status` - filter by status (pending/sent/failed)
  - `reminder_type` - filter by type
- **Access Control**: Location-based filtering
- **Response**: Array of reminders with invoice and client details

#### POST /api/payment-reminders
- **Purpose**: Send manual payment reminder
- **Required Fields**:
  - `invoice_id` - invoice to send reminder for
- **Optional Fields**:
  - `method` - email (default) or sms
  - `notes` - additional notes
- **Access Control**: Must have access to invoice location
- **Workflow**:
  1. Validates invoice exists
  2. Checks user has access to invoice location
  3. Creates reminder record with status "sent"
  4. TODO: Integrate email/SMS sending

#### POST /api/cron/process-payment-reminders
- **Purpose**: Automated reminder processing (scheduled job)
- **Schedule**: Run daily (recommended: 8 AM local time)
- **Workflow**:
  1. Queries all unpaid/partially paid invoices
  2. Calculates outstanding amounts
  3. Determines which reminders are due today:
     - 7 days before due date (gentle reminder)
     - On due date (payment due notice)
     - 7 days overdue (first follow-up)
     - 14 days overdue (urgent follow-up)
     - 30 days overdue (final notice/escalation)
  4. Checks if reminder type already sent
  5. Creates pending reminder records
  6. Marks reminders as sent (TODO: integrate actual sending)
- **Response**: Count of reminders processed

## Workflow Diagrams

### Invoice Creation Workflow
\`\`\`
1. Branch Staff views approved estimates (/api/invoices/pending)
2. Staff selects estimate to invoice
3. System auto-fills:
   - Client details from estimate
   - Amount from estimate total_cost
   - Location from request
   - Invoice number (auto-generated)
   - Due date (30 days default)
4. Staff can adjust payment terms/notes
5. Submit creates invoice and marks estimate as invoice_generated
6. Invoice appears in invoices list with "pending" status
\`\`\`

### Payment Tracking Workflow
\`\`\`
1. Client makes payment
2. Branch staff records payment (/api/payments POST)
3. System calculates:
   - Total paid across all payments
   - Outstanding amount
   - Updates invoice status (partially_paid/paid)
4. If fully paid, reminders stop automatically
5. If partially paid, reminders continue for outstanding amount
\`\`\`

### Automated Reminder Schedule
\`\`\`
Timeline relative to due date:

Day -7:  "before_due" reminder (gentle reminder about upcoming due date)
Day 0:   "on_due" reminder (payment is due today)
Day +7:  "overdue_7" reminder (first follow-up for overdue payment)
Day +14: "overdue_14" reminder (urgent follow-up)
Day +30: "overdue_30" reminder (final notice + escalation to Director/HOD)

Note: Each reminder type is sent only once per invoice
\`\`\`

### Escalation Workflow
\`\`\`
1. Automated reminder at 30+ days overdue
2. Invoice appears in Director/HOD overdue report (/api/invoices/overdue?threshold=30)
3. Director/HOD reviews report showing:
   - All invoices 30+ days overdue
   - Outstanding amounts by location
   - Number of reminders sent per invoice
   - Client contact information
4. Director/HOD can:
   - Contact branch staff for follow-up
   - Authorize manual reminder sending
   - Escalate to legal/collections
   - Approve payment plans
\`\`\`

## Access Control Matrix

| Role | View Invoices | Create Invoices | Send Reminders | View Reports | Scope |
|------|--------------|----------------|----------------|--------------|-------|
| **Regional Accounts** | ✅ | ✅ | ✅ | ❌ | Own location only |
| **Head Office Accounts** | ✅ | ✅ | ✅ | ✅ | All locations |
| **Director** | ✅ | ❌ | ❌ | ✅ | All locations |
| **HOD** | ✅ | ❌ | ❌ | ✅ | All locations |
| **Branch Staff** | ❌ | ❌ | ❌ | ❌ | N/A |

## Setup Instructions

### 1. Database Migration
\`\`\`bash
# Run in Supabase SQL Editor or via CLI
psql $DATABASE_URL -f scripts/27-create-payment-reminders-table.sql
psql $DATABASE_URL -f scripts/28-add-estimate-invoice-link.sql
\`\`\`

### 2. Configure Cron Job
Set up automated reminder processing to run daily:

**Option A: Vercel Cron (for Vercel deployments)**
Add to `vercel.json`:
\`\`\`json
{
  "crons": [{
    "path": "/api/cron/process-payment-reminders",
    "schedule": "0 8 * * *"
  }]
}
\`\`\`

**Option B: External Cron Service**
Use services like cron-job.org, EasyCron, or GitHub Actions:
\`\`\`yaml
# .github/workflows/payment-reminders.yml
name: Process Payment Reminders
on:
  schedule:
    - cron: '0 8 * * *'  # 8 AM daily
jobs:
  process:
    runs-on: ubuntu-latest
    steps:
      - name: Trigger reminder processing
        run: |
          curl -X POST https://your-domain.com/api/cron/process-payment-reminders \
            -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}"
\`\`\`

**Option C: Supabase Edge Functions**
Create a Supabase Edge Function with pg_cron:
\`\`\`sql
SELECT cron.schedule(
  'process-payment-reminders',
  '0 8 * * *',
  $$
  SELECT net.http_post(
    'https://your-domain.com/api/cron/process-payment-reminders',
    '{}'::jsonb
  )
  $$
);
\`\`\`

### 3. Email/SMS Integration (TODO)
The system currently logs reminders but doesn't send them. To enable sending:

**For Email (using Resend, SendGrid, or similar):**
1. Install email service SDK: `pnpm add resend` or `pnpm add @sendgrid/mail`
2. Add credentials to `.env.local`:
   \`\`\`
   RESEND_API_KEY=your_key_here
   # or
   SENDGRID_API_KEY=your_key_here
   \`\`\`
3. Create email template in `lib/email-templates/payment-reminder.tsx`
4. Update `/api/payment-reminders POST` and `/api/cron/process-payment-reminders POST` to call email service

**For SMS (using Twilio or Africa's Talking):**
1. Install SDK: `pnpm add twilio` or `pnpm add africastalking`
2. Add credentials to `.env.local`
3. Update reminder endpoints to call SMS service

## Testing

### 1. Test Invoice Creation
\`\`\`bash
# Create invoice from estimate
curl -X POST http://localhost:3000/api/invoices \
  -H "Content-Type: application/json" \
  -d '{
    "estimate_id": "uuid-of-approved-estimate",
    "payment_terms": 30,
    "notes": "Payment due within 30 days"
  }'

# Create manual invoice
curl -X POST http://localhost:3000/api/invoices \
  -H "Content-Type: application/json" \
  -d '{
    "client_id": "uuid-of-client",
    "total_amount": 5000,
    "payment_terms": 15,
    "notes": "Custom invoice"
  }'
\`\`\`

### 2. Test Manual Reminder
\`\`\`bash
curl -X POST http://localhost:3000/api/payment-reminders \
  -H "Content-Type: application/json" \
  -d '{
    "invoice_id": "uuid-of-invoice",
    "method": "email",
    "notes": "Manual follow-up requested by manager"
  }'
\`\`\`

### 3. Test Automated Reminders
\`\`\`bash
# Manually trigger the cron job
curl -X POST http://localhost:3000/api/cron/process-payment-reminders
\`\`\`

### 4. Test Overdue Report
\`\`\`bash
# Get all invoices 30+ days overdue
curl http://localhost:3000/api/invoices/overdue?threshold=30

# Get invoices 7+ days overdue
curl http://localhost:3000/api/invoices/overdue?threshold=7
\`\`\`

## UI Components Needed (Next Steps)

1. **Invoice Creation Form**
   - Dropdown to select approved estimate
   - Auto-populate client/amount from estimate
   - Editable payment terms
   - Notes field
   - Preview invoice before creation

2. **Invoices List/Dashboard**
   - Table showing all invoices with status
   - Filters: status, date range, client
   - Search by invoice number
   - Quick actions: view, send reminder, record payment

3. **Payment Recording Form**
   - Select invoice
   - Enter amount, date, method
   - Notes field
   - Updates invoice status automatically

4. **Reminders Dashboard**
   - List of scheduled reminders
   - List of sent reminders by invoice
   - Manual reminder button per invoice
   - Reminder history with timestamps

5. **Overdue Report (Director/HOD)**
   - Summary cards: total overdue, count, average days
   - Table grouped by location
   - Drill-down to invoice details
   - Export to PDF/Excel
   - Contact client button

## Future Enhancements

1. **Payment Plans**: Allow splitting invoice into installments with separate due dates
2. **Reminder Templates**: Customizable email/SMS templates by reminder type
3. **Multi-currency Support**: Handle invoices in different currencies
4. **Tax Calculations**: Auto-calculate VAT/GST based on location
5. **Credit Notes**: Issue refunds or adjustments
6. **Recurring Invoices**: For subscription/maintenance contracts
7. **Client Portal**: Allow clients to view and pay invoices online
8. **Analytics Dashboard**: Revenue trends, payment patterns, DSO (Days Sales Outstanding)

## Troubleshooting

### Reminders Not Being Sent
1. Check cron job is running: Monitor cron job logs
2. Verify invoice has outstanding amount: Check payments table
3. Confirm reminder not already sent: Query payment_reminders table
4. Check due dates are set correctly: Invoices must have valid due_date

### Location Filtering Issues
1. Verify user has location_id set in user_profiles
2. Check role matches expected (accounts vs regional-accounts)
3. Ensure invoices have location_id populated

### Invoice Creation Failures
1. Verify estimate is approved and not already invoiced
2. Check client exists and has valid data
3. Ensure user has proper permissions
4. Review database constraints on invoices table

## Support
For questions or issues with the accounts workflow, contact the development team or refer to the main SETUP_INSTRUCTIONS.md.
