# Regional Marketing Head Role Implementation - Complete Guide

## Overview
Implemented the **Regional Marketing Head** role to enable regional offices (Tema, Kumasi, Takoradi) to have their own marketing approval hierarchy, identical to the head office workflow. Regional marketing staff now submit draft estimates to their Regional Marketing Head for approval before creating JCR numbers.

## ✅ What Has Been Implemented

### 1. **Database Schema Changes**
Created new role and tracking infrastructure:

**New Role:**
- `regional-marketing-head` - Marketing head for regional offices who can approve estimates from regional staff

**New Columns on `pest_control_estimates`:**
- `regional_marketing_approval_status` - pending/approved/rejected
- `regional_marketing_approved_by` - UUID of approver
- `regional_marketing_approved_at` - Timestamp of approval
- `requires_regional_marketing_approval` - Boolean auto-set based on discount/commission thresholds

**New Audit Table:**
- `regional_marketing_approvals` - Tracks all approval decisions with timestamps and comments

**Automatic Workflow Triggers:**
- Auto-determine if estimate needs approval (discount or commission > 10%)
- Auto-route to appropriate next step based on approval status

### 2. **API Endpoints Created**

#### **GET `/api/regional-marketing-approvals`**
- Fetches all estimates pending approval for a regional marketing head's location
- **Required params:** userId, userRole, userLocationId
- **Returns:** Array of estimates awaiting approval
- **Permissions:** Only regional-marketing-head role can access

**Example:**
```typescript
GET /api/regional-marketing-approvals?userId=abc123&userRole=regional-marketing-head&userLocationId=23
```

#### **PATCH `/api/regional-marketing-approvals/[id]`**
- Approves or rejects an estimate
- **Required params:** userId, action ("approve" or "reject"), notes (optional)
- **Optional params:** adjusted_discount_rate, adjusted_commission_rate
- **Actions:**
  - `approve` → Sets status to "draft_approved_by_regional_marketing" → Ready for JCR
  - `reject` → Returns to draft → Staff can revise and resubmit
- **Permissions:** Only regional marketing head from estimate's location

**Example:**
```typescript
PATCH /api/regional-marketing-approvals/123
{
  "userId": "abc123",
  "action": "approve",
  "notes": "Looks good, ready for JCR",
  "adjusted_discount_rate": 8
}
```

### 3. **Workflow Architecture**

#### **Complete Regional Marketing Estimate Flow:**

```
┌──────────────────────────────────────────────────┐
│ REGIONAL MARKETING STAFF (e.g., Tema Port)      │
├──────────────────────────────────────────────────┤
│                                                  │
│  1. View Pest Request (location-specific)       │
│  2. Generate Draft Estimate                      │
│     - Auto-checks if discount/commission > 10%  │
│     - Sets: requires_regional_marketing_approval │
│  3. Submit for approval                          │
│                                                  │
└────────────────┬─────────────────────────────────┘
                 │
                 │ Estimate pending approval
                 ▼
┌──────────────────────────────────────────────────┐
│ REGIONAL MARKETING HEAD (Tema Regional Head)    │
├──────────────────────────────────────────────────┤
│                                                  │
│  1. See dashboard with pending estimates        │
│     - GET /api/regional-marketing-approvals     │
│     - Only sees own location's estimates        │
│                                                  │
│  2. Review estimate details:                     │
│     - Discount rate                              │
│     - Commission rate                            │
│     - Client & amount information               │
│                                                  │
│  3. Make decision:                               │
│     ✅ APPROVE                                   │
│        - Optional: adjust discount/commission   │
│        - Status → "draft_approved_by_regional"  │
│        - Ready for JCR addition                 │
│        - Notification sent to staff             │
│                                                  │
│     ❌ REJECT                                    │
│        - Provide feedback notes                  │
│        - Status → "draft"                       │
│        - Staff receives notification            │
│        - Staff can revise and resubmit          │
│                                                  │
│  4. Approval recorded in audit table            │
│     - Who approved (user ID)                     │
│     - When (timestamp)                           │
│     - What decision (approved/rejected)          │
│     - Any feedback comments                      │
│                                                  │
└────────────────┬─────────────────────────────────┘
                 │
    ┌────────────┴────────────┐
    │                         │
    ▼ (if approved)           ▼ (if rejected)
    │                         │
┌───┴──────────────────┐  ┌──┴──────────────────┐
│ READY FOR JCR        │  │ BACK TO STAFF       │
├──────────────────────┤  ├────────────────────┤
│ Staff can now:       │  │ Staff receives:    │
│ - Add JCR number    │  │ - Rejection note   │
│ - Complete estimate  │  │ - Can revise       │
│ - Send to Regional   │  │ - Resubmit         │
│   Accounts team      │  │                    │
└──────────────────────┘  └────────────────────┘
```

