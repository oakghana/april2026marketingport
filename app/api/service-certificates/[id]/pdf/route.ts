import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = getSupabaseAdminClient()

    // Fetch certificate without FK relationships
    const { data: certificate, error } = await supabase
      .from("service_certificates")
      .select("*")
      .eq("id", id)
      .single()

    if (error || !certificate) {
      console.error("[Certificate PDF] Certificate fetch error:", error)
      return NextResponse.json({ error: "Certificate not found" }, { status: 404 })
    }

    // Fetch related data separately to avoid FK relationship issues
    const [estimateResult, preparedByResult] = await Promise.all([
      certificate.estimate_id 
        ? supabase
            .from("estimates_table")
            .select(`
              id,
              estimate_number,
              jcr_number,
              total_amount,
              chemicals_used,
              location_id
            `)
            .eq("id", certificate.estimate_id)
            .single()
        : Promise.resolve({ data: null }),
      certificate.prepared_by
        ? supabase
            .from("user_profiles")
            .select("id, full_name, email")
            .eq("id", certificate.prepared_by)
            .single()
        : Promise.resolve({ data: null })
    ])

    // Fetch location if estimate exists
    let locationResult = { data: null }
    if (estimateResult.data?.location_id) {
      locationResult = await supabase
        .from("locations")
        .select("id, name, type, region")
        .eq("id", estimateResult.data.location_id)
        .single()
    }

    // Combine the data
    const enrichedCertificate = {
      ...certificate,
      estimate: estimateResult.data ? {
        ...estimateResult.data,
        location: locationResult.data
      } : null,
      prepared_by_profile: preparedByResult.data
    }

    if (!enrichedCertificate.estimate) {
      console.error("[Certificate PDF] No estimate found for certificate")
      return NextResponse.json({ error: "Estimate not found for certificate" }, { status: 404 })
    }

    // Generate HTML for certificate
    const html = generateCertificateHTML(enrichedCertificate)

    // Return HTML with print styling
    return new NextResponse(html, {
      headers: {
        "Content-Type": "text/html",
      },
    })
  } catch (error: any) {
    console.error("[Certificate HTML] Error:", error)
    return NextResponse.json({ error: error.message || "Failed to generate certificate" }, { status: 500 })
  }
}

