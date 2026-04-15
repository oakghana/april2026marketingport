import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
import { PDFDocument, rgb, StandardFonts } from "pdf-lib"
import fs from "fs"
import path from "path"

// Helper function to sanitize text for PDF (remove Unicode characters that WinAnsi can't encode)
function sanitizeForPDF(text: string): string {
  if (!text) return ""
  // Replace common Unicode characters with ASCII equivalents and strip anything non-ASCII
  return text
    .replace(/✓|✔|☑|✅/g, "[OK]")
    .replace(/✗|✘|☒|❌/g, "[X]")
    .replace(/•|●|◆|▪/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/—|–/g, "-")
    .replace(/…/g, "...")
    .replace(/[^\x00-\x7F]/g, "")
    .trim()
}

function sanitizeDeep<T>(value: T): T {
  if (typeof value === "string") {
    return sanitizeForPDF(value) as T
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeDeep(item)) as T
  }

  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {}
    for (const [key, val] of Object.entries(value)) {
      result[key] = sanitizeDeep(val)
    }
    return result as T
  }

  return value
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    console.log("[Estimate PDF] Generating PDF for estimate ID:", id)
    
    const supabase = getSupabaseAdminClient()

    // Fetch estimate from estimates_table using UUID with client relationship
    const { data: rawEstimate, error } = await supabase
      .from("estimates_table")
      .select(`
        *,
        client:clients(id, name, email, phone, address)
      `)
      .eq("id", id)
      .single()

    if (error) {
      console.error("[Estimate PDF] Database error:", error)
      return NextResponse.json({ 
        error: `Database error: ${error.message}. Details: ${error.details || 'None'}` 
      }, { status: 500 })
    }

    if (!rawEstimate) {
      console.error("[Estimate PDF] No estimate found with ID:", id)
      return NextResponse.json({ 
        error: `No estimate found with ID ${id}. Please ensure the estimate exists in the database.` 
      }, { status: 404 })
    }

    const estimate = sanitizeDeep(rawEstimate)

    console.log("[Estimate PDF] Estimate found:", {
      id: estimate.id,
      estimate_number: estimate.estimate_number,
      jcr_number: estimate.jcr_number,
      has_chemicals: Array.isArray(estimate.chemicals_used) && estimate.chemicals_used.length > 0
    })

    console.log("[Estimate PDF] Client from relationship:", estimate.client)
    console.log("[Estimate PDF] Client name:", estimate.client?.name)

    // Parse chemicals_used (JSONB column)
    const lineItems = Array.isArray(estimate.chemicals_used) ? estimate.chemicals_used : []
    
    // Get pest_request data separately
    let client = null
    let location = null
    let jcrNumber = estimate.jcr_number || "Pending"

    if (estimate.pest_request_id) {
      const { data: pestRequest } = await supabase
        .from("pest_requests")
        .select(`
          id,
          jcr_number,
          client_id,
          location_id
        `)
        .eq("id", estimate.pest_request_id)
        .single()

      if (pestRequest) {
        const safeRequest = sanitizeDeep(pestRequest)
        jcrNumber = safeRequest.jcr_number || estimate.jcr_number || "Pending"

        // Get client
        if (safeRequest.client_id) {
          const { data: clientData } = await supabase
            .from("clients")
            .select("id, name, email, phone, address")
            .eq("id", safeRequest.client_id)
            .single()
          client = sanitizeDeep(clientData)
        }

        // Get location
        if (safeRequest.location_id) {
          const { data: locationData } = await supabase
            .from("locations")
            .select("id, name, region")
            .eq("id", safeRequest.location_id)
            .single()
          location = sanitizeDeep(locationData)
        }
      }
    }

    // Get prepared by user details
    let preparedByName = "Marketing Staff"
    let preparedByEmail = ""
    let preparedByRole = ""
    
    if (estimate.prepared_by) {
      const { data: userData } = await supabase
        .from("user_profiles")
        .select(`
          id,
          full_name,
          email,
          role_id,
          roles (
            id,
            name,
            display_name
          )
        `)
        .eq("id", estimate.prepared_by)
        .single()

      if (userData) {
        const safeUser = sanitizeDeep(userData)
        preparedByName = safeUser.full_name || "Marketing Staff"
        preparedByEmail = safeUser.email || ""
        preparedByRole = (safeUser.roles as any)?.display_name || (safeUser.roles as any)?.name || ""
      }
    }

    // Create PDF in LANDSCAPE orientation
    const pdfDoc = await PDFDocument.create()
    const page = pdfDoc.addPage([841.89, 595.28]) // A4 Landscape
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

    const drawText = (text: string, options: Parameters<typeof page.drawText>[1]) => {
      const safeText = sanitizeForPDF(typeof text === "string" ? text : String(text ?? ""))
      page.drawText(safeText, options)
    }

    const { width, height } = page.getSize()
    let y = height - 40

    // Logo in top left corner
    try {
      const logoPath = path.join(process.cwd(), "public", "images", "cocobod-logo.png")
      if (fs.existsSync(logoPath)) {
        const logoImageBytes = fs.readFileSync(logoPath)
        const logoImage = await pdfDoc.embedPng(logoImageBytes)
        const logoDims = logoImage.scale(0.1)
        page.drawImage(logoImage, {
          x: 30,
          y: y - logoDims.height,
          width: logoDims.width,
          height: logoDims.height,
        })
      }
    } catch (logoError) {
      console.error("[Estimate PDF] Error loading logo:", logoError)
    }

    // Company header - left aligned after logo
    const headerX = 130
    drawText("QUALITY CONTROL COMPANY LIMITED", {
      x: headerX,
      y,
      size: 12,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    y -= 13
    drawText("(COCOBOD)", {
      x: headerX,
      y,
      size: 10,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    y -= 11
    drawText("P.O BOX M54, ACCRA", {
      x: headerX,
      y,
      size: 8,
      font,
      color: rgb(0, 0, 0),
    })
    y -= 10
    drawText("www.qccgh.com / info@qccgh.com", {
      x: headerX,
      y,
      size: 8,
      font,
      color: rgb(0, 0, 0),
    })
    y -= 10
    drawText("GA-105-8378 / +233-571-461-114", {
      x: headerX,
      y,
      size: 8,
      font,
      color: rgb(0, 0, 0),
    })

    // ESTIMATE title - right side
    y = height - 40
    const estimateTitle = "ESTIMATE"
    const estimateTitleWidth = fontBold.widthOfTextAtSize(estimateTitle, 16)
    page.drawText(estimateTitle, {
      x: width - 180,
      y,
      size: 16,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    
    y -= 15
    page.drawText("For Disinfestation Services", {
      x: width - 180,
      y,
      size: 9,
      font,
      color: rgb(0.3, 0.3, 0.3),
    })

    // Client and estimate details section
    y = height - 100
    
    // Left side - Region and Client
    page.drawText("REGION/FROM:", {
      x: 30,
      y,
      size: 9,
      font: fontBold,
      color: rgb(0.4, 0.4, 0.4),
    })
    y -= 13
    // Filter out "Head Office" - only show actual regional office names
    const regionName = sanitizeForPDF(
      (location?.name && location.name.toLowerCase() !== "head office" ? location.name : "") || ""
    )
    page.drawText(regionName, {
      x: 30,
      y,
      size: 10,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    
    y -= 18
    page.drawText("NAME OF CLIENT:", {
      x: 30,
      y,
      size: 9,
      font: fontBold,
      color: rgb(0.4, 0.4, 0.4),
    })
    y -= 13
    // Get client name from client relationship
    const clientName = sanitizeForPDF(estimate.client?.name || "Unknown Client")
    page.drawText(clientName, {
      x: 30,
      y,
      size: 10,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    
    // Use client_email from estimate or client table
    const clientEmail = sanitizeForPDF(estimate.client_email || client?.email || "")
    if (clientEmail) {
      y -= 11
      page.drawText(clientEmail, {
        x: 30,
        y,
        size: 8,
        font,
        color: rgb(0.5, 0.5, 0.5),
      })
    }

    // Right side - Date and JCR
    let rightY = height - 100
    page.drawText("Date:", {
      x: width - 200,
      y: rightY,
      size: 9,
      font: fontBold,
      color: rgb(0.4, 0.4, 0.4),
    })
    rightY -= 13
    const dateText = new Date(estimate.created_at).toLocaleDateString('en-GB')
    page.drawText(dateText, {
      x: width - 200,
      y: rightY,
      size: 10,
      font,
      color: rgb(0, 0, 0),
    })
    
    rightY -= 18
    page.drawText("JCR No:", {
      x: width - 200,
      y: rightY,
      size: 9,
      font: fontBold,
      color: rgb(0.4, 0.4, 0.4),
    })
    rightY -= 13
    page.drawText(sanitizeForPDF(jcrNumber || "QCC-23/25-1"), {
      x: width - 200,
      y: rightY,
      size: 10,
      font: fontBold,
      color: rgb(0, 0, 0),
    })

    // Service type options with checkmarks for selected services
    y -= 25
    page.drawText("EXACT DESCRIPTION OF JOB DONE:", {
      x: 30,
      y,
      size: 8,
      font: fontBold,
      color: rgb(0.3, 0.3, 0.3),
    })
    
    y -= 14
    const services = ["SPRAYING", "FOGGING", "FUMIGATION", "DERRATING", "TERMITE CONTROL"]
    const jobDescriptions = estimate.job_descriptions || []
    let serviceX = 30
    for (const service of services) {
      const isSelected = jobDescriptions.includes(service)
      
      // Draw checkbox
      page.drawRectangle({
        x: serviceX,
        y: y - 2,
        width: 8,
        height: 8,
        borderColor: rgb(0.3, 0.3, 0.3),
        borderWidth: 0.5,
      })
      
      // Draw checkmark if selected
      if (isSelected) {
        page.drawText('X', {
          x: serviceX + 1,
          y: y - 1,
          size: 7,
          font: fontBold,
          color: rgb(0, 0.5, 0), // Green checkmark
        })
      }
      
      // Draw service label
      page.drawText(service, { 
        x: serviceX + 12, 
        y, 
        size: 8, 
        font: isSelected ? fontBold : font,
        color: isSelected ? rgb(0, 0, 0) : rgb(0.5, 0.5, 0.5) 
      })
      serviceX += 120
    }

    // Table header
    y -= 20
    const margin = 30
    const tableHeaders = ["CHEMICAL USE", "APPLICATION AGAINST", "APPLICATION RATE (GHS)", "(AREA/VOL/TON/UNIT)", "AMOUNT (GHS)"]
    const columnWidths = [110, 240, 140, 150, 110]
    const columnX = [margin, margin + 110, margin + 350, margin + 490, margin + 640]

    // Header background (light gray)
    page.drawRectangle({
      x: margin,
      y: y - 2,
      width: width - (2 * margin),
      height: 16,
      color: rgb(0.95, 0.95, 0.95),
    })

    // Draw header text
    y += 4
    tableHeaders.forEach((header, i) => {
      const headerX = i >= 2 
        ? columnX[i] + columnWidths[i] - 8 - fontBold.widthOfTextAtSize(header, 8)
        : columnX[i] + 4
      page.drawText(header, {
        x: headerX,
        y,
        size: 8,
        font: fontBold,
        color: rgb(0.2, 0.2, 0.2),
      })
    })

    // Header bottom border
    y -= 14
    page.drawLine({
      start: { x: margin, y },
      end: { x: width - margin, y },
      thickness: 0.5,
      color: rgb(0.8, 0.8, 0.8),
    })

    // Table rows - group by location/service
    const locationGroups: { [key: string]: any[] } = {}
    
    if (lineItems && lineItems.length > 0) {
      lineItems.forEach((item: any) => {
        const loc = item.against || "Outdoor"
        if (!locationGroups[loc]) locationGroups[loc] = []
        locationGroups[loc].push(item)
      })
    }

    // Add empty rows if no items
    if (Object.keys(locationGroups).length === 0) {
      locationGroups["Outdoor"] = []
      for (let i = 0; i < 3; i++) {
        locationGroups["Outdoor"].push({
          chemical_name: "",
          quantity: 0,
          unit: "",
          unit_cost: 0,
          total_cost: 0
        })
      }
    }

    // Draw rows
    for (const [location, items] of Object.entries(locationGroups)) {
      for (let i = 0; i < items.length; i++) {
        const item = items[i]
        y -= 16
        
        // Chemical Use (chemical name in first column)
        const chemName = sanitizeForPDF((item.chemical_name || item.chemical || item.name || "").substring(0, 20))
        page.drawText(chemName, {
          x: columnX[0] + 5,
          y,
          size: 8,
          font,
          color: rgb(0, 0, 0),
        })

        // Application Against (item.against contains the target like COVID-19, BARAKI, Bats, etc)
        const appAgainst = sanitizeForPDF((item.against || location || "").substring(0, 38))
        page.drawText(appAgainst, {
          x: columnX[1] + 5,
          y,
          size: 8,
          font,
          color: rgb(0, 0, 0),
        })

        // Application Rate (unit_cost - the price per unit, right-aligned in column)
        const rateText = (parseFloat(item.unit_cost || item.rate || item.unit_price || item.price) || 0).toFixed(2)
        const rateWidth = font.widthOfTextAtSize(rateText, 8)
        page.drawText(rateText, {
          x: columnX[2] + columnWidths[2] - 10 - rateWidth,
          y,
          size: 8,
          font,
          color: rgb(0, 0, 0),
        })

        // (Area/Vol/Ton/Unit) - quantity + unit (right-aligned)
        const rawUnit = item.unit || item.uom || item.unit_of_measure
        const itemUnit = (rawUnit && rawUnit !== 'null' && rawUnit !== 'undefined' && rawUnit !== null) ? String(rawUnit) : 'Unit'
        const qtyUnit = sanitizeForPDF((item.quantity || 0).toString() + " " + itemUnit)
        const qtyUnitWidth = font.widthOfTextAtSize(qtyUnit, 8)
        page.drawText(qtyUnit, {
          x: columnX[3] + columnWidths[3] - 10 - qtyUnitWidth,
          y,
          size: 8,
          font,
          color: rgb(0, 0, 0),
        })

        // Amount (right-aligned with 2 decimal places)
        const amountText = (parseFloat(item.total_cost) || 0).toFixed(2)
        const amountWidth = font.widthOfTextAtSize(amountText, 8)
        page.drawText(amountText, {
          x: columnX[4] + columnWidths[4] - 10 - amountWidth,
          y,
          size: 8,
          font,
          color: rgb(0, 0, 0),
        })
      }
      
      // Bottom border after each location group
      y -= 4
      page.drawLine({
        start: { x: margin, y },
        end: { x: width - margin, y },
        thickness: 0.5,
        color: rgb(0, 0, 0),
      })
    }

    // Comments
    y -= 15
    if (estimate.comments) {
      page.drawText(`Comments: ${estimate.comments}`, {
        x: 40,
        y,
        size: 8,
        font,
        color: rgb(0, 0, 0),
      })
      y -= 15
    }

    // Totals section
    y -= 10
    
    // Calculate all amounts
    const operationalCost = estimate.subtotal || 0
    const discountPercent = estimate.discount_percentage || 0
    const discountAmount = estimate.discount_amount || (operationalCost * discountPercent) / 100
    const commissionPercent = estimate.commission_percentage || 0
    const commissionAmount = estimate.commission_amount || (operationalCost * commissionPercent) / 100
    
    // Subtotal = Operational Cost - Discount + Commission
    const subtotalAfterAdjustments = operationalCost - discountAmount + commissionAmount

    const taxExclusiveTotal = subtotalAfterAdjustments
    const nhil = Number((taxExclusiveTotal * 0.025).toFixed(2))
    const getfund = Number((taxExclusiveTotal * 0.025).toFixed(2))
    const vat = Number((taxExclusiveTotal * 0.15).toFixed(2))
    const totalTax = Number((nhil + getfund + vat).toFixed(2))
    const totalInclusive = Number((taxExclusiveTotal + totalTax).toFixed(2))

    // Totals calculation section
    const labelX = width - 280
    const valueX = width - 50
    let valueWidth = 0 // Single declaration for all width calculations

    // TOTAL (sum of all line items) - shown first with border
    page.drawLine({
      start: { x: labelX - 10, y: y + 2 },
      end: { x: valueX, y: y + 2 },
      thickness: 0.5,
      color: rgb(0.5, 0.5, 0.5),
    })
    y -= 3
    page.drawText("TOTAL:", { x: labelX, y, size: 8, font: fontBold, color: rgb(0, 0, 0) })
    valueWidth = font.widthOfTextAtSize(operationalCost.toFixed(2), 8)
    page.drawText(operationalCost.toFixed(2), { x: valueX - valueWidth, y, size: 8, font: fontBold, color: rgb(0, 0, 0) })
    y -= 14

    // Discount (if applicable) - shown in red as "Less"
    if (discountAmount > 0) {
      page.drawText(`Less: Discount (${discountPercent}%):`, { 
        x: labelX, 
        y, 
        size: 8, 
        font, 
        color: rgb(0.8, 0, 0) 
      })
      valueWidth = font.widthOfTextAtSize(`-${discountAmount.toFixed(2)}`, 8)
      page.drawText(`-${discountAmount.toFixed(2)}`, { 
        x: valueX - valueWidth, 
        y, 
        size: 8, 
        font, 
        color: rgb(0.8, 0, 0) 
      })
      y -= 11
    }

    // Commission (if applicable) - shown in green
    if (commissionAmount > 0) {
      page.drawText(`COMMISSION (${commissionPercent}%):`, { 
        x: labelX, 
        y, 
        size: 8, 
        font, 
        color: rgb(0, 0.6, 0) 
      })
      valueWidth = font.widthOfTextAtSize(`+${commissionAmount.toFixed(2)}`, 8)
      page.drawText(`+${commissionAmount.toFixed(2)}`, { 
        x: valueX - valueWidth, 
        y, 
        size: 8, 
        font, 
        color: rgb(0, 0.6, 0) 
      })
      y -= 11
    }

    // Commission/Discount note
    page.drawText("ONLY THE MD CAN PROVIDE DISCOUNT & COMMISSION TO A QUOTE", {
      x: 30,
      y,
      size: 7,
      font,
      color: rgb(0.5, 0.5, 0.5),
    })

    // Subtotal
    page.drawText("SUB TOTAL:", { x: labelX, y, size: 8, font: fontBold, color: rgb(0, 0, 0) })
    valueWidth = font.widthOfTextAtSize(subtotalAfterAdjustments.toFixed(2), 8)
    page.drawText(subtotalAfterAdjustments.toFixed(2), { x: valueX - valueWidth, y, size: 8, font, color: rgb(0, 0, 0) })
    y -= 14

    // Tax calculations
    page.drawText("(A) TAX EXCLUSIVE TOTAL", { x: labelX, y, size: 8, font, color: rgb(0, 0, 0) })
    valueWidth = font.widthOfTextAtSize(taxExclusiveTotal.toFixed(2), 8)
    page.drawText(taxExclusiveTotal.toFixed(2), { x: valueX - valueWidth, y, size: 8, font, color: rgb(0, 0, 0) })
    y -= 10

    page.drawText("(B) NHIL (2.5%)", { x: labelX, y, size: 8, font, color: rgb(0, 0, 0) })
    valueWidth = font.widthOfTextAtSize(nhil.toFixed(0), 8)
    page.drawText(nhil.toFixed(0), { x: valueX - valueWidth, y, size: 8, font, color: rgb(0, 0, 0) })
    y -= 10

    page.drawText("(C) GETFund (2.5%)", { x: labelX, y, size: 8, font, color: rgb(0, 0, 0) })
    valueWidth = font.widthOfTextAtSize(getfund.toFixed(0), 8)
    page.drawText(getfund.toFixed(0), { x: valueX - valueWidth, y, size: 8, font, color: rgb(0, 0, 0) })
    y -= 10

    page.drawText("VAT (15%)", { x: labelX, y, size: 8, font, color: rgb(0, 0, 0) })
    valueWidth = font.widthOfTextAtSize(vat.toFixed(0), 8)
    page.drawText(vat.toFixed(0), { x: valueX - valueWidth, y, size: 8, font, color: rgb(0, 0, 0) })
    y -= 10

    page.drawText("TOTAL TAX (20%)", { x: labelX, y, size: 8, font, color: rgb(0, 0, 0) })
    valueWidth = font.widthOfTextAtSize(totalTax.toFixed(0), 8)
    page.drawText(totalTax.toFixed(0), { x: valueX - valueWidth, y, size: 8, font, color: rgb(0, 0, 0) })
    y -= 12

    page.drawText("TOTAL TAX INCLUSIVE", { x: labelX, y, size: 8, font: fontBold, color: rgb(0, 0, 0) })
    const totalText = `GHC${totalInclusive.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`
    valueWidth = fontBold.widthOfTextAtSize(totalText, 8)
    page.drawText(totalText, { x: valueX - valueWidth, y, size: 8, font: fontBold, color: rgb(0, 0, 0) })
    y -= 20

    // Prepared by and Team
    y -= 15
    
    // Left side - Prepared by with name and email
    page.drawText(`PREPARED BY : ${sanitizeForPDF(preparedByName)}`, {
      x: 30,
      y,
      size: 8,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    
    // Right side - Checked by
    page.drawText("CHECKED BY:------------------------------", {
      x: width - 300,
      y,
      size: 8,
      font,
      color: rgb(0, 0, 0),
    })
    
    y -= 10
    
    // Prepared by email (if available)
    if (preparedByEmail) {
      page.drawText(sanitizeForPDF(preparedByEmail), {
        x: 30,
        y,
        size: 7,
        font,
        color: rgb(0.3, 0.3, 0.3),
      })
    }
    
    y -= 10
    
    // Team/Location and Role
    const team = sanitizeForPDF(location?.name || "Head Office")
    let teamRoleText = `TEAM : ${team}`
    if (preparedByRole) {
      teamRoleText += ` | ${sanitizeForPDF(preparedByRole)}`
    }
    page.drawText(teamRoleText, {
      x: 30,
      y,
      size: 7,
      font,
      color: rgb(0.4, 0.4, 0.4),
    })
    
    // Right side - Deputy Marketing Manager
    page.drawText("DEPUTY MARKETING MANAGER", {
      x: width - 300,
      y,
      size: 8,
      font,
      color: rgb(0, 0, 0),
    })

    // Footer
    y = 30
    const footerText = "VALIDITY PERIOD :THIS ESTIMATE IS VALID FOR FOURTEEN (14) DAYS FROM THE DATE OF ISSUE"
    const footerWidth = font.widthOfTextAtSize(footerText, 7)
    page.drawText(footerText, {
      x: (width - footerWidth) / 2,
      y,
      size: 7,
      font,
      color: rgb(0, 0, 0),
    })
    
    // Serial number bottom right
    y = 15
    const estimateNum = sanitizeForPDF(estimate.estimate_number || "ET870-679-567")
    const serialText = `SN: QCCGH/OMKTS/TIN8 ${estimateNum}`
    const serialWidth = font.widthOfTextAtSize(serialText, 7)
    page.drawText(serialText, {
      x: width - 40 - serialWidth,
      y,
      size: 7,
      font,
      color: rgb(0, 0, 0),
    })

    // Generate PDF
    console.log("[Estimate PDF] Saving PDF document...")
    const pdfBytes = await pdfDoc.save()
    console.log("[Estimate PDF] ✅ PDF generated successfully, size:", pdfBytes.length, "bytes")

    return new NextResponse(pdfBytes.buffer as ArrayBuffer, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="estimate-${estimate.estimate_number || id}.pdf"`,
      },
    })
  } catch (error: any) {
    console.error("[Estimate PDF] ❌ Error generating PDF:", error)
    console.error("[Estimate PDF] Error stack:", error?.stack)
    console.error("[Estimate PDF] Error message:", error?.message)
    
    return NextResponse.json({ 
      error: `PDF generation failed: ${error?.message || 'Unknown error'}`,
      details: error?.stack || error?.toString(),
      estimateId: (await params).id
    }, { status: 500 })
  }
}
