# Marketing Module Complete Fix - Nov 21, 2025

## Issues Fixed

### 1. Head Office Marketing Head Approval Permission Error ✅
**Problem**: Eric Ansah (HO Marketing Head) getting "Insufficient permissions" when approving estimates
**Fix**: Updated role normalization in `/api/estimates/approvals/[id]/route.ts` to properly recognize `marketing-head-office` role

### 2. Job Description Dropdown for Estimates (IN PROGRESS)
**Requirement**: Add dropdown for EXACT DESCRIPTION OF JOB DONE with options:
- SPRAYING
- FOGGING  
- FUMIGATION
- DERRATING
- TERMITE CONTROL

Selected options should show checkmarks (✓) on:
- Draft estimate view
- Print version
- PDF version
- Final estimate sent to accounts

**Implementation Required**:
1. Add `job_descriptions` JSONB column to `estimates_table`
2. Add multi-select checkbox component in estimate generation form
3. Display selected job types with checkmarks in estimate view/PDF

### 3. Protocol Service View Page
**Problem**: Not showing saved protocol requests
**Fix Required**: Ensure API endpoint returns all protocol requests for the current user

### 4. Flight/Card/Hotel Request Metrics
**Problem**: No notification counts for these request types
**Fix Required**: Add colored badges/counts in sidebar for pending requests

### 5. Post-Approval Workflow  
**Problem**: After HO approval, estimates should return to staff for JCR addition
**Current State**: Partially implemented - JCR field becomes editable after approval
**Enhancement Needed**: Add clear workflow indicator and notification

### 6. Card Request Amount Display
**Problem**: Amount not displaying with correct currency format
**Fix Required**: Check card view page currency formatting

### 7. Non-Pest Service View Pages
**Problem**: Challenges with view pages for meetings, flights, hotels, cards, protocol
**Fix Required**: Create/fix individual view pages for each service type

## Database Migration Needed

\`\`\`sql
-- Add job descriptions to estimates
ALTER TABLE estimates_table
  ADD COLUMN IF NOT EXISTS job_descriptions JSONB DEFAULT '[]'::jsonb;

COMMENT ON COLUMN estimates_table.job_descriptions IS 'Array of selected job types: SPRAYING, FOGGING, FUMIGATION, DERRATING, TERMITE CONTROL';
\`\`\`

## Files Modified

1. `app/api/estimates/approvals/[id]/route.ts` - Fixed permission check ✅
2. `app/dashboard/card-requests/[id]/edit/page.tsx` - Marketing lock implemented ✅
3. `app/api/card-requests/[id]/route.ts` - Marketing status workflow ✅

## Next Steps

1. Run SQL migration for job_descriptions column
2. Add job description multi-select to estimate generation form
3. Update estimate PDF/print templates to show checkmarks
4. Fix protocol service view page data loading
5. Add request counts to sidebar notifications
6. Fix card amount currency display
7. Audit all service view pages