### 4. **Key Features**

#### **A. Location-Based Autonomy**
- Regional marketing head can **only** approve estimates from their location
- Automatic location filtering prevents cross-location approvals
- Each region operates independently

#### **B. Automatic Approval Routing**
- System auto-determines if approval is needed based on thresholds
- Discount > 10% OR Commission > 10% = Requires approval
- Can be adjusted by regional head if needed

#### **C. Audit Trail**
- Complete record of all approvals in `regional_marketing_approvals` table
- Tracks: who approved, when, what decision, any notes
- Supports compliance and process transparency

#### **D. Notification System**
- Staff receives notification when estimate approved/rejected
- In-app notification + email sent automatically
- Includes clear next steps and feedback

#### **E. Optional Rate Adjustment**
- Regional marketing head can approve with adjusted discount/commission rates
- Useful for negotiated deals or special circumstances
- All adjustments are tracked

### 5. **Permission Model**

```
Regional Marketing Head (regional-marketing-head)
├─ Can view pending approvals for their location
├─ Can approve or reject estimates
├─ Can adjust discount/commission rates
├─ Can see approval history/audit trail
└─ CANNOT: Approve other locations' estimates

Regional Marketing Staff (marketing-regional)
├─ Can create draft estimates
├─ Submit to Regional Marketing Head for approval
├─ Can revise and resubmit if rejected
├─ Receive approval notifications
└─ Can add JCR after approval

Regional HOD
├─ Can view all operations in their region
├─ Can escalate to Director if needed
└─ Can override decisions if necessary
```

## 🚀 How to Use

### **For Regional Marketing Staff:**

1. **Create Estimate**
   - Generate a draft estimate for your location's pest request
   - System auto-checks if approval needed

2. **Submit for Approval**
   - Submit estimate (if discount/commission > 10%)
   - Your Regional Marketing Head receives notification

3. **Wait for Approval**
   - Check dashboard for approval status
   - Receive in-app notification and email

4. **If Approved:**
   - Click "Add JCR Number"
   - Complete the estimate
   - Send to Regional Accounts team

5. **If Rejected:**
   - Review feedback from Regional Marketing Head
   - Revise the estimate
   - Resubmit for approval

### **For Regional Marketing Head:**

1. **Access Approvals Dashboard**
   - Navigate to Regional Approvals section
   - See all pending estimates from your location
   - Sorted by date (newest first)

2. **Review Each Estimate**
   - View estimate details
   - Check discount/commission rates
   - Review client information
   - See prepared by (staff member name)

3. **Make Approval Decision**

   **To Approve:**
   - Click "Approve"
   - Optional: Adjust discount/commission rates
   - Add any comments
   - Confirm

   **To Reject:**
   - Click "Reject"
   - Provide feedback notes
   - Confirm

4. **Track Approvals**
   - View approval history
   - See who submitted, when, and current status
   - Filter by approval status

## 📊 Database Integration

### **Tables Used:**
- `pest_control_estimates` - Main estimate table with approval fields
- `regional_marketing_approvals` - Audit table for tracking decisions
- `user_profiles` - User information and role/location associations
- `roles` - Role definitions including new `regional-marketing-head`
- `locations` - Location/region information
- `notifications` - For sending approval notifications

### **Key Queries:**

