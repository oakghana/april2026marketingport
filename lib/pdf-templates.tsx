import { COMPANY_LOGO_BASE64 } from "./logo-base64"

// COCOBOD Logo path
const COCOBOD_LOGO = "/images/cocobod-logo.png"

export interface PestRequestData {
  id: string
  fullName: string
  designation?: string
  department?: string
  facilitiesToBeTreated: string
  location: string
  services: {
    insectControl?: boolean
    rodentControl?: boolean
    reptileControl?: boolean
    other?: string
  }
  allServiceNames?: string[] // Add array of all actual service names
  dateRequired: string
  telephone: string
  hodName?: string
  hodSignatureDate?: string
  applicantSignatureDate: string
  isStaff: boolean
}

export interface BusinessCardRequestData {
  id: string
  requestNumber?: string
  requestingStaff: string
  rank: string
  department: string
  location: string
  dateTime: string
  corporatePostpaid: string
  personalNumber: string
  landlineNumber: string
  corporateEmail: string
  personalEmail: string
  remarks: string
  purpose?: string
  cardType?: string
  quantity?: string
  urgency?: string
  designNotes?: string
  estimatedCost?: number | string
  status?: string
}

export interface MeetingRequestData {
  id: string
  requestNumber?: string
  department: string
  meetingDate: string
  meetingTime?: string
  requireWater: boolean
  requireSnack: boolean
  requireLunch: boolean
  requireChocolate: boolean
  numberOfPeople: number
  durationHours?: number
  purpose?: string
  title?: string
  agenda?: string
  status: string
  createdAt?: string
}

export interface BusinessCardRequestSource {
  id: string
  request_number?: string
  employee_name?: string
  job_title?: string
  department?: string
  quantity?: string | number
  phone?: string
  email?: string
  card_type?: string
  urgency?: string
  purpose?: string
  design_notes?: string
  amount?: number | string
  status?: string
  created_at?: string
  location?: string
}

const toDisplayText = (value: unknown, fallback = "") => {
  const cleaned = String(value ?? "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()

  if (!cleaned) return fallback

  return cleaned.replace(/\b\w/g, (char) => char.toUpperCase())
}

export function buildBusinessCardPDFData(request: BusinessCardRequestSource): BusinessCardRequestData {
  const submittedAt = request.created_at ? new Date(request.created_at) : null
  const validSubmittedAt = submittedAt && !Number.isNaN(submittedAt.getTime())

  return {
    id: request.id,
    requestNumber: request.request_number || `CARD-${String(request.id).slice(0, 8).toUpperCase()}`,
    requestingStaff: String(request.employee_name || "").trim(),
    rank: String(request.job_title || "").trim(),
    department: String(request.department || "").trim(),
    location: String(request.location || "").trim(),
    dateTime: validSubmittedAt
      ? submittedAt.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })
      : "Not provided",
    corporatePostpaid: String(request.phone || "").trim(),
    personalNumber: "",
    landlineNumber: "",
    corporateEmail: String(request.email || "").trim(),
    personalEmail: "",
    remarks: String(request.design_notes || request.purpose || "").trim(),
    purpose: String(request.purpose || "").trim(),
    cardType: toDisplayText(request.card_type),
    quantity: String(request.quantity || "").trim(),
    urgency: toDisplayText(request.urgency, "Standard"),
    designNotes: String(request.design_notes || "").trim(),
    estimatedCost: request.amount || 0,
    status: toDisplayText(request.status, "Pending"),
  }
}

