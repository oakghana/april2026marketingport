import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
import { calculateInvoiceTotals, getLineItemAmount } from "@/lib/payment-calculations"
import { PDFDocument, rgb, StandardFonts } from "pdf-lib"
import fs from "fs"
import path from "path"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = getSupabaseAdminClient()

    // Fetch invoice with all related data
    const { data: invoice, error } = await supabase
      .from("invoices")
      .select(
        `
        *,
        client:clients(name, email, phone, address),
        estimate:estimates_table(estimate_number, jcr_number, prepared_by)
      `,
      )
      .eq("id", id)
      .single()

    if (error || !invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 })
    }

    // Get line items and canonical totals from the shared helper
    const calculations = calculateInvoiceTotals(invoice)
    const lineItems = calculations.lineItems || []

    // Get user who created the invoice (Accounts)
    let invoiceCreatedBy = "N/A"
    let invoiceCreatedByEmail = ""
    if (invoice.created_by) {
      const { data: accountsUser, error: userError } = await supabase
        .from("user_profiles")
        .select("full_name, email")
        .eq("id", invoice.created_by)
        .single()
      
      if (userError) {
        console.error("[Invoice PDF] Error fetching invoice creator:", userError)
      }
      
      if (accountsUser && accountsUser.full_name) {
        invoiceCreatedBy = accountsUser.full_name
        invoiceCreatedByEmail = accountsUser.email || ""
      }
    } else {
      console.warn("[Invoice PDF] Invoice has no created_by field")
    }

    // Get user who prepared the estimate (Marketing)
    let estimatePreparedBy = "N/A"
    if (invoice.estimate?.prepared_by) {
      const { data: marketingUser, error: marketingError } = await supabase
        .from("user_profiles")
        .select("full_name")
        .eq("id", invoice.estimate.prepared_by)
        .single()
      
      if (marketingError) {
        console.error("[Invoice PDF] Error fetching estimate preparer:", marketingError)
      }
      
      if (marketingUser && marketingUser.full_name) {
        estimatePreparedBy = marketingUser.full_name
      }
    }

    // Create PDF - Landscape A4 for modern look
    const pdfDoc = await PDFDocument.create()
    const page = pdfDoc.addPage([842, 595]) // A4 Landscape
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

    const { width, height } = page.getSize()
    let y = height - 40

    // Modern Header with border
    page.drawLine({
      start: { x: 30, y: y },
      end: { x: width - 30, y: y },
      thickness: 2,
      color: rgb(0.2, 0.2, 0.2),
    })
    y -= 10

    // Left side - Company Logo and Info
    let logoX = 40
    try {
      const logoPath = path.join(process.cwd(), "public", "images", "cocobod-logo.png")
      if (fs.existsSync(logoPath)) {
        const logoImageBytes = fs.readFileSync(logoPath)
        const logoImage = await pdfDoc.embedPng(logoImageBytes)
        const logoDims = logoImage.scale(0.15) // Reduced from 0.3 to 0.15 for smaller logo
        page.drawImage(logoImage, {
          x: logoX,
          y: y - logoDims.height,
          width: logoDims.width,
          height: logoDims.height,
        })
        logoX += logoDims.width + 15
      }
    } catch (logoError) {
      console.error("Error loading logo:", logoError)
    }

    // Company details next to logo
    let companyY = y - 10
    page.drawText("QUALITY CONTROL COMPANY LIMITED", {
      x: logoX,
      y: companyY,
      size: 14,
      font: fontBold,
      color: rgb(0.2, 0.2, 0.2),
    })
    companyY -= 14
    page.drawText("(COCOBOD)", {
      x: logoX,
      y: companyY,
      size: 10,
      font,
      color: rgb(0.4, 0.4, 0.4),
    })
    companyY -= 16
    page.drawText("P.O BOX M54, ACCRA", {
      x: logoX,
      y: companyY,
      size: 8,
      font,
      color: rgb(0.4, 0.4, 0.4),
    })
    companyY -= 11
    page.drawText("www.qccgh.com / info@qccgh.com", {
      x: logoX,
      y: companyY,
      size: 8,
      font,
      color: rgb(0.4, 0.4, 0.4),
    })
    companyY -= 11
    page.drawText("GA-105-8378 / +233-571-461-114", {
      x: logoX,
      y: companyY,
      size: 8,
      font,
      color: rgb(0.4, 0.4, 0.4),
    })

    // Right side - INVOICE title with background
    const invoiceTitleX = width - 200
    const invoiceTitleY = y - 15
    page.drawRectangle({
      x: invoiceTitleX - 10,
      y: invoiceTitleY - 20,
      width: 180,
      height: 30,
      color: rgb(0.95, 0.95, 0.95),
    })
    page.drawText("INVOICE", {
      x: invoiceTitleX + 35,
      y: invoiceTitleY - 8,
      size: 18,
      font: fontBold,
      color: rgb(0.2, 0.2, 0.2),
    })

    y -= 90

    // Customer and Invoice Details Section
    const clientName = invoice.client?.name || "Unknown Client"
    
    // Left column - Customer info
    page.drawText("CUSTOMER:", {
      x: 40,
      y,
      size: 8,
      font: fontBold,
      color: rgb(0.4, 0.4, 0.4),
    })
    y -= 12
    page.drawText(clientName, {
      x: 40,
      y,
      size: 11,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    
    if (invoice.client?.address) {
      y -= 12
      page.drawText(invoice.client.address.substring(0, 50), {
        x: 40,
        y,
        size: 8,
        font,
        color: rgb(0.4, 0.4, 0.4),
      })
    }

    // Right column - Invoice details
    const rightColX = width - 280
    let detailY = y + 24
    
    const details = [
      [`Invoice Number:`, invoice.invoice_number],
      [`Invoice Date:`, new Date(invoice.invoice_date || invoice.created_at).toLocaleDateString('en-GB')],
      [`Terms of Payment:`, invoice.extra?.terms_of_payment || "12 days"],
      [`Marketing Staff:`, estimatePreparedBy],
      [`Generated By:`, invoiceCreatedBy],
    ]

    for (const [label, value] of details) {
      page.drawText(label, {
        x: rightColX,
        y: detailY,
        size: 8,
        font,
        color: rgb(0.4, 0.4, 0.4),
      })
      page.drawText(value.toString(), {
        x: rightColX + 100,
        y: detailY,
        size: 8,
        font: fontBold,
        color: rgb(0, 0, 0),
      })
      detailY -= 12
    }

    // Modern Table header
    y -= 30
    const tableHeaders = ["JCR No.", "Description/Comments", "Application Rate", "Rate Per Unit", "Amount"]
    const margin = 30
    const columnWidths = [80, 340, 120, 120, 110]
    const columnX = [margin, margin + 85, margin + 430, margin + 555, margin + 680]

    // Header background with modern color
    page.drawRectangle({
      x: margin,
      y: y - 2,
      width: width - (2 * margin),
      height: 16,
      color: rgb(0.95, 0.95, 0.95),
    })

    // Draw table headers
    tableHeaders.forEach((header, i) => {
      const headerX = i >= 2 
        ? columnX[i] + columnWidths[i] - 10 - fontBold.widthOfTextAtSize(header, 8)
        : columnX[i] + 5
      page.drawText(header, {
        x: headerX,
        y: y + 4,
        size: 8,
        font: fontBold,
        color: rgb(0.2, 0.2, 0.2),
      })
    })

    // Header bottom border
    y -= 14
    page.drawLine({
      start: { x: margin, y: y },
      end: { x: width - margin, y: y },
      thickness: 0.5,
      color: rgb(0.7, 0.7, 0.7),
    })

    // Table rows with alternating colors
    if (lineItems && lineItems.length > 0) {
      let rowIndex = 0
      for (const item of lineItems) {
        y -= 16

        // Alternating row background (very subtle)
        if (rowIndex % 2 === 1) {
          page.drawRectangle({
            x: margin,
            y: y - 2,
            width: width - (2 * margin),
            height: 16,
            color: rgb(0.98, 0.98, 0.98),
          })
        }

        // Draw cell content
        const jcrText = (item.jcrNo || invoice.extra?.jcr_number || invoice.estimate?.jcr_number || "-").substring(0, 12)
        const descText = (item.against || item.chemical || item.description || item.service_name || "").substring(0, 55)
        const qtyText = (item.quantity || item.application_rate || "-").toString()
        const rateValue = Number(item.rate ?? item.rate_per_unit ?? item.unit_cost ?? 0) || 0
        const rateText = rateValue.toFixed(2)
        const amount = getLineItemAmount(item)
        const amountText = amount.toFixed(2)

        page.drawText(jcrText, {
          x: columnX[0] + 5,
          y: y + 4,
          size: 8,
          font,
          color: rgb(0, 0, 0),
        })
        page.drawText(descText, {
          x: columnX[1] + 5,
          y: y + 4,
          size: 8,
          font,
          color: rgb(0, 0, 0),
        })
        
        // Right-align numeric columns
        const qtyWidth = font.widthOfTextAtSize(qtyText, 8)
        page.drawText(qtyText, {
          x: columnX[2] + columnWidths[2] - 10 - qtyWidth,
          y: y + 4,
          size: 8,
          font,
          color: rgb(0, 0, 0),
        })
        
        const rateWidth = font.widthOfTextAtSize(rateText, 8)
        page.drawText(rateText, {
          x: columnX[3] + columnWidths[3] - 10 - rateWidth,
          y: y + 4,
          size: 8,
          font,
          color: rgb(0, 0, 0),
        })
        
        const amountWidth = font.widthOfTextAtSize(amountText, 8)
        page.drawText(amountText, {
          x: columnX[4] + columnWidths[4] - 10 - amountWidth,
          y: y + 4,
          size: 8,
          font: fontBold,
          color: rgb(0, 0, 0),
        })

        // Row bottom border (subtle)
        y -= 2
        page.drawLine({
          start: { x: margin, y: y },
          end: { x: width - margin, y: y },
          thickness: 0.3,
          color: rgb(0.85, 0.85, 0.85),
        })
        
        rowIndex++
      }
    }
    
    // Bottom table border
    page.drawLine({
      start: { x: margin, y: y },
      end: { x: width - margin, y: y },
      thickness: 0.5,
      color: rgb(0.7, 0.7, 0.7),
    })

    // Calculations section - always use canonical line-item math for consistency
    y -= 20
    const subtotal = calculations.subtotal
    const discountPercent = calculations.discountPercentage || 0
    const commissionPercent = calculations.commissionPercentage || 0
    const discountAmount = calculations.discountAmount || 0
    const commissionAmount = calculations.commissionAmount || 0
    const taxExclusiveTotal = calculations.taxExclusive
    const nhil = calculations.nhil
    const getfund = calculations.getfund
    const vat = calculations.vat
    const totalTax = calculations.totalTax
    const totalInclusive = calculations.totalInclusive

    // Right-aligned totals section
    const labelX = width - 320
    const valueX = width - 40

    // TOTAL (sits above the line)
    page.drawText("TOTAL:", {
      x: labelX,
      y,
      size: 8,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    let valueWidth = fontBold.widthOfTextAtSize(subtotal.toFixed(2), 8)
    page.drawText(subtotal.toFixed(2), {
      x: valueX - valueWidth,
      y,
      size: 8,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    y -= 5
    
    // Line below TOTAL
    page.drawLine({
      start: { x: labelX - 10, y: y },
      end: { x: width - 30, y: y },
      thickness: 0.5,
      color: rgb(0.5, 0.5, 0.5),
    })
    y -= 12

    // Discount (if applicable)
    if (discountPercent > 0) {
      page.drawText(`Less: Discount (${discountPercent}%):`, {
        x: labelX,
        y,
        size: 8,
        font,
        color: rgb(0.8, 0, 0),
      })
      valueWidth = font.widthOfTextAtSize(`-${discountAmount.toFixed(2)}`, 8)
      page.drawText(`-${discountAmount.toFixed(2)}`, {
        x: valueX - valueWidth,
        y,
        size: 8,
        font,
        color: rgb(0.8, 0, 0),
      })
      y -= 11
    }

    // Commission (if applicable) - use variables declared at top - Commission is ADDED
    if (commissionPercent > 0) {
      page.drawText(`Commission (${commissionPercent}%):`, {
        x: labelX,
        y,
        size: 8,
        font,
        color: rgb(0, 0.6, 0),
      })
      valueWidth = font.widthOfTextAtSize(commissionAmount.toFixed(2), 8)
      page.drawText(commissionAmount.toFixed(2), {
        x: valueX - valueWidth,
        y,
        size: 8,
        font,
        color: rgb(0, 0.6, 0),
      })
      y -= 11
    }

    // Disclaimer
    page.drawText("ONLY THE MD CAN PROVIDE DISCOUNT & COMMISSION TO A QUOTE", {
      x: 35,
      y,
      size: 7,
      font,
      color: rgb(0.5, 0.5, 0.5),
    })

    // SUB TOTAL (uses afterDiscountAndCommission calculated at top)
    page.drawText("SUB TOTAL:", {
      x: labelX,
      y,
      size: 8,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    valueWidth = fontBold.widthOfTextAtSize(afterDiscountAndCommission.toFixed(2), 8)
    page.drawText(afterDiscountAndCommission.toFixed(2), {
      x: valueX - valueWidth,
      y,
      size: 8,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    y -= 14

    // Tax breakdown
    const taxItems = [
      [`(A) TAX EXCLUSIVE TOTAL`, taxExclusiveTotal.toFixed(2)],
      [`(B) NHIL (2.5%)`, nhil.toFixed(2)],
      [`(C) GETFund (2.5%)`, getfund.toFixed(2)],
      [`VAT (15%)`, vat.toFixed(2)],
      [`TOTAL TAX (20%)`, totalTax.toFixed(2)],
    ]

    for (const [label, value] of taxItems) {
      page.drawText(label, {
        x: labelX,
        y,
        size: 8,
        font,
        color: rgb(0, 0, 0),
      })
      valueWidth = font.widthOfTextAtSize(value, 8)
      page.drawText(value, {
        x: valueX - valueWidth,
        y,
        size: 8,
        font,
        color: rgb(0, 0, 0),
      })
      y -= 10
    }

    // Grand Total with background
    y -= 2
    page.drawRectangle({
      x: labelX - 10,
      y: y - 4,
      width: 310,
      height: 16,
      color: rgb(0.95, 0.95, 0.95),
    })
    
    page.drawText("TOTAL TAX INCLUSIVE:", {
      x: labelX,
      y: y + 3,
      size: 9,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    valueWidth = fontBold.widthOfTextAtSize(`GHC ${totalInclusive.toFixed(2)}`, 9)
    page.drawText(`GHC ${totalInclusive.toFixed(2)}`, {
      x: valueX - valueWidth,
      y: y + 3,
      size: 9,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    y -= 20

    // Comments section (if any)
    if (invoice.comments) {
      y -= 15
      page.drawRectangle({
        x: 35,
        y: y - 15,
        width: width - 70,
        height: 30,
        color: rgb(0.98, 0.98, 1),
      })
      page.drawText("NOTES:", {
        x: 40,
        y: y - 5,
        size: 7,
        font: fontBold,
        color: rgb(0.4, 0.4, 0.4),
      })
      page.drawText(invoice.comments.substring(0, 100), {
        x: 40,
        y: y - 15,
        size: 8,
        font,
        color: rgb(0, 0, 0),
      })
      y -= 35
    }

    // Signature section
    y -= 15
    const sigY = y
    
    // Checked by - show accounts user who generated the invoice
    page.drawLine({
      start: { x: 60, y: sigY },
      end: { x: 220, y: sigY },
      thickness: 0.5,
      color: rgb(0.5, 0.5, 0.5),
    })
    page.drawText("CHECKED BY:", {
      x: 60,
      y: sigY - 12,
      size: 8,
      font: fontBold,
      color: rgb(0.3, 0.3, 0.3),
    })
    // Display the accounts user name above the line
    page.drawText(invoiceCreatedBy, {
      x: 60,
      y: sigY + 5,
      size: 8,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    // Display email below the name if available
    if (invoiceCreatedByEmail) {
      page.drawText(invoiceCreatedByEmail, {
        x: 60,
        y: sigY + 15,
        size: 7,
        font,
        color: rgb(0.4, 0.4, 0.4),
      })
    }

    // Approved by
    page.drawLine({
      start: { x: width / 2 - 50, y: sigY },
      end: { x: width / 2 + 110, y: sigY },
      thickness: 0.5,
      color: rgb(0.5, 0.5, 0.5),
    })
    page.drawText("APPROVED BY:", {
      x: width / 2 - 50,
      y: sigY - 12,
      size: 8,
      font: fontBold,
      color: rgb(0.3, 0.3, 0.3),
    })

    // Deputy Accounts Manager
    page.drawLine({
      start: { x: width - 260, y: sigY },
      end: { x: width - 100, y: sigY },
      thickness: 0.5,
      color: rgb(0.5, 0.5, 0.5),
    })
    page.drawText("DEPUTY ACCOUNTS MANAGER", {
      x: width - 260,
      y: sigY - 12,
      size: 8,
      font: fontBold,
      color: rgb(0.3, 0.3, 0.3),
    })

    // Footer with border
    const footerY = 35
    page.drawLine({
      start: { x: 30, y: footerY + 12 },
      end: { x: width - 30, y: footerY + 12 },
      thickness: 0.5,
      color: rgb(0.7, 0.7, 0.7),
    })
    
    const footerText = "Please, in all payments, quote the Invoice Number above as your reference."
    const footerWidth = font.widthOfTextAtSize(footerText, 8)
    page.drawText(footerText, {
      x: (width - footerWidth) / 2,
      y: footerY,
      size: 8,
      font,
      color: rgb(0.5, 0.5, 0.5),
    })
    
    // Serial number
    const serialText = `SN: ${invoice.invoice_number}`
    const serialWidth = font.widthOfTextAtSize(serialText, 7)
    page.drawText(serialText, {
      x: (width - serialWidth) / 2,
      y: footerY - 15,
      size: 7,
      font,
      color: rgb(0.6, 0.6, 0.6),
    })

    // Generate PDF
    const pdfBytes = await pdfDoc.save()

    return new NextResponse(pdfBytes.buffer as ArrayBuffer, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="invoice-${invoice.invoice_number}.pdf"`,
      },
    })
  } catch (error) {
    console.error("[v0] Error generating PDF:", error)
    return NextResponse.json({ error: "Failed to generate PDF" }, { status: 500 })
  }
}
