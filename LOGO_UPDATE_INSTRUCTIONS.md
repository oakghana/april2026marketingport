# QCC Logo Update Instructions

## Required Action
**IMPORTANT:** Please save the new QCC logo image (the circular cocoa pods design) to these locations:

1. **Main Logo:**
   - Save as: `public/qcc-logo.png`
   - Format: PNG with transparent background
   - Recommended size: 512x512px or higher

2. **Circular Logo (for favicons):**
   - Save as: `public/logo-circle.png`
   - Format: PNG with transparent background
   - Recommended size: 512x512px

## Logo Locations in Codebase

The following files have been updated to reference the new logo:

### Frontend Pages:
- ✅ `app/layout.tsx` - Favicon and Apple icon
- `app/dashboard/estimates/view/[id]/page.tsx` - Estimate header
- `app/dashboard/payments/summary/page.tsx` - Payment summary header
- `app/dashboard/payments/reminders/page.tsx` - Payment reminder header

### PDF Generation:
- `app/api/pest-control-estimates/[id]/pdf/route.ts` - Estimate PDFs
- `app/api/payments/[id]/receipt/pdf/route.ts` - Receipt PDFs
- `app/api/invoices/[id]/pdf/route.ts` - Invoice PDFs
- `lib/payment-pdf.tsx` - Payment PDF template
- `lib/pdf-templates.tsx` - General PDF templates

### Dashboard Components:
- `components/dashboard/marketing-dashboard.tsx` - Marketing dashboard header
- `components/dashboard/dashboard-layout.tsx` - Main layout sidebar

## After Saving the Logo

Run this command to convert the logo to base64 for PDF use:
\`\`\`bash
node convert-logo-to-base64.js
\`\`\`

This will generate the base64 encoded version needed for PDF generation.

## Verification

After saving the logo files, verify they appear correctly on:
1. Browser tab (favicon)
2. Dashboard sidebar
3. PDF exports (estimates, invoices, receipts)
4. Payment summary pages