export function generatePestControlPDF(data: PestRequestData): string {
  // Use allServiceNames if provided, otherwise fall back to the old logic
  let servicesList: string[] = []

  if (data.allServiceNames && data.allServiceNames.length > 0) {
    servicesList = data.allServiceNames
  } else {
    if (data.services.insectControl) servicesList.push("Insect Control (Mosquitoes, Cockroaches, Termites, Ants, Flies, etc.)")
    if (data.services.rodentControl) servicesList.push("Rodent Control (Mice/Rats)")
    if (data.services.reptileControl) servicesList.push("Reptile Control (Snakes, Wall Gecko, Lizards)")
    if (data.services.other) servicesList.push(data.services.other)
  }

  const staffSection = data.isStaff
    ? `
      <div class="field-row">
        <div class="field-label">1. (a) Full Name</div>
        <div class="field-separator">:</div>
        <div class="field-value">${data.fullName || '-'}</div>
      </div>
      <div class="field-row indent">
        <div class="field-label">(b) Designation</div>
        <div class="field-separator">:</div>
        <div class="field-value">${data.designation || '-'}</div>
      </div>
      <div class="field-row indent">
        <div class="field-label">(c) Department/Subsidiary/Division</div>
        <div class="field-separator">:</div>
        <div class="field-value">${data.department || '-'}</div>
      </div>

      <div class="section-title" style="margin-top:12px">2. PREMISES TO BE TREATED</div>
      <div class="field-row indent">
        <div class="field-label">(a) Office/Residence</div>
        <div class="field-separator">:</div>
        <div class="field-value">&nbsp;</div>
      </div>
      <div class="field-row indent">
        <div class="field-label">(b) Location</div>
        <div class="field-separator">:</div>
        <div class="field-value">${data.location || '-'}</div>
      </div>
    `
    : `
      <div class="field-row">
        <div class="field-label">1. Full Name</div>
        <div class="field-separator">:</div>
        <div class="field-value">${data.fullName || '-'}</div>
      </div>
      <div class="field-row">
        <div class="field-label">2. Facilities To Be Treated</div>
        <div class="field-separator">:</div>
        <div class="field-value">${data.facilitiesToBeTreated || '-'}</div>
      </div>
      <div class="field-row">
        <div class="field-label">3. Location</div>
        <div class="field-separator">:</div>
        <div class="field-value">${data.location || '-'}</div>
      </div>
    `

  // Service types section - numbered for non-staff, lettered for staff
  const serviceTypeTitle = data.isStaff ? "3. TYPE OF SERVICE REQUIRED" : "3. TYPE OF SERVICE REQUIRED"
  const serviceItems = servicesList.map((service, index) => {
    const label = data.isStaff ? `${String.fromCharCode(73 + index)}.` : `${String.fromCharCode(73 + index)}.` // Roman numerals start at I
    return `<div class="service-item">${label}&nbsp;&nbsp;&nbsp;${service}</div>`
  }).join('')

  const approvalSection = data.isStaff
    ? `
      <div class="section" style="margin-top:18px">
        <div class="section-title">5. RECOMMENDED BY:</div>
        <div class="signature-row"><span class="signature-line"></span><span class="signature-date">DATE:</span><span class="signature-line short"></span></div>
        <div class="signature-title">Marketing Manager</div>

        <div class="section-title" style="margin-top:8px">6. NUMBER OF TIMES SERVED</div>
        <div class="signature-row"><span class="signature-line"></span></div>

        <div class="section-title" style="margin-top:12px">7. APPROVED BY:</div>
        <div class="signature-row"><span class="signature-line"></span><span class="signature-date">DATE:</span><span class="signature-line short"></span></div>
        <div class="signature-title">MD/DMD/DD-HR (QCC)</div>

        <div class="section-title" style="margin-top:12px">8. ACTION TAKEN BY:</div>
        <div class="signature-row"><span class="signature-line"></span><span class="signature-date">DATE:</span><span class="signature-line short"></span></div>
        <div class="signature-title">QUALITY CONTROL OFFICER</div>
      </div>
    `
    : `
      <div class="office-use-section" style="margin-top:24px; padding-top:18px; border-top: 2px solid #333;">
        <div class="section-title" style="font-weight:bold; text-decoration:underline; margin-bottom:12px;">OFFICE USE</div>
        
        <div class="field-row">
          <div class="field-label">RECOMMENDED BY:</div>
          <div class="field-separator"></div>
          <div class="field-value">
            <span class="signature-line-inline"></span>
            <span style="margin-left:40px;">DATE:</span>
            <span class="signature-line-inline short"></span>
          </div>
        </div>
        <div style="text-align:center; font-style:italic; margin-top:4px; margin-bottom:12px;">(Marketing Manager/H.O/Dep/QC/MD/CM)</div>

        <div class="field-row">
          <div class="field-label">5. Approved BY:</div>
          <div class="field-separator"></div>
          <div class="field-value">
            <span class="signature-line-inline"></span>
            <span style="margin-left:40px;">DATE:</span>
            <span class="signature-line-inline short"></span>
          </div>
        </div>
        <div style="text-align:center; font-style:italic; margin-top:4px; margin-bottom:12px;">(MD/DMD/DD-HR/QCM)</div>

        <div class="field-row">
          <div class="field-label">ACTION TAKEN BY:</div>
          <div class="field-separator"></div>
          <div class="field-value">
            <span class="signature-line-inline"></span>
            <span style="margin-left:40px;">DATE:</span>
            <span class="signature-line-inline short"></span>
          </div>
        </div>
        <div style="text-align:center; font-style:italic; margin-top:4px;">(QUALITY CONTROL OFFICER)</div>
      </div>
    `

  const hodSection = data.isStaff
    ? `
      <div class="field-row indent">
        <div class="field-label">(c) Name & Signature of Head Of Department</div>
        <div class="field-separator">:</div>
        <div class="field-value">${data.hodName || 'N/A'}</div>
      </div>
      <div class="field-row indent">
        <div class="field-label">Date</div>
        <div class="field-separator">:</div>
        <div class="field-value">&nbsp;</div>
      </div>
      <div class="field-row indent">
        <div class="field-label">(d)</div>
        <div class="field-separator">:</div>
        <div class="field-value">
          <div class="signature-row no-gap"><span class="signature-line"></span><span class="signature-date">DATE:</span><span class="signature-line short"></span></div>
          <div class="signature-title">(Signature of Exe. Dir/MD/Dir. G.S of COCOBOD or Subsidiary)</div>
        </div>
      </div>
    `
    : ''

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Pest Control Application - ${data.id}</title>
      <style>
        @page { size: A4; margin: 20mm; }
        body { 
          font-family: Arial, sans-serif; 
          line-height: 1.6; 
          color: #000;
          max-width: 800px;
          margin: 0 auto;
          padding: 20px;
        }
        .header {
          text-align: center;
          margin-bottom: 30px;
        }
        .logo {
          width: 80px;
          height: 80px;
          margin: 0 auto 15px;
        }
        .company-name {
          font-weight: bold;
          font-size: 14px;
          margin-bottom: 5px;
        }
        .title {
          font-weight: bold;
          text-decoration: underline;
          margin: 15px 0;
          font-size: 13px;
        }
        .subtitle {
          font-weight: bold;
          margin-bottom: 20px;
          font-size: 12px;
        }
        .section { margin-bottom: 20px; }
        .section-title { font-weight: bold; margin: 8px 0; font-size: 12px; }
        .field-row { display: table; width: 100%; margin-bottom: 6px; line-height: 1.6; }
        .field-row.indent .field-label { padding-left: 20px; }
        .field-label { display: table-cell; width: 50%; font-weight: bold; }
        .field-separator { display: table-cell; width: 20px; text-align: center; }
        .field-value { display: table-cell; width: 50%; }
        .signature-row { display: flex; align-items: baseline; gap: 10px; margin: 6px 0; }
        .signature-row.no-gap { gap: 10px; }
        .signature-line { flex: 1; border-bottom: 1px dotted #000; min-width: 220px; }
        .signature-line.short { max-width: 150px; }
        .signature-line-inline { display: inline-block; border-bottom: 1px dotted #000; min-width: 200px; }
        .signature-line-inline.short { min-width: 120px; }
        .signature-title { text-align: center; font-style: italic; font-size: 10px; margin-top: 3px; }
        .signature-date { font-weight: bold; white-space: nowrap; }
        .footer {
          margin-top: 50px;
          padding-top: 20px;
          border-top: 1px solid #ddd;
          display: flex;
          justify-content: space-between;
          font-size: 10px;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="logo">
          <img src="${COCOBOD_LOGO}" alt="COCOBOD Logo" style="width: 120px; height: 120px; object-fit: contain;" onerror="this.style.display='none'" />
        </div>
        <div style="margin-top: 20px;">
          <div class="company-name">QUALITY CONTROL COMPANY LIMITED</div>
        </div>
        <div>COCOBOD</div>
        <div>ACCRA</div>
        <div class="title">APPLICATION FOR PEST CONTROL SERVICES</div>
        <div class="subtitle">(${data.isStaff ? "COCOBOD STAFF" : "NON-STAFF"})</div>
      </div>

      ${staffSection}

      <div style="margin-bottom: 20px;">
        <div style="font-weight: bold; margin-bottom: 8px;">3. TYPE OF SERVICE REQUIRED</div>
        ${servicesList
          .map((service, index) => {
            const romanNumerals = ["I.", "II.", "III.", "IV.", "V.", "VI.", "VII.", "VIII.", "IX.", "X.", "XI.", "XII.", "XIII.", "XIV.", "XV."]
            const numeral = romanNumerals[index] || `${index + 1}.`
            return `<div style="display:flex; margin-bottom:4px; padding-left:20px;"><div style="width:40px">${numeral}</div><div style="flex:1; text-transform:uppercase;">${service}</div></div>`
          })
          .join("")}
      </div>

      <div style="margin-bottom: 20px;">
        <div style="font-weight: bold; margin-bottom: 8px;">${data.isStaff ? "4. (a) DATE AND TIME SERVICE REQUIRED" : "4. (a) DATE AND TIME SERVICE REQUIRED"}</div>
        ${data.isStaff ? `
        <div class="field-row indent">
          <div class="field-label">(b) Signature of Applicant</div>
          <div class="field-separator">:</div>
          <div class="field-value">
            <div class="signature-row no-gap"><span class="signature-line"></span><span class="signature-date">DATE:</span><span class="signature-line short"></span></div>
          </div>
        </div>
        ` : `
        <div class="field-row indent">
          <div class="field-label">(b) Signature of Applicant</div>
          <div class="field-separator">:</div>
          <div class="field-value">
            <span class="signature-line-inline"></span>
            <span style="margin-left:40px;">DATE : ${data.dateRequired || '2025-01-03'}</span>
          </div>
        </div>
        `}
        <div class="field-row indent">
          <div class="field-label">Telephone number</div>
          <div class="field-separator">:</div>
          <div class="field-value">${data.telephone || '-'}</div>
        </div>
        ${hodSection}
      </div>

      ${approvalSection}

      <div class="footer">
        <div>${data.isStaff ? "Staff" : "Non-Staff"}: Pests / Marketing Office : ${new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })} / ${new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true })}</div>
        <div>BY ISD</div>
      </div>
      
      <div style="text-align: center; margin-top: 20px; font-size: 10px;">
        SN : QCC/H.O/MKT/NS/OPT/SS-PT015-894-185
      </div>
    </body>
    </html>
  `
}

export function generateBusinessCardPDF(data: BusinessCardRequestData): string {
  const escapeHtml = (value: unknown) =>
    String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")

  const renderValue = (value: unknown, fallback = "Not provided") => {
    const cleaned = String(value ?? "").trim()
    return cleaned ? escapeHtml(cleaned) : `<span class="muted">${escapeHtml(fallback)}</span>`
  }

  const renderMultiline = (value: unknown, fallback = "No details supplied") => {
    const cleaned = String(value ?? "").trim()
    return cleaned
      ? escapeHtml(cleaned).replace(/\n/g, "<br />")
      : `<span class="muted">${escapeHtml(fallback)}</span>`
  }

  const formatCurrency = (value: unknown) => {
    const numeric = Number(value)
    return Number.isFinite(numeric) && numeric > 0
      ? new Intl.NumberFormat("en-GH", { style: "currency", currency: "GHS" }).format(numeric)
      : "Not specified"
  }

  const combinedPurpose = String(data.purpose || data.remarks || "").trim()

  const phoneContact = String(data.corporatePostpaid || "").trim()
  const emailContact = String(data.corporateEmail || "").trim()
  const hasLocation = Boolean(String(data.location || "").trim())

  const statusText = String(data.status || "pending").replace(/_/g, " ")

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Business Card Request - ${escapeHtml(data.requestNumber || data.id)}</title>
      <style>
        @page { size: A4; margin: 16mm; }
        body {
          font-family: Arial, sans-serif;
          line-height: 1.55;
          color: #111827;
          max-width: 210mm;
          margin: 0 auto;
          padding: 12px;
          font-size: 10.5pt;
        }
        .header {
          text-align: center;
          margin-bottom: 18px;
          border-bottom: 2px solid #14532d;
          padding-bottom: 12px;
        }
        .logo { margin: 0 auto 6px; }
        .company-name {
          font-weight: 700;
          font-size: 16px;
          margin-bottom: 6px;
          letter-spacing: 0.4px;
        }
        .title {
          font-weight: 700;
          font-size: 13px;
          margin: 6px 0;
          text-transform: uppercase;
        }
        .subtitle {
          font-weight: 700;
          font-size: 12px;
        }
        .meta-strip {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 10px;
          margin: 16px 0 18px;
        }
        .meta-box {
          border: 1px solid #bbf7d0;
          background: #f0fdf4;
          padding: 8px 10px;
          border-radius: 6px;
        }
        .meta-label {
          font-size: 8.5pt;
          font-weight: 700;
          color: #166534;
          margin-bottom: 2px;
          text-transform: uppercase;
        }
        .meta-value {
          font-size: 10pt;
          font-weight: 600;
          color: #111827;
        }
        .two-column {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
          margin-bottom: 16px;
        }
        .panel {
          border: 1px solid #d1d5db;
          border-radius: 8px;
          padding: 12px;
          background: #ffffff;
        }
        .section-title {
          font-weight: 700;
          font-size: 11pt;
          margin-bottom: 10px;
          padding-bottom: 5px;
          border-bottom: 1px solid #9ca3af;
          color: #111827;
          text-transform: uppercase;
        }
        .field-row {
          display: table;
          width: 100%;
          margin-bottom: 8px;
          page-break-inside: avoid;
        }
        .field-label {
          display: table-cell;
          width: 48%;
          font-weight: 700;
          padding-right: 8px;
          vertical-align: top;
          color: #374151;
        }
        .field-separator {
          display: table-cell;
          width: 14px;
          text-align: center;
          vertical-align: top;
        }
        .field-value {
          display: table-cell;
          width: 52%;
          vertical-align: top;
          word-break: break-word;
        }
        .note-box {
          border-left: 4px solid #14532d;
          background: #f9fafb;
          padding: 10px 12px;
          min-height: 42px;
          white-space: normal;
        }
        .muted {
          color: #6b7280;
          font-style: italic;
        }
        .signature-section {
          margin-top: 24px;
          border-top: 2px solid #14532d;
          padding-top: 14px;
        }
        .signature-row {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          gap: 8px;
          margin-bottom: 10px;
        }
        .signature-line {
          flex: 1;
          border-bottom: 1px dotted #374151;
          min-width: 120px;
        }
        .signature-label, .signature-date {
          font-weight: 700;
          white-space: nowrap;
        }
        .signature-title {
          text-align: center;
          font-style: italic;
          margin-top: 4px;
          margin-bottom: 16px;
          font-size: 9pt;
          color: #4b5563;
        }
        .footer {
          margin-top: 18px;
          padding-top: 10px;
          border-top: 1px solid #d1d5db;
          display: flex;
          justify-content: space-between;
          font-size: 8.5pt;
          color: #6b7280;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="logo">
          <img src="${COCOBOD_LOGO}" alt="COCOBOD Logo" style="width: 90px; height: 90px; object-fit: contain;" onerror="this.style.display='none'" />
        </div>
        <div class="company-name">QUALITY CONTROL COMPANY LIMITED</div>
        <div class="title">Marketing / Public Relations Department</div>
        <div class="subtitle">Business Card Request Form</div>
      </div>

      <div class="meta-strip">
        <div class="meta-box">
          <div class="meta-label">Request Number</div>
          <div class="meta-value">${renderValue(data.requestNumber || data.id)}</div>
        </div>
        <div class="meta-box">
          <div class="meta-label">Status</div>
          <div class="meta-value">${renderValue(statusText)}</div>
        </div>
        <div class="meta-box">
          <div class="meta-label">Submitted On</div>
          <div class="meta-value">${renderValue(data.dateTime)}</div>
        </div>
      </div>

      <div class="two-column">
        <div class="panel">
          <div class="section-title">Requesting Staff</div>
          <div class="field-row"><div class="field-label">Employee Name</div><div class="field-separator">:</div><div class="field-value">${renderValue(data.requestingStaff)}</div></div>
          <div class="field-row"><div class="field-label">Job Title</div><div class="field-separator">:</div><div class="field-value">${renderValue(data.rank)}</div></div>
          <div class="field-row"><div class="field-label">Department</div><div class="field-separator">:</div><div class="field-value">${renderValue(data.department)}</div></div>
          ${hasLocation ? `<div class="field-row"><div class="field-label">Location</div><div class="field-separator">:</div><div class="field-value">${renderValue(data.location)}</div></div>` : ""}
        </div>

        <div class="panel">
          <div class="section-title">Card Request Details</div>
          <div class="field-row"><div class="field-label">Card Type</div><div class="field-separator">:</div><div class="field-value">${renderValue(data.cardType)}</div></div>
          <div class="field-row"><div class="field-label">Quantity</div><div class="field-separator">:</div><div class="field-value">${renderValue(data.quantity)}</div></div>
          <div class="field-row"><div class="field-label">Urgency</div><div class="field-separator">:</div><div class="field-value">${renderValue(data.urgency)}</div></div>
          <div class="field-row"><div class="field-label">Estimated Cost</div><div class="field-separator">:</div><div class="field-value">${renderValue(formatCurrency(data.estimatedCost), "Not specified")}</div></div>
        </div>
      </div>

      <div class="panel" style="margin-bottom: 16px;">
        <div class="section-title">Contact Details</div>
        <div class="field-row"><div class="field-label">Phone Number</div><div class="field-separator">:</div><div class="field-value">${renderValue(phoneContact, "No phone contact supplied")}</div></div>
        <div class="field-row"><div class="field-label">Email Address</div><div class="field-separator">:</div><div class="field-value">${renderValue(emailContact, "No email supplied")}</div></div>
      </div>

      <div class="panel" style="margin-bottom: 16px;">
        <div class="section-title">Purpose / Management Brief</div>
        <div class="note-box">${renderMultiline(combinedPurpose, "No business justification supplied")}</div>
      </div>

      <div class="panel">
        <div class="section-title">Design Notes / Special Instructions</div>
        <div class="note-box">${renderMultiline(data.designNotes, "No special design instructions supplied")}</div>
      </div>

      <div class="signature-section">
        <div class="section-title">Management Action / Office Use</div>

        <div class="signature-row">
          <span class="signature-label">Recommended By</span>
          <div class="signature-line"></div>
          <span class="signature-date">Date</span>
          <div class="signature-line" style="max-width: 120px;"></div>
        </div>
        <div class="signature-title">Marketing Manager / Departmental Reviewer</div>

        <div class="signature-row">
          <span class="signature-label">Approved By</span>
          <div class="signature-line"></div>
          <span class="signature-date">Date</span>
          <div class="signature-line" style="max-width: 120px;"></div>
        </div>
        <div class="signature-title">MD / DMD / OPS</div>
      </div>

      <div class="footer">
        <div>Cards / Marketing Office : ${new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })} / ${new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true })}</div>
        <div>Generated for management review</div>
      </div>
    </body>
    </html>
  `
}