function generateCertificateHTML(certificate: any): string {
  const estimate = certificate.estimate
  const chemicalTreatments = Array.isArray(certificate.chemical_treatments)
    ? certificate.chemical_treatments
    : []
  const serviceAgainst = Array.isArray(certificate.service_against)
    ? certificate.service_against
    : []

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Service Certificate - ${certificate.certificate_number}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: 'Georgia', 'Times New Roman', serif;
      padding: 20px;
      background: linear-gradient(135deg, #f5f7fa 0%, #e8edf2 100%);
    }
    
    .certificate {
      max-width: 850px;
      margin: 0 auto;
      border: 8px solid #6B4423;
      border-radius: 20px;
      padding: 50px;
      background: linear-gradient(to bottom, #ffffff 0%, #fefdf8 100%);
      box-shadow: 0 10px 40px rgba(0,0,0,0.15), inset 0 0 0 2px #D4A574;
      position: relative;
    }
    
    .certificate::before {
      content: '';
      position: absolute;
      top: 15px;
      left: 15px;
      right: 15px;
      bottom: 15px;
      border: 1px solid #D4A574;
      border-radius: 12px;
      pointer-events: none;
    }
    
    .header {
      text-align: center;
      border-bottom: 4px double #6B4423;
      padding-bottom: 30px;
      margin-bottom: 35px;
      position: relative;
    }
    
    .company-logo {
      width: 130px;
      height: 130px;
      margin: 0 auto 20px;
      object-fit: contain;
      display: block;
      filter: drop-shadow(0 4px 8px rgba(0,0,0,0.1));
    }
    
    .company-name {
      font-size: 26px;
      font-weight: 700;
      color: #6B4423;
      margin-bottom: 8px;
      text-transform: uppercase;
      letter-spacing: 2px;
      line-height: 1.3;
    }
    
    .company-subtitle {
      font-size: 14px;
      color: #8B7355;
      margin-bottom: 15px;
      font-weight: 500;
      letter-spacing: 1px;
    }
    
    .certificate-title {
      font-size: 32px;
      font-weight: 700;
      background: linear-gradient(135deg, #D4A574 0%, #B8935F 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      margin-top: 20px;
      text-transform: uppercase;
      letter-spacing: 3px;
      text-shadow: 2px 2px 4px rgba(0,0,0,0.05);
    }
    
    .license-number {
      font-size: 12px;
      color: #8B7355;
      margin-top: 12px;
      font-weight: 600;
      letter-spacing: 0.5px;
    }
    
    .intro-text {
      text-align: center;
      font-size: 15px;
      color: #4A4A4A;
      margin: 25px 0;
      font-style: italic;
      font-weight: 500;
      line-height: 1.6;
    }
    
    .details-section {
      background: linear-gradient(135deg, #fdfcf8 0%, #faf9f5 100%);
      border: 2px solid #D4A574;
      border-radius: 15px;
      padding: 30px;
      margin: 30px 0;
      box-shadow: 0 4px 15px rgba(107, 68, 35, 0.08);
    }
    
    .detail-row {
      display: flex;
      padding: 12px 0;
      border-bottom: 1px dashed #D4A574;
      align-items: center;
    }
    
    .detail-row:last-child {
      border-bottom: none;
    }
    
    .detail-label {
      font-weight: 700;
      color: #6B4423;
      width: 200px;
      flex-shrink: 0;
      font-size: 14px;
      letter-spacing: 0.5px;
    }
    
    .detail-value {
      color: #4A4A4A;
      flex: 1;
      font-size: 15px;
      font-weight: 500;
    }
    
    .services-section {
      margin: 30px 0;
    }
    
    .section-title {
      font-size: 18px;
      font-weight: 700;
      color: #6B4423;
      margin-bottom: 15px;
      padding-bottom: 10px;
      border-bottom: 3px solid #D4A574;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    
    .service-list {
      background: white;
      border: 2px solid #e0e0e0;
      border-radius: 8px;
      padding: 15px;
    }
    
    .service-item {
      padding: 8px 12px;
      color: #333;
      font-weight: 500;
      font-size: 14px;
      display: flex;
      align-items: center;
      border-radius: 4px;
      transition: all 0.2s;
    }
    
    .chemical-table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
      margin-top: 15px;
      background: white;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 2px 10px rgba(107, 68, 35, 0.08);
    }
    
    .chemical-table th {
      background: linear-gradient(135deg, #6B4423 0%, #8B5A3C 100%);
      color: white;
      padding: 14px 16px;
      text-align: left;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.5px;
      text-transform: uppercase;
    }
    
    .chemical-table td {
      padding: 12px 16px;
      border-bottom: 1px solid #F0E5D8;
      font-size: 13px;
      color: #4A4A4A;
      font-weight: 500;
    }
    
    .chemical-table tr:last-child td {
      border-bottom: none;
    }
    
    .chemical-table tbody tr:nth-child(even) {
      background: linear-gradient(to right, #fdfcf8 0%, #ffffff 100%);
    }
    
    .chemical-table tbody tr:hover {
      background: #FFF9F0;
    }
    
    .dates-section {
      display: flex;
      justify-content: space-between;
      margin: 35px 0;
      gap: 25px;
    }
    
    .date-box {
      flex: 1;
      background: linear-gradient(135deg, #fdfcf8 0%, #ffffff 100%);
      border: 3px solid #D4A574;
      border-radius: 15px;
      padding: 20px;
      text-align: center;
      box-shadow: 0 4px 15px rgba(107, 68, 35, 0.08);
    }
    
    .date-label {
      font-size: 13px;
      color: #8B7355;
      margin-bottom: 8px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    
    .date-value {
      font-size: 18px;
      font-weight: 700;
      color: #6B4423;
      font-family: 'Georgia', serif;
    }
    
    .signature-section {
      margin-top: 50px;
      text-align: center;
    }
    
    .signature-line {
      width: 280px;
      border-top: 3px solid #6B4423;
      margin: 45px auto 12px;
    }
    
    .signature-title {
      font-size: 15px;
      font-weight: 700;
      color: #6B4423;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    
    .footer {
      text-align: center;
      margin-top: 40px;
      padding-top: 25px;
      border-top: 3px double #6B4423;
    }
    
    .cert-number {
      font-size: 12px;
      color: #8B7355;
      font-weight: 700;
      letter-spacing: 0.5px;
    }
    
    .company-info {
      font-size: 11px;
      color: #A89582;
      margin-top: 8px;
      line-height: 1.6;
      font-weight: 500;
    }
    
    @media print {
      body {
        margin: 0;
        padding: 0;
        background: white;
      }
      .action-bar {
        display: none !important;
      }
      .certificate {
        box-shadow: none;
        border-radius: 0;
        page-break-inside: avoid;
      }
    }
    
    .action-bar {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      background: linear-gradient(135deg, #6B4423 0%, #8B5A3C 100%);
      padding: 15px 30px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      z-index: 1000;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    
    .action-bar-title {
      color: white;
      font-size: 18px;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    
    .action-buttons {
      display: flex;
      gap: 12px;
    }
    
    .action-btn {
      padding: 10px 20px;
      border: none;
      border-radius: 6px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    
    .btn-print {
      background: white;
      color: #1a5490;
      box-shadow: 0 2px 6px rgba(0,0,0,0.1);
    }
    
    .btn-print:hover {
      background: #f8f9fa;
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(0,0,0,0.2);
    }
    
    .btn-download {
      background: linear-gradient(135deg, #D4A574 0%, #B8935F 100%);
      color: white;
      box-shadow: 0 2px 6px rgba(0,0,0,0.1);
    }
    
    .btn-download:hover {
      background: linear-gradient(135deg, #B8935F 0%, #9E7A4A 100%);
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(0,0,0,0.2);
    }
    
    .btn-close {
      background: rgba(255,255,255,0.1);
      color: white;
      border: 1px solid rgba(255,255,255,0.3);
    }
    
    .btn-close:hover {
      background: rgba(255,255,255,0.2);
    }
    
    body {
      padding-top: 80px;
    }
  </style>
</head>
<body>
  <div class="action-bar">
    <div class="action-bar-title">
      <span>🏆</span>
      <span>Service Certificate Preview</span>
    </div>
    <div class="action-buttons">
      <button class="action-btn btn-print" onclick="window.print()">
        <span>🖨️</span>
        <span>Print Certificate</span>
      </button>
      <button class="action-btn btn-download" onclick="window.print()">
        <span>📥</span>
        <span>Download PDF</span>
      </button>
      <button class="action-btn btn-close" onclick="window.close()">
        <span>✕</span>
      </button>
    </div>
  </div>
  <div class="certificate">
    <div class="header">
      <img src="/images/cocobod-logo.png" alt="COCOBOD Logo" class="company-logo" />
      <div class="company-name">Quality Control Company Ltd</div>
      <div class="company-subtitle">Marketing</div>
      <div class="certificate-title">Pest Control Certificate</div>
      <div class="license-number">LICENCE NO: ${certificate.license_number || 'EPA/CCMC/GAR/LCO-697/25'}</div>
    </div>
    
    <div class="intro-text">
      We hereby certify that the premises with the following details have been treated:
    </div>
    
    <div class="details-section">
      <div class="detail-row">
        <div class="detail-label">Name of Client:</div>
        <div class="detail-value">${certificate.client_name}</div>
      </div>
      <div class="detail-row">
        <div class="detail-label">Location:</div>
        <div class="detail-value">${certificate.client_location || 'Accra'}</div>
      </div>
      <div class="detail-row">
        <div class="detail-label">House Number/GPS:</div>
        <div class="detail-value">${certificate.house_number || 'N/A'}</div>
      </div>
    </div>
    
    <!-- Job description section removed - only shown on estimates, not certificates -->
    
    ${chemicalTreatments.length > 0 ? `
    <div class="services-section">
      <div class="section-title">Chemical Treatments Applied</div>
      <table class="chemical-table">
        <thead>
          <tr>
            <th>Chemical Name</th>
            <th>Application Against</th>
          </tr>
        </thead>
        <tbody>
          ${chemicalTreatments.map(chem => `
            <tr>
              <td>${chem.name || 'N/A'}</td>
              <td>${chem.against || 'N/A'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
    ` : ''}
    
    <div class="dates-section">
      <div class="date-box">
        <div class="date-label">Date of Issue</div>
        <div class="date-value">${formatDate(certificate.services_effective_from)}</div>
      </div>
      <div class="date-box">
        <div class="date-label">Date of Expiry</div>
        <div class="date-value">${formatDate(certificate.services_effective_to)}</div>
      </div>
    </div>
    
    <div class="signature-section">
      ${certificate.managing_director_signature_url ? `
        <img src="${certificate.managing_director_signature_url}" alt="MD Signature" style="max-width: 200px; max-height: 80px; margin: 0 auto 10px; display: block;" />
      ` : ''}
      <div class="signature-line"></div>
      <div class="signature-title">Managing Director</div>
    </div>
    
    <div class="footer">
      <div class="cert-number">Cert Serial: ${certificate.certificate_number}</div>
      <div class="company-info">
        P.O BOX M54, ACCRA | www.qccgh.com | info@qccgh.com | GA-105-8378 / +233-571-461-114
      </div>
    </div>
  </div>
</body>
</html>
  `
}

function formatDate(dateString: string | null): string {
  if (!dateString) return "N/A"
  const date = new Date(dateString)
  return date.toLocaleDateString("en-GB", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
}
