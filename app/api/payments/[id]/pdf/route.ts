import { NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
import { PDFDocument, rgb, StandardFonts } from "pdf-lib"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = getSupabaseAdminClient()

    // Fetch payment with all related data
    const { data: payment, error } = await supabase
      .from("payments")
      .select(
        `
        *,
        invoice:invoices(
          *,
          client:clients(name, email, phone, address),
          estimate:estimates_table(
            estimate_number,
            jcr_number,
            chemicals_used,
            request_id
          ),
          line_items:invoice_line_items(*)
        ),
        created_by_user:user_profiles(full_name, roles(name))
      `,
      )
      .eq("id", id)
      .single()

    if (error || !payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 })
    }

    // Create PDF
    const pdfDoc = await PDFDocument.create()
    const page = pdfDoc.addPage([595.28, 841.89]) // A4 size
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

    const { width, height } = page.getSize()
    let y = height - 80

    // Header
    page.drawText("QUALITY CONTROL COMPANY LIMITED", {
      x: width / 2 - 150,
      y,
      size: 14,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    y -= 20
    page.drawText("(COCOBOD)", {
      x: width / 2 - 40,
      y,
      size: 14,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    y -= 25
    page.drawText("PAYMENT SUMMARY", {
      x: width / 2 - 70,
      y,
      size: 16,
      font: fontBold,
      color: rgb(0, 0, 0),
    })

    y -= 40
    // Client Name
    page.drawText(`Name of Client : ${payment.invoice.client.name.toUpperCase()}`, {
      x: 50,
      y,
      size: 10,
      font: fontBold,
      color: rgb(0, 0, 0),
    })

    // GPS Location (right aligned)
    const gpsText = `GPS LOCATION :PA-${payment.id.slice(0, 4).toUpperCase()}`
    page.drawText(gpsText, {
      x: width - 200,
      y,
      size: 9,
      font,
      color: rgb(0, 0, 0),
    })

    y -= 30

    // Table Headers
    const tableTop = y
    const col1 = 50
    const col2 = 200
    const col3 = 350
    const col4 = 450
    const col5 = 520

    page.drawText("APPLICATION AGAINST", {
      x: col1,
      y: tableTop,
      size: 9,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    page.drawText("CHEMICAL USED", {
      x: col2,
      y: tableTop,
      size: 9,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    page.drawText("APPLICATION RATE", {
      x: col3,
      y: tableTop,
      size: 9,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    page.drawText("RATE PER UNIT", {
      x: col4,
      y: tableTop,
      size: 9,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    page.drawText("AMOUNT", {
      x: col5,
      y: tableTop,
      size: 9,
      font: fontBold,
      color: rgb(0, 0, 0),
    })

    y -= 20

    // Table data - Line items from invoice
    const lineItems = payment.invoice.line_items || []
    lineItems.forEach((item: any, index: number) => {
      if (y < 150) {
        // Add new page if needed
        return
      }

      const serviceType = index === 0 ? "Reptile Control (Snakes, Wall Gecko, Lizards)" : "Insect Control (Mosquitoes, Cockroaches, Ants, Flies, Etc.)"
      
      page.drawText(serviceType, {
        x: col1,
        y,
        size: 8,
        font,
        color: rgb(0, 0, 0),
      })
      
      page.drawText(item.chemical_name.toUpperCase(), {
        x: col2,
        y,
        size: 8,
        font,
        color: rgb(0, 0, 0),
      })
      
      page.drawText(item.quantity.toFixed(0), {
        x: col3,
        y,
        size: 8,
        font,
        color: rgb(0, 0, 0),
      })
      
      page.drawText(item.unit_rate.toFixed(2), {
        x: col4,
        y,
        size: 8,
        font,
        color: rgb(0, 0, 0),
      })
      
      page.drawText(item.total.toFixed(2), {
        x: col5,
        y,
        size: 8,
        font,
        color: rgb(0, 0, 0),
      })

      y -= 15
    })

    y -= 20

    // Payment details
    page.drawText(`METHOD OF PAYMENT:   ${payment.payment_method.toUpperCase()}`, {
      x: 50,
      y,
      size: 10,
      font: fontBold,
      color: rgb(0, 0, 0),
    })

    y -= 30

    // VAT Inclusive Total
    page.drawText("VAT INCLUSIVE ESTIMATE TOTAL", {
      x: 350,
      y,
      size: 9,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    page.drawText(payment.invoice.total_amount.toFixed(2), {
      x: 520,
      y,
      size: 9,
      font: fontBold,
      color: rgb(0, 0, 0),
    })

    y -= 25

    // Payment Made
    page.drawText("PAYMENT MADE", {
      x: 350,
      y,
      size: 11,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    page.drawText(payment.amount.toFixed(2), {
      x: 520,
      y,
      size: 11,
      font: fontBold,
      color: rgb(0, 0, 0),
    })

    y -= 20

    // Account/Payment Details
    if (payment.reference_number) {
      page.drawText(`ACCOUNT/PAYMENT DETAILS: ${payment.reference_number}`, {
        x: 50,
        y,
        size: 9,
        font,
        color: rgb(0, 0, 0),
      })
      y -= 15
    }

    // Discount
    const discount = payment.invoice.discount_amount || 0
    page.drawText(`Discount  ${discount.toFixed(2)}`, {
      x: 520,
      y,
      size: 9,
      font: fontBold,
      color: rgb(0, 0, 0),
    })

    y -= 30

    // Payment Date
    const paymentDate = new Date(payment.payment_date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
    page.drawText(`PAYMENT DATE  ${paymentDate}`, {
      x: 50,
      y,
      size: 9,
      font: fontBold,
      color: rgb(0, 0, 0),
    })

    y -= 40

    // Prepared by section
    page.drawText("PREPARED BY :", {
      x: 50,
      y,
      size: 9,
      font: fontBold,
      color: rgb(0, 0, 0),
    })

    page.drawText(`ACCOUNT STAFF :${payment.created_by_user?.full_name || "N/A"}`, {
      x: 400,
      y,
      size: 9,
      font,
      color: rgb(0, 0, 0),
    })

    y -= 20

    page.drawText("MARKETING OFFICER IN -CHARGE", {
      x: 50,
      y,
      size: 9,
      font: fontBold,
      color: rgb(0, 0, 0),
    })

    const userRoleData = Array.isArray(payment.created_by_user?.roles) ? payment.created_by_user.roles[0] : payment.created_by_user?.roles
    const userRole = userRoleData?.name || "N/A"
    page.drawText(`RANK :   ${userRole.toUpperCase()}`, {
      x: 400,
      y,
      size: 9,
      font,
      color: rgb(0, 0, 0),
    })

    y -= 30

    // Region/Location
    page.drawText(`Region/Location : ${payment.invoice.location?.name || "N/A"}`, {
      x: 50,
      y,
      size: 9,
      font,
      color: rgb(0, 0, 0),
    })

    page.drawText("Signature :.............................................", {
      x: 400,
      y: y - 12,
      size: 9,
      font,
      color: rgb(0, 0, 0),
    })

    y -= 40

    // Status section
    page.drawText("STATUS OF SERVICE/PAYMENT : PAYMENT EFFECTED BY CLIENT", {
      x: 50,
      y,
      size: 10,
      font: fontBold,
      color: rgb(0, 0, 0),
    })

    y -= 25

    page.drawText("TEAM ASSIGNED AND COMPLETION :                        - 2023-11-07", {
      x: 50,
      y,
      size: 9,
      font,
      color: rgb(0, 0, 0),
    })

    y -= 30

    // Remark
    page.drawText(`REMARK : ${payment.notes || "full payment"}`, {
      x: 50,
      y,
      size: 9,
      font: fontBold,
      color: rgb(0, 0, 0),
    })

    y -= 60

    // Footer
    const serialNumber = `SN- QCC/RceiPt-${id.slice(0, 3).toUpperCase()}`
    page.drawText(serialNumber, {
      x: width - 150,
      y: 80,
      size: 8,
      font,
      color: rgb(0, 0, 0),
    })

    page.drawText("BY QCC ISD", {
      x: 50,
      y: 50,
      size: 9,
      font: fontBold,
      color: rgb(0, 0, 0),
    })

    const printDate = new Date().toLocaleString("en-US", {
      month: "long",
      day: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
    page.drawText(`PRINTED ON :  ${printDate}`, {
      x: width - 250,
      y: 50,
      size: 8,
      font,
      color: rgb(0, 0, 0),
    })

    const pdfBytes = await pdfDoc.save()

    return new NextResponse(pdfBytes.buffer as ArrayBuffer, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="payment-receipt-${payment.payment_reference}.pdf"`,
      },
    })
  } catch (error) {
    console.error("Error generating payment PDF:", error)
    return NextResponse.json({ error: "Failed to generate PDF" }, { status: 500 })
  }
}
