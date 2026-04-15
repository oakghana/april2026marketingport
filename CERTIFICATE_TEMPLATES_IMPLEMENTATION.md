# Certificate Template Implementation Guide

## Overview
This guide explains how to complete the 3-template certificate system.

## What's Already Done ✅

### 1. Frontend (GenerateCertificateDialog.tsx)
- ✅ Added `templateStyle` field to form state ("classic" | "modern" | "formal")
- ✅ Created template selection dropdown with descriptions
- ✅ Template value passed in API payload

### 2. Database Migration Files Created
- ✅ `ADD_TEMPLATE_STYLE_TO_CERTIFICATES.sql` - Adds template_style column
- ✅ `FIX_CARD_REQUEST_ID_TYPE.sql` - Fixes UUID error in card assignments

### 3. Logo Updates ✅
- ✅ All logo references updated to `/images/cocobod-logo.png`
- ✅ Updated in: invoices, estimates, payments, certificates, login, dashboards, layouts

### 4. Text Updates ✅
- ✅ Changed "MARKETING" to "COCOBOD" in `lib/pdf/certificate-generator.ts`

### 5. API Fixes ✅
- ✅ Fixed `params.id` Promise errors in certificate routes (Next.js 15 requirement)

## What Needs To Be Done 🔧

### Step 1: Run Database Migrations
Execute these SQL files in Supabase SQL Editor:

1. **ADD_TEMPLATE_STYLE_TO_CERTIFICATES.sql**
   - Adds `template_style` column to certificates table
   - Default value: 'classic'
   - Constraint: CHECK (template_style IN ('classic', 'modern', 'formal'))

2. **FIX_CARD_REQUEST_ID_TYPE.sql**
   - Changes `card_request_id` from INTEGER to UUID
   - Fixes "invalid input syntax for type integer" error

### Step 2: Update Certificate API to Accept templateStyle

**File:** `app/api/service-certificates/route.ts` (POST handler)

Add to the request body validation and database insert:

\`\`\`typescript
// Around line 135 in POST handler
const {
  estimateId,
  // ... other fields
  templateStyle = 'classic', // Add this
} = body

// Around line 180 in the insert
const { data: certificate, error: insertError } = await supabase
  .from("service_certificates")
  .insert({
    // ... other fields
    template_style: templateStyle, // Add this
  })
\`\`\`

**File:** `app/api/service-certificates/[id]/route.ts` (PUT handler)

Add to the update payload:

\`\`\`typescript
// Around line 170
if (body.templateStyle !== undefined) updatePayload.template_style = body.templateStyle
\`\`\`

### Step 3: Implement Template HTML Generation

**File:** `app/api/service-certificates/[id]/pdf/route.ts`

Create three functions for HTML generation:

\`\`\`typescript
function generateClassicTemplate(certificate: any, chemicalTreatments: any[], estimate: any) {
  // Current template (lines 510-590) - already exists
  // Centered header, traditional bordered layout
  return `<!-- Classic template HTML -->`
}

function generateModernTemplate(certificate: any, chemicalTreatments: any[], estimate: any) {
  // NEW: Modern template with:
  // - Logo on top-left
  // - Gradient accent bar
  // - Two-column layout for details
  // - Clean sans-serif fonts
  // - Minimal borders
  return `<!-- Modern template HTML -->`
}

function generateFormalTemplate(certificate: any, chemicalTreatments: any[], estimate: any) {
  // NEW: Formal template with:
  // - Letterhead style with logo top-right
  // - Company info in header
  // - Justified text alignment
  // - Signature blocks at bottom
  // - Serif fonts
  return `<!-- Formal template HTML -->`
}
\`\`\`

Then update the HTML generation logic (around line 200):

\`\`\`typescript
const templateStyle = certificate.template_style || 'classic'

let certificateHTML
switch (templateStyle) {
  case 'modern':
    certificateHTML = generateModernTemplate(certificate, chemicalTreatments, estimate)
    break
  case 'formal':
    certificateHTML = generateFormalTemplate(certificate, chemicalTreatments, estimate)
    break
  default:
    certificateHTML = generateClassicTemplate(certificate, chemicalTreatments, estimate)
}
\`\`\`

### Template Design Specifications

#### Classic Template (Current)
- Centered header with logo
- Traditional bordered sections
- Certificate title centered
- License number prominent
- Service details in rows

#### Modern Template (New)
\`\`\`css
/* Key styles for modern template */
.modern-header {
  display: flex;
  align-items: center;
  border-bottom: 4px solid;
  border-image: linear-gradient(to right, #D4A574, #1a5490) 1;
}

.modern-logo {
  width: 80px;
  height: 80px;
  margin-right: 20px;
}

.modern-details {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}
\`\`\`

#### Formal Template (New)
\`\`\`css
/* Key styles for formal template */
.formal-letterhead {
  display: flex;
  justify-content: space-between;
  border-bottom: 2px solid #333;
  padding-bottom: 20px;
}

.formal-logo {
  width: 100px;
  float: right;
}

.formal-signature-block {
  display: flex;
  justify-content: space-between;
  margin-top: 60px;
}

.formal-body {
  font-family: 'Georgia', serif;
  text-align: justify;
  line-height: 1.8;
}
\`\`\`

## Testing Checklist

After implementation:

- [ ] Run both SQL migrations in Supabase
- [ ] Test creating certificate with each template:
  - [ ] Classic template
  - [ ] Modern template
  - [ ] Formal template
- [ ] Test regenerating existing certificate with different template
- [ ] Verify logo appears correctly in all templates
- [ ] Verify "COCOBOD" text appears (not "MARKETING")
- [ ] Test PDF printing from browser
- [ ] Test on different browsers (Chrome, Firefox, Safari)

## Template HTML Starter (For Modern)

\`\`\`html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Certificate - Modern</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      padding: 40px;
    }
    .modern-container {
      max-width: 800px;
      margin: 0 auto;
      border: 1px solid #e0e0e0;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    }
    .modern-header {
      display: flex;
      align-items: center;
      padding: 30px;
      border-bottom: 4px solid;
      border-image: linear-gradient(to right, #D4A574 0%, #1a5490 100%) 1;
      background: linear-gradient(to bottom, #ffffff 0%, #f8f9fa 100%);
    }
    .modern-logo {
      width: 80px;
      height: 80px;
      margin-right: 20px;
    }
    .modern-title {
      flex: 1;
    }
    .modern-company-name {
      font-size: 24px;
      font-weight: 700;
      color: #1a5490;
    }
    .modern-subtitle {
      font-size: 14px;
      color: #666;
      margin-top: 5px;
    }
    .modern-cert-title {
      font-size: 28px;
      font-weight: 800;
      color: #D4A574;
      margin-top: 10px;
    }
    .modern-content {
      padding: 40px 30px;
    }
    .modern-details-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      margin: 30px 0;
    }
    .modern-detail-card {
      background: #f8f9fa;
      padding: 15px;
      border-radius: 8px;
      border-left: 4px solid #D4A574;
    }
    .modern-label {
      font-size: 12px;
      color: #666;
      text-transform: uppercase;
      letter-spacing: 1px;
      margin-bottom: 5px;
    }
    .modern-value {
      font-size: 16px;
      font-weight: 600;
      color: #333;
    }
    /* Add more modern styles... */
  </style>
</head>
<body>
  <div class="modern-container">
    <div class="modern-header">
      <img src="/images/cocobod-logo.png" alt="COCOBOD" class="modern-logo">
      <div class="modern-title">
        <div class="modern-company-name">Quality Control Company Ltd</div>
        <div class="modern-subtitle">COCOBOD</div>
        <div class="modern-cert-title">Service Certificate</div>
      </div>
    </div>
    <div class="modern-content">
      <!-- Certificate content here -->
    </div>
  </div>
</body>
</html>
\`\`\`

## Files Modified in This Session

1. ✅ `components/certificates/GenerateCertificateDialog.tsx` - Added template selector
2. ✅ `lib/pdf/certificate-generator.ts` - Changed MARKETING to COCOBOD
3. ✅ `app/api/service-certificates/[id]/route.ts` - Fixed params.id Promise
4. ✅ `app/api/marketing/certificates/[id]/route.ts` - Fixed params.id Promise
5. ✅ 10+ logo reference files updated

## Next Developer Steps

1. Run SQL migrations
2. Update POST/PUT handlers to accept templateStyle
3. Implement 3 HTML template functions
4. Test each template
5. Commit and deploy

---

**Note:** The complete HTML templates for Modern and Formal styles would each be 100-150 lines of HTML/CSS. They should follow the design specifications above while maintaining the same data structure as the Classic template.
