import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
import { calculateInvoiceTotals, roundCurrency } from "@/lib/payment-calculations"
import { PDFDocument, rgb, StandardFonts } from "pdf-lib"
import fs from "fs"
import path from "path"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = getSupabaseAdminClient()

    console.log("[Payment Receipt PDF] Starting PDF generation for payment:", id)

    const requestBody = await request.json().catch(() => ({}))
    const paperSize = requestBody?.paperSize === "a4-portrait" ? "a4-portrait" : "a4-landscape"
    const templateStyle = ["modern", "classic", "compact"].includes(requestBody?.templateStyle)
      ? requestBody.templateStyle
      : "modern"
    const printWithoutVat = Boolean(requestBody?.printWithoutVat)
    const formatCurrency = (value: number | undefined | null) =>
      (Number(value) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

    // Fetch payment data first (no joins to avoid FK issues)
    const { data: payment, error: paymentError } = await supabase
      .from("payments")
      .select("*")
      .eq("id", id)
      .single()

    if (paymentError || !payment) {
      console.error("[Payment Receipt PDF] Payment not found:", paymentError)
      return NextResponse.json({ error: "Payment not found" }, { status: 404 })
    }

    console.log("[Payment Receipt PDF] Payment fetched:", {
      id: payment.id,
      invoice_id: payment.invoice_id,
      amount_paid: payment.amount_paid,
      amount: payment.amount
    })

    // Fetch invoice data separately
    let invoiceData = null
    if (payment.invoice_id) {
      const { data: invoice, error: invoiceError } = await supabase
        .from("invoices")
        .select("*")
        .eq("id", payment.invoice_id)
        .single()
      
      if (invoiceError) {
        console.error("[Payment Receipt PDF] Invoice fetch error:", invoiceError)
      } else {
        invoiceData = invoice
        console.log("[Payment Receipt PDF] Invoice fetched:", {
          id: invoice.id,
          invoice_number: invoice.invoice_number,
          total_amount: invoice.total_amount
        })
      }
    }

    // Fetch client data separately
    let clientData = null
    if (invoiceData?.client_id) {
      const { data: client, error: clientError } = await supabase
        .from("clients")
        .select("*")
        .eq("id", invoiceData.client_id)
        .single()
      
      if (clientError) {
        console.error("[Payment Receipt PDF] Client fetch error:", clientError)
      } else {
        clientData = client
        console.log("[Payment Receipt PDF] Client fetched:", client.name)
      }
    }

    // If no client data, use invoice extra data
    if (!clientData && invoiceData) {
      clientData = {
        name: invoiceData.client_name || invoiceData.extra?.client_name || "Unknown Client",
        email: invoiceData.extra?.client_email || "",
        phone: invoiceData.extra?.client_phone || "",
        address: ""
      }
    }

    // Fetch estimate data separately
    let estimateData = null
    if (invoiceData?.extra?.estimate_id) {
      const { data: estimate, error: estimateError } = await supabase
        .from("estimates_table")
        .select("*")
        .eq("id", invoiceData.extra.estimate_id)
        .single()
      
      if (estimateError) {
        console.error("[Payment Receipt PDF] Estimate fetch error:", estimateError)
      } else {
        estimateData = estimate
        console.log("[Payment Receipt PDF] Estimate fetched:", {
          id: estimate.id,
          jcr_number: estimate.jcr_number
        })
      }
    }

    // Fetch location data separately
    let locationData = null
    if (estimateData?.location_id || invoiceData?.location_id) {
      const locationId = estimateData?.location_id || invoiceData?.location_id
      const { data: location, error: locationError } = await supabase
        .from("locations")
        .select("*")
        .eq("id", locationId)
        .single()
      
      if (locationError) {
        console.error("[Payment Receipt PDF] Location fetch error:", locationError)
      } else {
        locationData = location
        console.log("[Payment Receipt PDF] Location fetched:", location.name)
      }
    }

    // Fetch processed_by user separately
    let processedByUser = null
    if (payment.processed_by) {
      const { data: userData, error: userError } = await supabase
        .from("user_profiles")
        .select("full_name, email, role_id")
        .eq("id", payment.processed_by)
        .single()
      
      if (userError) {
        console.error("[Payment Receipt PDF] User fetch error:", userError)
      } else {
        processedByUser = userData
        
        // Fetch role separately
        if (userData?.role_id) {
          const { data: roleData } = await supabase
            .from("roles")
            .select("id, name, display_name")
            .eq("id", userData.role_id)
            .single()
          
          if (roleData) {
            (processedByUser as any).roles = roleData
          }
        }
      }
    }

    // Construct payment object with all related data
    const paymentWithData = {
      ...payment,
      invoice: invoiceData ? {
        ...invoiceData,
        client: clientData,
        estimate: estimateData ? {
          ...estimateData,
          location: locationData
        } : null
      } : null,
      processed_by_user: processedByUser
    }

    console.log("[Payment Receipt PDF] Payment with all data constructed:", {
      id: paymentWithData.id,
      invoice_id: paymentWithData.invoice_id,
      has_invoice: !!paymentWithData.invoice,
      has_client: !!paymentWithData.invoice?.client,
      has_estimate: !!paymentWithData.invoice?.estimate,
      amount: paymentWithData.amount,
      amount_paid: paymentWithData.amount_paid,
      amount_type: typeof paymentWithData.amount,
      amount_paid_type: typeof paymentWithData.amount_paid
    })

    // Get all payments for this invoice - use amount_paid field with fallback to amount
    const { data: allPayments, error: paymentsError } = await supabase
      .from("payments")
      .select("id, amount, amount_paid, payment_date, payment_method, reference_number")
      .eq("invoice_id", paymentWithData.invoice_id)
      .order("payment_date", { ascending: true })

    if (paymentsError) {
      console.error("[Payment Receipt PDF] Error fetching payments:", paymentsError)
    }

    console.log("[Payment Receipt PDF] All payments for invoice:", allPayments?.map(p => ({
      id: p.id,
      amount: p.amount,
      amount_paid: p.amount_paid,
      payment_date: p.payment_date
    })))

    const calculations = calculateInvoiceTotals(paymentWithData.invoice, paymentWithData.invoice?.estimate?.chemicals_used)

    // Calculate total paid - try amount_paid first (new schema), fallback to amount (old schema)
    const totalPaid = roundCurrency(allPayments?.reduce((sum, p) => {
      const paymentAmount = Number(p.amount_paid) || Number(p.amount) || 0
      console.log(`[Payment Receipt PDF] Payment ${p.id}: amount_paid=${p.amount_paid}, amount=${p.amount}, using=${paymentAmount}`)
      return sum + paymentAmount
    }, 0) || 0)
    
    const invoiceTotal = calculations.totalInclusive
    const displayedTotal = printWithoutVat ? calculations.taxExclusive : invoiceTotal
    const balance = roundCurrency(Math.max(0, displayedTotal - totalPaid))
    const paymentStatus = balance <= 0 ? "PAYMENT EFFECTED BY CLIENT" : "PARTIALLY PAID"

    console.log("[Payment Receipt PDF] Final Calculations:", {
      totalPaid,
      invoiceTotal,
      balance,
      paymentsCount: allPayments?.length || 0
    })

    // Parse line items using the normalized invoice calculation helper
    const lineItems = calculations.lineItems

    console.log("[Payment Receipt PDF] Line items count:", lineItems.length)

    // Create PDF using selected paper layout
    const pdfDoc = await PDFDocument.create()
    const isLandscape = paperSize === "a4-landscape"
    const page = pdfDoc.addPage(isLandscape ? [841.89, 595.28] : [595.28, 841.89])
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
    const accentColor =
      templateStyle === "classic"
        ? rgb(0, 0, 0)
        : templateStyle === "compact"
          ? rgb(0.13, 0.25, 0.55)
          : rgb(0.10, 0.45, 0.25)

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
      console.error("[Payment Receipt PDF] Error loading logo:", logoError)
    }

    // Company header - left aligned after logo
    const headerX = 130
    page.drawText("QUALITY CONTROL COMPANY LIMITED", {
      x: headerX,
      y,
      size: 12,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    y -= 13
    page.drawText("(COCOBOD)", {
      x: headerX,
      y,
      size: 10,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    y -= 11
    page.drawText("P.O BOX M54, ACCRA", {
      x: headerX,
      y,
      size: 8,
      font,
      color: rgb(0, 0, 0),
    })
    y -= 10
    page.drawText("www.qccgh.com / info@qccgh.com", {
      x: headerX,
      y,
      size: 8,
      font,
      color: rgb(0, 0, 0),
    })
    y -= 10
    page.drawText("GA-105-8378 / +233-571-461-114", {
      x: headerX,
      y,
      size: 8,
      font,
      color: rgb(0, 0, 0),
    })

    // PAYMENT SUMMARY title - right side
    y = height - 40
    page.drawText(printWithoutVat ? "PAYMENT SUMMARY (NO VAT)" : "PAYMENT SUMMARY", {
      x: width - (isLandscape ? 220 : 180),
      y,
      size: 16,
      font: fontBold,
      color: accentColor,
    })

    // Client and payment details section
    y = height - 100

    // Left side - Client Info
    page.drawText("Name of Client:", {
      x: 30,
      y,
      size: 9,
      font: fontBold,
      color: rgb(0.4, 0.4, 0.4),
    })
    y -= 13
    const clientName = (paymentWithData.invoice?.client?.name || "Unknown Client").toString()
    console.log("[Payment Receipt PDF] Client name:", clientName)
    page.drawText(clientName, {
      x: 30,
      y,
      size: 11,
      font: fontBold,
      color: rgb(0, 0, 0),
    })

    // Right side - GPS Location
    let rightY = height - 100
    const gpsLocation = `GPS LOCATION: ${paymentWithData.invoice?.estimate?.location?.name || "N/A"}`
    page.drawText(gpsLocation, {
      x: width - 300,
      y: rightY,
      size: 9,
      font: fontBold,
      color: rgb(0, 0, 0),
    })

    // Service details table header
    y -= 30
    const tableStartY = y

    // Table headers with gray background
    page.drawRectangle({
      x: 30,
      y: y - 2,
      width: width - 60,
      height: 18,
      color: rgb(0.95, 0.95, 0.95),
    })

    page.drawText("APPLICATION AGAINST", {
      x: 35,
      y: y + 3,
      size: 9,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    page.drawText("CHEMICAL USED", {
      x: 250,
      y: y + 3,
      size: 9,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    page.drawText("APPLICATION RATE", {
      x: 450,
      y: y + 3,
      size: 9,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    page.drawText("RATE PER UNIT", {
      x: 600,
      y: y + 3,
      size: 9,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    page.drawText("AMOUNT", {
      x: 740,
      y: y + 3,
      size: 9,
      font: fontBold,
      color: rgb(0, 0, 0),
    })

    y -= 20

    // Table rows - render line items
    const rowHeight = 15
    lineItems.forEach((item: any, index: number) => {
      // Application Against - use 'against' field from estimate structure
      const serviceDesc = item.against || item.application_against || item.description || item.service_name || "-"
      page.drawText(serviceDesc.substring(0, 40), {
        x: 35,
        y,
        size: 8,
        font,
        color: rgb(0, 0, 0),
      })

      // Chemical Used - use chemical field from invoice structure
      const chemicalName = item.chemical || item.chemical_name || item.name || item.item_name || "-"
      page.drawText(chemicalName.substring(0, 30), {
        x: 250,
        y,
        size: 8,
        font,
        color: rgb(0, 0, 0),
      })

      // Application Rate - use quantity field with unit
      const quantity = item.quantity || 0
      const unit = item.unit || ""
      const appRate = quantity ? `${quantity} ${unit}`.trim() : "0.00"
      page.drawText(appRate, {
        x: 450,
        y,
        size: 8,
        font,
        color: rgb(0, 0, 0),
      })

      // Rate Per Unit - use rate or rate_per_unit or unit_cost
      const unitCost = item.rate || item.rate_per_unit || item.unit_cost || 0
      const ratePerUnit = Number(unitCost).toFixed(2)
      page.drawText(ratePerUnit, {
        x: 600,
        y,
        size: 8,
        font,
        color: rgb(0, 0, 0),
      })

      // Amount - calculate from quantity * rate or use total_cost, with comma formatting
      const calculatedAmount = (Number(quantity) || 0) * (Number(unitCost) || 0)
      const amountValue = item.total_cost ? Number(item.total_cost) : calculatedAmount
      const amount = amountValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      page.drawText(amount, {
        x: 740,
        y,
        size: 8,
        font,
        color: rgb(0, 0, 0),
      })

      y -= rowHeight
    })

    // Payment details and totals section
    y -= 18

    const paymentDate = paymentWithData.payment_date
      ? new Date(paymentWithData.payment_date).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })
      : "N/A"
    const preparedByName = paymentWithData.processed_by_user?.full_name || "N/A"
    const roleInfo = (paymentWithData.processed_by_user?.roles as any)?.display_name ||
      (paymentWithData.processed_by_user?.roles as any)?.name || ""
    const locationName = paymentWithData.invoice?.estimate?.location?.name || "N/A"
    const completionDate = paymentWithData.payment_date
      ? new Date(paymentWithData.payment_date).toISOString().split('T')[0]
      : "N/A"
    const discountPercent = paymentWithData.invoice?.discount_percentage || 0
    const commissionPercent = paymentWithData.invoice?.commission_percentage || 0

    const leftX = 35
    const sectionTopY = y
    const summaryBoxWidth = isLandscape ? 285 : 240
    const summaryBoxX = width - summaryBoxWidth - 25
    const detailWidth = summaryBoxX - leftX - 30

    page.drawText("PAYMENT DETAILS", {
      x: leftX,
      y: sectionTopY,
      size: 10,
      font: fontBold,
      color: accentColor,
    })

    let detailY = sectionTopY - 18
    const drawDetailRow = (label: string, value: string, muted = false) => {
      page.drawText(`${label}:`, {
        x: leftX,
        y: detailY,
        size: 8.5,
        font: fontBold,
        color: rgb(0.35, 0.35, 0.35),
      })
      page.drawText((value || "N/A").toString().substring(0, 34), {
        x: leftX + 95,
        y: detailY,
        size: 8.5,
        font,
        color: muted ? rgb(0.45, 0.45, 0.45) : rgb(0, 0, 0),
      })
      detailY -= 15
    }

    drawDetailRow("Method", paymentWithData.payment_method || "N/A")
    drawDetailRow("Reference", paymentWithData.reference_number || paymentWithData.payment_number || "N/A")
    drawDetailRow("Payment Date", paymentDate)
    drawDetailRow("Accounts Staff", preparedByName)
    if (paymentWithData.processed_by_user?.email) {
      drawDetailRow("Staff Email", paymentWithData.processed_by_user.email, true)
    }
    if (roleInfo) {
      drawDetailRow("Rank", roleInfo, true)
    }
    drawDetailRow("Region/Location", locationName)

    const statusBoxY = detailY - 4
    page.drawRectangle({
      x: leftX,
      y: statusBoxY - 52,
      width: detailWidth,
      height: 52,
      color: rgb(0.97, 0.98, 0.97),
      borderColor: accentColor,
      borderWidth: 1,
    })
    page.drawText("STATUS OF SERVICE/PAYMENT", {
      x: leftX + 10,
      y: statusBoxY - 14,
      size: 9,
      font: fontBold,
      color: accentColor,
    })
    page.drawText(paymentStatus, {
      x: leftX + 10,
      y: statusBoxY - 28,
      size: 9,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    page.drawText(`Completion Date: ${completionDate}`, {
      x: leftX + 10,
      y: statusBoxY - 42,
      size: 8,
      font,
      color: rgb(0.35, 0.35, 0.35),
    })

    const extraSummaryLines = (discountPercent > 0 ? 1 : 0) + (commissionPercent > 0 ? 1 : 0)
    const baseSummaryLines = printWithoutVat ? 4 : 9
    const summaryBoxHeight = 44 + (baseSummaryLines + extraSummaryLines) * 14
    const summaryBoxTopY = sectionTopY + 6

    page.drawRectangle({
      x: summaryBoxX,
      y: summaryBoxTopY - summaryBoxHeight,
      width: summaryBoxWidth,
      height: summaryBoxHeight,
      color: rgb(0.985, 0.989, 0.995),
      borderColor: accentColor,
      borderWidth: 1,
    })
    page.drawText("PAYMENT TOTALS", {
      x: summaryBoxX + 12,
      y: summaryBoxTopY - 14,
      size: 10,
      font: fontBold,
      color: accentColor,
    })

    let totalsY = summaryBoxTopY - 34
    const drawTotalLine = (label: string, value: number | undefined | null, bold = false, color = rgb(0, 0, 0)) => {
      const rowFont = bold ? fontBold : font
      const rowSize = bold ? 8.5 : 8
      const textValue = formatCurrency(value)
      const textWidth = rowFont.widthOfTextAtSize(textValue, rowSize)
      const safeLabel = label.length > 22 ? `${label.substring(0, 22)}…` : label

      page.drawText(safeLabel, {
        x: summaryBoxX + 12,
        y: totalsY,
        size: rowSize,
        font: rowFont,
        color,
      })
      page.drawText(textValue, {
        x: summaryBoxX + summaryBoxWidth - textWidth - 12,
        y: totalsY,
        size: rowSize,
        font: rowFont,
        color,
      })
      totalsY -= bold ? 16 : 14
    }

    drawTotalLine("Line Items", calculations.subtotal, true)
    drawTotalLine("Sub Total", calculations.taxExclusive, true)

    if (!printWithoutVat) {
      drawTotalLine("Tax Exclusive", calculations.taxExclusive)
      drawTotalLine("NHIL 2.5%", calculations.nhil)
      drawTotalLine("GETFund 2.5%", calculations.getFund)
      drawTotalLine("VAT 15%", calculations.vat)
      drawTotalLine("Total Tax", calculations.totalTax)
    }

    if (discountPercent > 0) {
      drawTotalLine(`Discount (${discountPercent}%)`, paymentWithData.invoice?.discount_amount || 0)
    }

    if (commissionPercent > 0) {
      drawTotalLine(`Commission (${commissionPercent}%)`, paymentWithData.invoice?.commission_amount || 0)
    }

    drawTotalLine(printWithoutVat ? "Total Without VAT" : "Grand Total", displayedTotal, true, accentColor)

    const signatureY = Math.max(72, statusBoxY - 92)
    page.drawText("Signature: ________________________________", {
      x: summaryBoxX,
      y: signatureY,
      size: 9,
      font,
      color: rgb(0, 0, 0),
    })

    // Footer
    const footerY = 30
    page.drawText("BY QCC ISD", {
      x: 35,
      y: footerY,
      size: 8,
      font,
      color: rgb(0.5, 0.5, 0.5),
    })

    const printedOn = `PRINTED ON: ${new Date().toLocaleString('en-US', { 
      month: 'long', 
      day: 'numeric', 
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true 
    })}`
    const printedWidth = font.widthOfTextAtSize(printedOn, 8)
    page.drawText(printedOn, {
      x: width - printedWidth - 35,
      y: footerY,
      size: 8,
      font,
      color: rgb(0.5, 0.5, 0.5),
    })

    // Serial number centered
    const serialNum = `SN: ${paymentWithData.payment_number || `QCC/RcpP-${paymentWithData.id}`}`
    const serialWidth = font.widthOfTextAtSize(serialNum, 8)
    page.drawText(serialNum, {
      x: (width - serialWidth) / 2,
      y: footerY + 10,
      size: 8,
      font,
      color: rgb(0.5, 0.5, 0.5),
    })

    // Save PDF
    const pdfBytes = await pdfDoc.save()

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="Payment_Receipt_${paymentWithData.payment_number || paymentWithData.id}.pdf"`,
      },
    })
  } catch (error: any) {
    console.error("[Payment Receipt PDF] Error:", error)
    console.error("[Payment Receipt PDF] Error stack:", error?.stack)
    console.error("[Payment Receipt PDF] Error message:", error?.message)
    return NextResponse.json({ 
      error: "Failed to generate PDF", 
      details: error?.message || "Unknown error",
      stack: process.env.NODE_ENV === 'development' ? error?.stack : undefined
    }, { status: 500 })
  }
}
