# Estimate Workflow: Marketing to Accounts Module

## Complete Journey of an Estimate Through the System

### Overview
This document details the complete workflow of how estimates flow between the Marketing modules and the Accounts module in the Marketing Final Application system.

---

## 1. ESTIMATE CREATION (Marketing Staff)

### Initiated By: Marketing Staff
### Location: `/dashboard/marketing/estimates/create`

**Process:**
1. Marketing staff creates a new estimate for a client
2. Required information:
   - Client selection (from existing clients)
   - Service type (SPRAYING, FOGGING, FUMIGATION, DERRATING, TERMITE CONTROL)
   - Location details
   - Service description
   - Pricing breakdown
   - Terms and conditions

**Database Action:**
\`\`\`sql
INSERT INTO estimates_table (
  estimate_number,      -- Auto-generated: EST-2025-XXXX
  client_id,
  service_type,
  location,
  total_amount,
  status,              -- Set to 'pending'
  created_by,
  created_at
) VALUES (...)
\`\`\`

**Status:** `pending`
**Next Step:** Awaits Regional Head/HOD approval

---

## 2. REGIONAL HEAD APPROVAL (HOD/Regional Manager)

### Initiated By: Regional Head/HOD
### Location: `/dashboard/estimate-approvals`

**Process:**
1. Regional Head receives notification of pending estimate
2. Reviews estimate details:
   - Client information
   - Service requirements
   - Pricing justification
   - Market conditions
3. Makes decision:
   - **Approve**: Forward to HO Marketing Head
   - **Reject**: Send back to marketing staff with comments
   - **Request Changes**: Ask for modifications

**Database Action (Approval):**
\`\`\`sql
UPDATE estimates_table 
SET 
  status = 'approved_regional',
  regional_approved_by = [HOD_USER_ID],
  regional_approved_at = NOW(),
  regional_comments = [COMMENTS]
WHERE id = [ESTIMATE_ID]
\`\`\`

**Database Action (Rejection):**
\`\`\`sql
UPDATE estimates_table 
SET 
  status = 'rejected_regional',
  regional_rejected_by = [HOD_USER_ID],
  regional_rejected_at = NOW(),
  rejection_reason = [REASON]
WHERE id = [ESTIMATE_ID]
\`\`\`

**Status After Approval:** `approved_regional`
**Next Step:** Forwarded to HO Marketing Head

---

## 3. HO MARKETING HEAD APPROVAL

### Initiated By: Head Office Marketing Head
### Location: `/dashboard/estimate-approvals` (filtered by regional approved)

**Process:**
1. HO Marketing Head reviews regionally approved estimates
2. Validates:
   - Alignment with company pricing strategy
   - Service delivery capacity
   - Profitability margins
   - Strategic client importance
3. Makes decision:
   - **Approve**: Estimate becomes active/ready for certificate
   - **Reject**: Send back with feedback

**Database Action (Approval):**
\`\`\`sql
UPDATE estimates_table 
SET 
  status = 'approved',
  ho_marketing_approved_by = [HO_MARKETING_USER_ID],
  ho_marketing_approved_at = NOW(),
  ho_marketing_comments = [COMMENTS]
WHERE id = [ESTIMATE_ID]
\`\`\`

**Status After Approval:** `approved`
**Key Milestone:** Estimate is now officially approved and ready for:
- Certificate generation
- Client notification
- Service delivery planning
- **Invoice creation**

---

## 4. CERTIFICATE GENERATION (Optional - HO Marketing Head)

### Initiated By: Head Office Marketing Head
### Location: `/dashboard/marketing/certificates/create`

**Process:**
1. HO Marketing Head selects approved estimate for certificate
2. Certificate details auto-populated:
   - Client name
   - Service location
   - GPS coordinates
   - House number
3. Editable fields:
   - Issue date (default: today)
   - Expiry date (default: +1 year)
   - Services description
4. Uploads Managing Director signature
5. Generates PDF certificate (A4 size)

**Database Action:**
\`\`\`sql
INSERT INTO certificates (
  certificate_number,           -- Auto-generated: CERT-2025-XXXX
  estimate_id,
  issue_date,
  expiry_date,
  client_name,
  location,
  gps_coordinates,
  managing_director_signature_url,
  status,                      -- 'draft' -> 'generated' -> 'issued'
  created_by
) VALUES (...)
\`\`\`

**Status:** `draft` → `generated` → `issued`
**Output:** PDF certificate with company logo and MD signature

---

## 5. INVOICE CREATION (Accounts Module)

### Initiated By: Accounts Staff/Manager
### Location: `/dashboard/accounts/invoices/create`

**Process:**
1. Accounts module has access to **all approved estimates**
2. Accounts staff selects approved estimate to create invoice
3. Invoice auto-populated from estimate:
   - Client details
   - Service details
   - Amount breakdown
   - Original estimate reference
4. Additional invoice details:
   - Invoice number (auto-generated: INV-2025-XXXX)
   - Payment terms
   - Due date
   - Tax calculations
   - Discount (if applicable)
   - Payment instructions

**Database Action:**
\`\`\`sql
INSERT INTO invoices (
  invoice_number,              -- Auto-generated: INV-2025-XXXX
  estimate_id,                 -- Links to approved estimate
  client_id,
  subtotal,
  tax_amount,
  discount_amount,
  total_amount,
  due_date,
  payment_terms,
  status,                      -- 'pending'
  created_by,
  created_at
) VALUES (...)
\`\`\`

**Key Link:**
\`\`\`sql
-- Invoice references the estimate
FOREIGN KEY (estimate_id) REFERENCES estimates_table(id)
\`\`\`

**Status:** `pending` (invoice sent to client)
**Next Step:** Payment tracking

---

## 6. PAYMENT TRACKING (Accounts Module)

### Initiated By: Accounts Staff
### Location: `/dashboard/accounts/payments`

**Process:**
1. Client makes payment
2. Accounts staff records payment:
   - Payment method (CASH, BANK_TRANSFER, CHEQUE, MOBILE_MONEY)
   - Payment amount
   - Payment date
   - Reference number
   - Payment receipt upload

**Database Action:**
\`\`\`sql
INSERT INTO payments (
  payment_number,              -- Auto-generated: PAY-2025-XXXX
  invoice_id,
  amount_paid,
  payment_method,
  payment_date,
  transaction_reference,
  receipt_url,
  created_by
) VALUES (...)

-- Update invoice status
UPDATE invoices 
SET 
  status = CASE 
    WHEN total_paid >= total_amount THEN 'paid'
    WHEN total_paid > 0 THEN 'partially_paid'
    ELSE 'pending'
  END,
  paid_amount = [TOTAL_PAID],
  paid_at = CASE 
    WHEN total_paid >= total_amount THEN NOW()
    ELSE paid_at
  END
WHERE id = [INVOICE_ID]
\`\`\`

**Invoice Status Updates:**
- `pending` → `partially_paid` → `paid`
- `overdue` (if past due_date)

---

## 7. SERVICE DELIVERY & COMPLETION

### Initiated By: Field Staff/Service Team
### Location: Service execution

**Process:**
1. Service delivered based on approved estimate
2. Service report generated
3. Client signs off on completion
4. Photos/documentation uploaded

**Database Updates:**
\`\`\`sql
-- Update estimate with service delivery details
UPDATE estimates_table 
SET 
  service_delivered = true,
  service_delivered_at = NOW(),
  service_report_url = [REPORT_URL],
  delivery_notes = [NOTES]
WHERE id = [ESTIMATE_ID]
\`\`\`

---

## 8. COMMISSION CALCULATION (Accounts Module)

### Initiated By: Accounts Manager
### Location: `/dashboard/accounts/commissions`

**Process:**
1. After invoice is fully paid, commission is calculated
2. Commission based on:
   - Marketing staff who created the estimate
   - Regional head who approved
   - Payment amount received
   - Commission rates from system settings

**Database Action:**
\`\`\`sql
INSERT INTO commissions (
  estimate_id,
  invoice_id,
  marketing_staff_id,
  regional_head_id,
  base_amount,
  commission_rate,
  commission_amount,
  status,                      -- 'pending_approval'
  calculated_at
) VALUES (...)
\`\`\`

**Commission Approval Flow:**
1. Accounts Manager reviews calculated commissions
2. Approves/adjusts commission amounts
3. Marks for payment

**Status:** `pending_approval` → `approved` → `paid`

---

## COMPLETE WORKFLOW DIAGRAM

\`\`\`
┌─────────────────────────────────────────────────────────────┐
│                    MARKETING MODULE                          │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
         ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
         ┃  1. ESTIMATE CREATED          ┃
         ┃     Status: pending           ┃
         ┃     By: Marketing Staff       ┃
         ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
                            │
                            ▼
         ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
         ┃  2. REGIONAL APPROVAL         ┃
         ┃     Status: approved_regional ┃
         ┃     By: Regional Head/HOD     ┃
         ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
                            │
                            ▼
         ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
         ┃  3. HO MARKETING APPROVAL     ┃
         ┃     Status: approved          ┃
         ┃     By: HO Marketing Head     ┃
         ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
                            │
                ┌───────────┴───────────┐
                ▼                       ▼
   ┏━━━━━━━━━━━━━━━━━━━┓   ┏━━━━━━━━━━━━━━━━━━━┓
   ┃ 4. CERTIFICATE    ┃   ┃  5. INVOICE       ┃
   ┃    GENERATION     ┃   ┃     CREATION      ┃
   ┃    (Optional)     ┃   ┃                   ┃
   ┃ Status: issued    ┃   ┃ Status: pending   ┃
   ┃ By: HO Marketing  ┃   ┃ By: Accounts      ┃
   ┗━━━━━━━━━━━━━━━━━━━┛   ┗━━━━━━━━━━━━━━━━━━━┛
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────┐
│                    ACCOUNTS MODULE                           │
└─────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
                         ┏━━━━━━━━━━━━━━━━━━━┓
                         ┃  6. PAYMENT       ┃
                         ┃     RECEIVED      ┃
                         ┃  Status: paid     ┃
                         ┃  By: Accounts     ┃
                         ┗━━━━━━━━━━━━━━━━━━━┛
                                      │
                                      ▼
                         ┏━━━━━━━━━━━━━━━━━━━┓
                         ┃  7. COMMISSION    ┃
                         ┃     CALCULATED    ┃
                         ┃  By: Accounts Mgr ┃
                         ┗━━━━━━━━━━━━━━━━━━━┛
\`\`\`

---

## KEY DATA RELATIONSHIPS

### Estimate → Invoice → Payment → Commission

\`\`\`sql
-- Complete chain
estimates_table (approved)
    │
    ├── certificates (optional)
    │
    └── invoices
            │
            └── payments
                    │
                    └── commissions
\`\`\`

### Foreign Key Relationships

\`\`\`sql
-- Invoice links to Estimate
invoices.estimate_id → estimates_table.id

-- Payment links to Invoice
payments.invoice_id → invoices.id

-- Commission links to both
commissions.estimate_id → estimates_table.id
commissions.invoice_id → invoices.id

-- Certificate links to Estimate
certificates.estimate_id → estimates_table.id
\`\`\`

---

## PERMISSIONS & ACCESS CONTROL

### Marketing Staff
- ✅ Create estimates
- ✅ View their own estimates
- ❌ Approve estimates
- ❌ Create invoices

### Regional Head/HOD
- ✅ View estimates from their region
- ✅ Approve/reject regional estimates
- ❌ Create invoices
- ❌ View payment details

### HO Marketing Head
- ✅ View all estimates
- ✅ Approve/reject regionally approved estimates
- ✅ Generate certificates
- ❌ Create invoices directly
- ❌ Record payments

### Accounts Staff
- ✅ View **all approved estimates**
- ✅ Create invoices from approved estimates
- ✅ Record payments
- ✅ Track payment status
- ❌ Approve/reject estimates
- ❌ Generate certificates

### Accounts Manager
- ✅ All Accounts Staff permissions
- ✅ Calculate commissions
- ✅ Approve commission payments
- ✅ Generate financial reports
- ✅ View revenue analytics

### Director/Admin
- ✅ View all modules
- ✅ Override approvals (emergency)
- ✅ Access all reports
- ✅ System configuration

---

## STATUS TRACKING ACROSS MODULES

### Estimate Status Flow
\`\`\`
pending → approved_regional → approved → completed
   │                             │
   └── rejected_regional         └── cancelled
\`\`\`

### Invoice Status Flow
\`\`\`
pending → partially_paid → paid
   │
   └── overdue → paid
   │
   └── cancelled
\`\`\`

### Payment Status Flow
\`\`\`
pending → confirmed → reconciled
   │
   └── failed → confirmed (retry)
\`\`\`

### Commission Status Flow
\`\`\`
pending_approval → approved → paid
   │
   └── rejected → pending_approval (adjust & resubmit)
\`\`\`

---

## CRITICAL BUSINESS RULES

### Rule 1: Invoice Creation
- **Only approved estimates** can have invoices created
- One estimate can have multiple invoices (advance payment, partial billing)
- Invoice total must match or be less than estimate total

### Rule 2: Payment Recording
- Payments can only be recorded for existing invoices
- Partial payments are allowed
- Overpayment requires manager approval

### Rule 3: Commission Calculation
- Commissions calculated only on **paid invoices**
- Marketing staff commission: Based on estimate creator
- Regional head commission: Based on approver
- Commission rates configured in system settings

### Rule 4: Certificate Generation
- Only HO Marketing Head can generate certificates
- Certificate can only be issued for approved estimates
- One estimate = one certificate (unique constraint)
- Certificate includes MD signature

### Rule 5: Data Integrity
- Estimate cannot be deleted if invoice exists
- Invoice cannot be deleted if payment exists
- All financial transactions are audit-logged

---

## NOTIFICATION FLOW

### On Estimate Creation
- ✉️ Regional Head receives notification: "New estimate pending approval"

### On Regional Approval
- ✉️ HO Marketing Head receives: "Estimate approved by regional head"
- ✉️ Marketing Staff receives: "Your estimate approved by regional"

### On HO Marketing Approval
- ✉️ Accounts Module receives: "New approved estimate ready for invoicing"
- ✉️ Marketing Staff receives: "Estimate fully approved"
- ✉️ Client receives: "Your service request has been approved"

### On Invoice Creation
- ✉️ Client receives: "Invoice generated for your service"
- ✉️ Marketing Staff receives: "Invoice created for your estimate"

### On Payment Received
- ✉️ Accounts Manager receives: "New payment recorded"
- ✉️ Marketing Staff receives: "Payment received for your estimate"
- ✉️ Client receives: "Payment confirmation"

### On Certificate Issued
- ✉️ Client receives: "Service certificate issued"
- ✉️ Marketing Staff receives: "Certificate issued for estimate"

---

## REPORTING & ANALYTICS

### Marketing Module Reports
1. Estimates by status (pending, approved, rejected)
2. Estimates by region
3. Estimates by marketing staff performance
4. Approval turnaround time
5. Conversion rate (estimate → invoice → payment)

### Accounts Module Reports
1. Revenue by service type
2. Outstanding invoices
3. Payment collection rate
4. Aging report (overdue invoices)
5. Commission summary
6. Cash flow analysis

### Cross-Module Reports
1. End-to-end estimate lifecycle
2. Revenue attribution (marketing staff → revenue)
3. Regional performance analysis
4. Client payment patterns
5. Service delivery vs payment timeline

---

## INTEGRATION POINTS

### Marketing → Accounts Handoff
**Data Transfer:**
- Estimate ID
- Client information
- Service details
- Approved amount
- Approval history
- Special terms/conditions

**Access Method:**
\`\`\`typescript
// Accounts module fetches approved estimates
const { data: approvedEstimates } = await supabase
  .from('estimates_table')
  .select(`
    *,
    clients(*),
    created_by:user_profiles!created_by(*),
    approved_by:user_profiles!ho_marketing_approved_by(*)
  `)
  .eq('status', 'approved')
  .order('ho_marketing_approved_at', { ascending: false });
\`\`\`

### Accounts → Marketing Feedback
**Data Return:**
- Invoice status
- Payment status
- Collection challenges
- Client payment behavior

---

## AUDIT TRAIL

Every transaction is logged with:
- Action performed
- User who performed it
- Timestamp
- Before/after values (for updates)
- IP address
- Device information

**Critical Audit Points:**
1. Estimate approval/rejection
2. Invoice creation/modification
3. Payment recording
4. Commission approval
5. Certificate generation
6. Status changes

---

## DISASTER RECOVERY

### Data Backup
- Automatic daily backups
- Transaction logs preserved
- Point-in-time recovery capability

### Business Continuity
- If Marketing module down: Accounts can still process payments
- If Accounts module down: Marketing can still create estimates
- Cross-module dependencies minimized

---

## FUTURE ENHANCEMENTS

1. **Automated Invoice Generation**: Auto-create invoice when estimate approved
2. **Payment Gateway Integration**: Online payment acceptance
3. **SMS Notifications**: Real-time status updates to clients
4. **Mobile App**: Field staff can update service delivery status
5. **AI-Powered Pricing**: Dynamic pricing recommendations
6. **Client Portal**: Clients can view estimates, invoices, payments, certificates
7. **Recurring Services**: Automatic estimate/invoice generation for contracts
8. **Integration with Accounting Software**: QuickBooks, Xero, etc.

---

## SUPPORT & TROUBLESHOOTING

### Common Issues

**Issue 1: Estimate stuck in pending**
- **Cause**: Regional head not notified
- **Solution**: Check notification settings, manually notify

**Issue 2: Cannot create invoice**
- **Cause**: Estimate not fully approved
- **Solution**: Verify estimate status is 'approved', not 'approved_regional'

**Issue 3: Commission not calculated**
- **Cause**: Invoice not marked as paid
- **Solution**: Ensure all payments recorded and invoice status is 'paid'

**Issue 4: Certificate generation fails**
- **Cause**: Missing MD signature or invalid estimate
- **Solution**: Verify signature uploaded, check estimate is approved

---

## CONTACT & ESCALATION

- **Technical Issues**: IT Support
- **Process Questions**: Operations Manager
- **Permission Issues**: System Administrator
- **Financial Discrepancies**: Accounts Manager
- **Emergency**: Director approval override

---

*Document Version: 1.0*  
*Last Updated: November 22, 2025*  
*Maintained By: System Development Team*