export interface BusinessCardReportPayload {
  requests: BusinessCardRequestSource[]
  summary?: {
    total?: number
    total_amount?: number
    by_status?: Record<string, number>
    by_card_type?: Record<string, number>
  }
  filters?: {
    status?: string
    startDate?: string
    endDate?: string
  }
  generatedAt?: string
}

export function generateBusinessCardReportPDF(payload: BusinessCardReportPayload): string {
  const escapeHtml = (value: unknown) =>
    String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")

  const formatCurrency = (value: unknown) => {
    const numeric = Number(value)
    return Number.isFinite(numeric) && numeric > 0
      ? new Intl.NumberFormat("en-GH", { style: "currency", currency: "GHS" }).format(numeric)
      : "GHS 0.00"
  }

  const generatedOn = new Date(payload.generatedAt || new Date().toISOString())
  const total = payload.summary?.total ?? payload.requests.length
  const pending = Object.entries(payload.summary?.by_status || {}).reduce((acc, [key, value]) => {
    return key.toLowerCase() === "pending" ? acc + Number(value || 0) : acc
  }, 0)
  const approved = Object.entries(payload.summary?.by_status || {}).reduce((acc, [key, value]) => {
    return ["approved", "completed"].includes(key.toLowerCase()) ? acc + Number(value || 0) : acc
  }, 0)

  const rows = payload.requests
    .slice(0, 18)
    .map((request) => {
      const requestNumber = request.request_number || `CARD-${String(request.id).slice(0, 8).toUpperCase()}`
      const submittedOn = request.created_at ? new Date(request.created_at).toLocaleDateString("en-GB") : "-"
      return `
        <tr>
          <td>${escapeHtml(requestNumber)}</td>
          <td>${escapeHtml(request.employee_name || "-")}</td>
          <td>${escapeHtml(request.job_title || "-")}</td>
          <td>${escapeHtml(request.department || "-")}</td>
          <td>${escapeHtml(toDisplayText(request.card_type, "-"))}</td>
          <td>${escapeHtml(String(request.quantity || "-"))}</td>
          <td>${escapeHtml(request.phone || "-")}</td>
          <td>${escapeHtml(request.email || "-")}</td>
          <td>${escapeHtml(toDisplayText(request.urgency, "-"))}</td>
          <td>${escapeHtml(request.purpose || "-")}</td>
          <td>${escapeHtml(request.design_notes || "-")}</td>
          <td>${escapeHtml(formatCurrency(request.amount || 0))}</td>
          <td>${escapeHtml(toDisplayText(request.status, "Pending"))}</td>
          <td>${escapeHtml(submittedOn)}</td>
        </tr>
      `
    })
    .join("")

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Business Card Report</title>
      <style>
        @page { size: A4 landscape; margin: 14mm; }
        body { font-family: Arial, sans-serif; color: #111827; padding: 12px; font-size: 10pt; }
        .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #14532d; padding-bottom: 10px; margin-bottom: 16px; }
        .brand { display: flex; align-items: center; gap: 12px; }
        .logo img { width: 62px; height: 62px; object-fit: contain; }
        .title { font-size: 18px; font-weight: 700; margin-bottom: 4px; }
        .subtitle { color: #4b5563; }
        .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px; }
        .summary-card { border: 1px solid #d1d5db; border-radius: 8px; padding: 10px; background: #f9fafb; }
        .summary-label { font-size: 8.5pt; font-weight: 700; color: #166534; text-transform: uppercase; margin-bottom: 4px; }
        .summary-value { font-size: 14pt; font-weight: 700; }
        .filters { margin-bottom: 12px; color: #4b5563; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid #d1d5db; padding: 8px; text-align: left; vertical-align: top; }
        th { background: #ecfdf5; color: #166534; font-weight: 700; }
        tr:nth-child(even) { background: #f9fafb; }
        .footer { display: flex; justify-content: space-between; margin-top: 14px; padding-top: 8px; border-top: 1px solid #d1d5db; font-size: 8.5pt; color: #6b7280; }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="brand">
          <div class="logo">
            <img src="${COCOBOD_LOGO}" alt="COCOBOD Logo" onerror="this.style.display='none'" />
          </div>
          <div>
            <div class="title">Business Card Request Report</div>
            <div class="subtitle">Professional summary generated from submitted card request forms</div>
          </div>
        </div>
        <div>${escapeHtml(generatedOn.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }))}</div>
      </div>

      <div class="summary">
        <div class="summary-card"><div class="summary-label">Total Requests</div><div class="summary-value">${escapeHtml(total)}</div></div>
        <div class="summary-card"><div class="summary-label">Pending</div><div class="summary-value">${escapeHtml(pending)}</div></div>
        <div class="summary-card"><div class="summary-label">Approved / Completed</div><div class="summary-value">${escapeHtml(approved)}</div></div>
        <div class="summary-card"><div class="summary-label">Estimated Value</div><div class="summary-value">${escapeHtml(formatCurrency(payload.summary?.total_amount || 0))}</div></div>
      </div>

      <div class="filters">
        Status: ${escapeHtml(toDisplayText(payload.filters?.status, "All"))}
        ${payload.filters?.startDate ? ` | Start: ${escapeHtml(payload.filters.startDate)}` : ""}
        ${payload.filters?.endDate ? ` | End: ${escapeHtml(payload.filters.endDate)}` : ""}
      </div>

      <table>
        <thead>
          <tr>
            <th>Request No.</th>
            <th>Employee Name</th>
            <th>Job Title</th>
            <th>Department</th>
            <th>Card Type</th>
            <th>Qty</th>
            <th>Phone</th>
            <th>Email</th>
            <th>Urgency</th>
            <th>Purpose</th>
            <th>Design Notes</th>
            <th>Cost</th>
            <th>Status</th>
            <th>Submitted</th>
          </tr>
        </thead>
        <tbody>
          ${rows || `<tr><td colspan="14" style="text-align:center;">No card request data available for this period.</td></tr>`}
        </tbody>
      </table>

      <div class="footer">
        <div>Source: Business card request form submissions</div>
        <div>Prepared for management review</div>
      </div>
    </body>
    </html>
  `
}

export function generateMeetingRequestPDF(data: MeetingRequestData): string {
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString)
      return date.toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' })
    } catch {
      return dateString
    }
  }

  const formatTime = (dateString: string) => {
    try {
      const date = new Date(dateString)
      return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
    } catch {
      return data.meetingTime || ''
    }
  }
  
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Protocol Service Request - ${data.requestNumber || data.id}</title>
      <style>
        @page { size: A4; margin: 20mm; }
        body { 
          font-family: Arial, sans-serif; 
          line-height: 1.6; 
          color: #000;
          max-width: 210mm;
          margin: 0 auto;
          padding: 20px;
          font-size: 11pt;
        }
        .header {
          text-align: center;
          margin-bottom: 30px;
        }
        .logo {
          width: 80px;
          height: 80px;
          margin: 0 auto 10px;
        }
        .company-name {
          font-weight: bold;
          font-size: 12pt;
          margin-bottom: 5px;
        }
        .subtitle {
          font-size: 10pt;
          margin-bottom: 3px;
        }
        .from-to-section {
          margin: 25px 0;
        }
        .from-to-row {
          margin-bottom: 8px;
        }
        .document-title {
          font-weight: bold;
          text-decoration: underline;
          margin: 20px 0 25px 0;
          font-size: 11pt;
        }
        .services-section {
          margin: 20px 0;
          line-height: 2;
        }
        .meeting-section {
          margin: 25px 0;
          font-weight: bold;
        }
        .meeting-details {
          margin: 15px 0;
          line-height: 1.8;
        }
        .signature-section {
          margin-top: 80px;
        }
        .signature-line {
          border-bottom: 1px dotted #000;
          display: inline-block;
          min-width: 300px;
          margin-left: 10px;
        }
        .footer {
          margin-top: 100px;
          display: flex;
          justify-content: space-between;
          font-size: 9pt;
        }
        .serial-number {
          text-align: center;
          margin-top: 20px;
          font-size: 9pt;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="logo">
          <img src="${COCOBOD_LOGO}" alt="COCOBOD Logo" style="width: 80px; height: 80px; object-fit: contain;" onerror="this.style.display='none'" />
        </div>
        <div class="company-name">QUALITY CONTROL COMPANY LIMITED</div>
        <div class="subtitle">(COCOBOD)</div>
        <div class="subtitle">P.O. BOX M54</div>
        <div class="subtitle">ACCRA</div>
      </div>

      <div class="from-to-section">
        <div class="from-to-row">
          <strong>FROM</strong>
          <span style="margin-left: 20px;">: ${data.department}</span>
        </div>
        <div class="from-to-row">
          <strong>TO</strong>
          <span style="margin-left: 50px;">: MANAGING DIRECTOR</span>
        </div>
      </div>

      <div class="document-title">REQUEST FOR PROTOCOL SERVICE</div>

      <div class="services-section">
        Kindly approve the provision of 
        Water [${data.requireWater ? '  ✓  ' : '     '}]
        Snack [${data.requireSnack ? '  ✓  ' : '     '}]
        ${(data.durationHours && data.durationHours > 4) ? `Lunch [${data.requireLunch ? '  ✓  ' : '     '}]` : ''}
        Chocolate [${data.requireChocolate ? '  ✓  ' : '     '}]
      </div>

      <div style="margin: 10px 0;">
        at the meeting/sitting as details below:
      </div>

      <div class="meeting-section">${data.purpose || data.title || 'MEETING'}</div>

      <div class="meeting-details">
        <div style="margin-bottom: 8px;">
          <span>Number of person(s) to be served</span>
          <span style="margin-left: 20px;">: ${data.numberOfPeople}</span>
        </div>
        <div>
          <span>Date(s) and time of Meeting</span>
          <span style="margin-left: 40px;">: ${formatDate(data.meetingDate)} and the meeting starts at ${formatTime(data.meetingDate)}</span>
        </div>
      </div>

      <div class="signature-section">
        <div style="margin-bottom: 10px;">
          Signature<span class="signature-line"></span>
        </div>
        <div>
          Name<span class="signature-line"></span>
        </div>
      </div>

      <div class="footer">
        <div>Meeting / Marketing Office : ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })} ${new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}</div>
        <div>BY ISD -Varshas2</div>
      </div>

      <div class="serial-number">
        SERIAL: QCC/COURTMARSHALL/09-912
      </div>
    </body>
    </html>
  `
}

export function openPDFInNewWindow(htmlContent: string, options?: { autoPrint?: boolean }) {
  const printWindow = window.open("", "_blank")
  if (!printWindow) {
    return
  }

  printWindow.document.write(htmlContent)
  printWindow.document.close()
  printWindow.focus()

  if (options?.autoPrint ?? true) {
    setTimeout(() => {
      printWindow.print()
    }, 250)
  }
}