**Get Pending Approvals for Regional Marketing Head:**
```sql
SELECT * FROM pest_control_estimates
WHERE location_id = $regional_head_location
  AND requires_regional_marketing_approval = true
  AND regional_marketing_approval_status = 'pending'
ORDER BY created_at DESC;
```

**Record Approval Decision:**
```sql
INSERT INTO regional_marketing_approvals 
  (estimate_id, approved_by, location_id, approval_status, approval_comments)
VALUES ($estimate_id, $user_id, $location_id, 'approved'/'rejected', $notes);
```

## 🔒 Security & Access Control

### **Permission Checks:**
- Only `regional-marketing-head` role can approve
- Must be from same location as the estimate
- User location verified on every API call
- Audit trail maintained for compliance

### **Data Isolation:**
- Each regional head only sees their location's estimates
- Cross-location approvals blocked
- Location filtering at database level

## 🔄 Integration with Existing Workflows

### **Doesn't Change:**
- Regional marketing staff can still generate estimates for all location requests (no assignment needed)
- Estimates automatically route to regional accounts after JCR added
- Regional accounts module unchanged
- Director escalation workflow unchanged

### **What's New:**
- Approval gate between estimate creation and JCR addition
- Optional adjustment of rates before approval
- Audit trail for all approvals
- Location-based approval workflow

## 📈 Threshold Management

Current threshold: **Discount > 10% OR Commission > 10%**

To change thresholds, update in SQL script:
```sql
-- Change approval threshold to 15%
-- Update check_if_regional_approval_needed() function
-- Change: IF COALESCE(p_discount_rate, 0) > 10 OR COALESCE(p_commission_rate, 0) > 10
-- To: IF COALESCE(p_discount_rate, 0) > 15 OR COALESCE(p_commission_rate, 0) > 15
```

## 📝 Example Scenarios

### **Scenario 1: Estimate Approved Without Changes**
```
Staff (Tema): Creates estimate with 8% discount
System: No approval needed (8% < 10%)
Result: Estimate ready for JCR immediately
```

### **Scenario 2: Estimate Needs Approval**
```
Staff (Tema): Creates estimate with 12% discount
System: Requires approval (12% > 10%)
Marketing Head (Tema): Reviews and approves
Result: Staff notified, can add JCR
```

### **Scenario 3: Estimate Rejected for Revision**
```
Staff (Tema): Creates estimate with 15% commission
Marketing Head (Tema): Reviews and rejects
Notes: "Commission too high, client won't accept"
Staff: Revises to 9% commission
Result: Resubmits - now approved (9% < 10%)
```

### **Scenario 4: Rate Adjustment on Approval**
```
Staff (Tema): Creates estimate with 10% discount
Marketing Head (Tema): Approves but adjusts to 9%
Reason: "Standard discount for this client"
Result: Estimate saved with 9% discount, ready for JCR
```

## ✅ Verification Checklist

- [x] Regional marketing head role created
- [x] Approval status columns added to pest_control_estimates
- [x] Audit table created for approval tracking
- [x] Automatic threshold checking implemented
- [x] GET API for pending approvals
- [x] PATCH API for approving/rejecting
- [x] Location-based access control
- [x] Notifications on approval/rejection
- [x] Approval history tracking
- [x] Rate adjustment capability
- [x] Trigger functions for automation

## 🎯 Next Steps

To enable this feature for your regional marketing heads:

1. **Assign Role to Users:**
   - Assign `regional-marketing-head` role to regional office heads
   - Assign to correct location (Tema, Kumasi, Takoradi, etc.)

2. **Test Workflow:**
   - Create test estimate with discount > 10%
   - Regional head should see pending approval
   - Approve and verify notifications sent

3. **Train Staff:**
   - Regional marketing staff: now submit drafts for approval
   - Regional marketing heads: can now approve estimates
   - Regional accounts: unchanged workflow

4. **Monitor & Adjust:**
   - Track approval times
   - Adjust thresholds if needed
   - Refine process based on feedback

## 📞 Support

For issues or questions:
- Check approval history in `regional_marketing_approvals` table
- Verify role assignments in `user_profiles`
- Ensure location_id matches between user and estimate
- Check notifications table for approval notifications
