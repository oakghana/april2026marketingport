import { jsPDF } from 'jspdf'
import 'jspdf-autotable'

interface EstimateData {
  jcr_number: string
  client_name: string
  client_email: string
  business_name?: string
  location: string
  total_amount: number
  discount_percentage: number
  commission_percentage: number
  final_amount: number
  items: Array<{
    name: string
    type: string
    quantity: number
    unit: string
    unit_price: number
    total_price: number
  }>
  created_date: string
  approved_date?: string
  approved_by?: string
  notes?: string
}

interface InvoiceData {
  invoice_number: string
  client_name: string
  client_email: string
  business_name?: string
  location: string
  total_amount: number
  tax_amount?: number
  final_amount: number
  due_date: string
  items: Array<{
    description: string
    quantity: number
    unit_price: number
    total_price: number
  }>
  created_date: string
  payment_terms?: string
  notes?: string
}

interface PaymentData {
  receipt_number: string
  client_name: string
  client_email: string
  business_name?: string
  amount_paid: number
  payment_method: string
  payment_date: string
  invoice_number?: string
  balance_due?: number
  notes?: string
}

class ClientPortalPDFGenerator {
  private static addHeader(doc: jsPDF, title: string) {
    // Company logo/header
    doc.setFontSize(20)
    doc.setTextColor(0, 100, 200)
    doc.text('PEST CONTROL SERVICES', 20, 25)
    
    doc.setFontSize(10)
    doc.setTextColor(100, 100, 100)
    doc.text('Professional Pest Management Solutions', 20, 32)
    doc.text('Phone: +233 XXX XXX XXX | Email: info@pestcontrol.com', 20, 38)
    
    // Document title
    doc.setFontSize(16)
    doc.setTextColor(0, 0, 0)
    doc.text(title, 20, 55)
    
    // Date
    doc.setFontSize(10)
    doc.setTextColor(100, 100, 100)
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 150, 55)
    
    // Line separator
    doc.setDrawColor(200, 200, 200)
    doc.line(20, 60, 190, 60)
    
    return 70 // Return Y position for content start
  }

  private static addFooter(doc: jsPDF) {
    const pageHeight = doc.internal.pageSize.height
    
    doc.setDrawColor(200, 200, 200)
    doc.line(20, pageHeight - 30, 190, pageHeight - 30)
    
    doc.setFontSize(8)
    doc.setTextColor(100, 100, 100)
    doc.text('This document was generated automatically by our system.', 20, pageHeight - 20)
    doc.text('For questions, contact us at support@pestcontrol.com', 20, pageHeight - 15)
    doc.text(`Page ${doc.getCurrentPageInfo().pageNumber}`, 170, pageHeight - 20)
  }

  public static generateEstimatePDF(estimateData: EstimateData): Uint8Array {
    const doc = new jsPDF()
    
    // Header
    let yPos = this.addHeader(doc, `ESTIMATE ${estimateData.jcr_number}`)
    
    // Client Information
    doc.setFontSize(12)
    doc.setTextColor(0, 0, 0)
    doc.text('ESTIMATE FOR:', 20, yPos)
    yPos += 10
    
    doc.setFontSize(10)
    doc.text(`Client: ${estimateData.client_name}`, 20, yPos)
    yPos += 6
    doc.text(`Email: ${estimateData.client_email}`, 20, yPos)
    yPos += 6
    if (estimateData.business_name) {
      doc.text(`Business: ${estimateData.business_name}`, 20, yPos)
      yPos += 6
    }
    doc.text(`Location: ${estimateData.location}`, 20, yPos)
    yPos += 6
    doc.text(`Created: ${new Date(estimateData.created_date).toLocaleDateString()}`, 20, yPos)
    if (estimateData.approved_date) {
      yPos += 6
      doc.text(`Approved: ${new Date(estimateData.approved_date).toLocaleDateString()}`, 20, yPos)
      
      // Add approval stamp
      doc.setDrawColor(0, 150, 0)
      doc.setFillColor(240, 255, 240)
      doc.setTextColor(0, 100, 0)
      doc.setFont(undefined, 'bold')
      doc.setFontSize(8)
      
      // Draw approval stamp box
      doc.rect(140, yPos - 8, 45, 12, 'FD')
      doc.text('✓ APPROVED & SIGNED', 142, yPos - 2)
      
      // Reset font
      doc.setTextColor(0, 0, 0)
      doc.setFont(undefined, 'normal')
      doc.setFontSize(10)
    }
    yPos += 15
    
    // Items table
    const tableColumns = ['Item', 'Type', 'Qty', 'Unit', 'Unit Price', 'Total']
    const tableRows = estimateData.items.map(item => [
      item.name,
      item.type,
      item.quantity.toString(),
      item.unit,
      `GHS ${item.unit_price.toFixed(2)}`,
      `GHS ${item.total_price.toFixed(2)}`
    ])
    
    // @ts-ignore - jspdf-autotable types
    doc.autoTable({
      startY: yPos,
      head: [tableColumns],
      body: tableRows,
      theme: 'grid',
      styles: { fontSize: 9 },
      headStyles: { fillColor: [70, 130, 180] },
      columnStyles: {
        0: { cellWidth: 50 },
        1: { cellWidth: 20 },
        2: { cellWidth: 15 },
        3: { cellWidth: 15 },
        4: { cellWidth: 25 },
        5: { cellWidth: 25 }
      }
    })
    
    // @ts-ignore
    yPos = doc.lastAutoTable.finalY + 10
    
    // Cost Summary
    doc.setFontSize(10)
    const summaryStartX = 120
    doc.text(`Subtotal: GHS ${estimateData.total_amount.toFixed(2)}`, summaryStartX, yPos)
    yPos += 6
    
    if (estimateData.discount_percentage > 0) {
      const discount = estimateData.total_amount * (estimateData.discount_percentage / 100)
      doc.setTextColor(200, 0, 0)
      doc.text(`Discount (${estimateData.discount_percentage}%): -GHS ${discount.toFixed(2)}`, summaryStartX, yPos)
      yPos += 6
      doc.setTextColor(0, 0, 0)
    }
    
    if (estimateData.commission_percentage > 0) {
      const commission = estimateData.total_amount * (estimateData.commission_percentage / 100)
      doc.setTextColor(0, 150, 0)
      doc.text(`Commission (${estimateData.commission_percentage}%): +GHS ${commission.toFixed(2)}`, summaryStartX, yPos)
      yPos += 6
      doc.setTextColor(0, 0, 0)
    }
    
    // Final amount
    doc.setFontSize(12)
    doc.setFont(undefined, 'bold')
    doc.text(`TOTAL: GHS ${estimateData.final_amount.toFixed(2)}`, summaryStartX, yPos)
    doc.setFont(undefined, 'normal')
    yPos += 15
    
    // Notes
    if (estimateData.notes) {
      doc.setFontSize(10)
      doc.text('Notes:', 20, yPos)
      yPos += 6
      
      // Split long text
      const splitNotes = doc.splitTextToSize(estimateData.notes, 170)
      doc.text(splitNotes, 20, yPos)
      yPos += splitNotes.length * 6
    }
    
    // Terms and conditions
    yPos += 10
    doc.setFontSize(9)
    doc.setTextColor(100, 100, 100)
    doc.text('TERMS AND CONDITIONS:', 20, yPos)
    yPos += 6
    doc.text('• This estimate is valid for 30 days from the date of issue.', 20, yPos)
    yPos += 4
    doc.text('• Prices are subject to change without notice.', 20, yPos)
    yPos += 4
    doc.text('• Payment terms: Net 30 days from invoice date.', 20, yPos)
    
    // Footer
    this.addFooter(doc)
    
    return doc.output('arraybuffer')
  }

  public static generateInvoicePDF(invoiceData: InvoiceData): Uint8Array {
    const doc = new jsPDF()
    
    // Header
    let yPos = this.addHeader(doc, `INVOICE ${invoiceData.invoice_number}`)
    
    // Invoice details
    doc.setFontSize(12)
    doc.setTextColor(0, 0, 0)
    doc.text('BILL TO:', 20, yPos)
    
    // Due date (right side)
    doc.text('DUE DATE:', 120, yPos)
    yPos += 10
    
    doc.setFontSize(10)
    doc.text(`Client: ${invoiceData.client_name}`, 20, yPos)
    doc.text(`${new Date(invoiceData.due_date).toLocaleDateString()}`, 120, yPos)
    yPos += 6
    doc.text(`Email: ${invoiceData.client_email}`, 20, yPos)
    yPos += 6
    if (invoiceData.business_name) {
      doc.text(`Business: ${invoiceData.business_name}`, 20, yPos)
      yPos += 6
    }
    doc.text(`Location: ${invoiceData.location}`, 20, yPos)
    
    // Add invoice approval stamp
    doc.setDrawColor(150, 0, 0)
    doc.setFillColor(255, 240, 240)
    doc.setTextColor(150, 0, 0)
    doc.setFont(undefined, 'bold')
    doc.setFontSize(8)
    
    // Draw invoice approval stamp box
    doc.rect(140, yPos - 8, 45, 12, 'FD')
    doc.text('✓ INVOICE APPROVED', 142, yPos - 2)
    
    // Reset font
    doc.setTextColor(0, 0, 0)
    doc.setFont(undefined, 'normal')
    doc.setFontSize(10)
    
    yPos += 15
    
    // Items table
    const tableColumns = ['Description', 'Qty', 'Unit Price', 'Total']
    const tableRows = invoiceData.items.map(item => [
      item.description,
      item.quantity.toString(),
      `GHS ${item.unit_price.toFixed(2)}`,
      `GHS ${item.total_price.toFixed(2)}`
    ])
    
    // @ts-ignore
    doc.autoTable({
      startY: yPos,
      head: [tableColumns],
      body: tableRows,
      theme: 'grid',
      styles: { fontSize: 9 },
      headStyles: { fillColor: [180, 60, 60] }
    })
    
    // @ts-ignore
    yPos = doc.lastAutoTable.finalY + 10
    
    // Payment summary
    const summaryStartX = 120
    doc.setFontSize(10)
    doc.text(`Subtotal: GHS ${invoiceData.total_amount.toFixed(2)}`, summaryStartX, yPos)
    yPos += 6
    
    if (invoiceData.tax_amount) {
      doc.text(`Tax: GHS ${invoiceData.tax_amount.toFixed(2)}`, summaryStartX, yPos)
      yPos += 6
    }
    
    doc.setFontSize(12)
    doc.setFont(undefined, 'bold')
    doc.text(`AMOUNT DUE: GHS ${invoiceData.final_amount.toFixed(2)}`, summaryStartX, yPos)
    
    this.addFooter(doc)
    
    return doc.output('arraybuffer')
  }

  public static generateReceiptPDF(paymentData: PaymentData): Uint8Array {
    const doc = new jsPDF()
    
    // Header
    let yPos = this.addHeader(doc, `PAYMENT RECEIPT ${paymentData.receipt_number}`)
    
    // Payment details
    doc.setFontSize(12)
    doc.setTextColor(0, 0, 0)
    doc.text('PAYMENT RECEIVED FROM:', 20, yPos)
    yPos += 10
    
    doc.setFontSize(10)
    doc.text(`Client: ${paymentData.client_name}`, 20, yPos)
    yPos += 6
    doc.text(`Email: ${paymentData.client_email}`, 20, yPos)
    yPos += 6
    if (paymentData.business_name) {
      doc.text(`Business: ${paymentData.business_name}`, 20, yPos)
      yPos += 6
    }
    doc.text(`Payment Date: ${new Date(paymentData.payment_date).toLocaleDateString()}`, 20, yPos)
    yPos += 6
    doc.text(`Payment Method: ${paymentData.payment_method}`, 20, yPos)
    
    // Add payment receipt stamp
    doc.setDrawColor(0, 100, 150)
    doc.setFillColor(240, 248, 255)
    doc.setTextColor(0, 100, 150)
    doc.setFont(undefined, 'bold')
    doc.setFontSize(8)
    
    // Draw payment receipt stamp box
    doc.rect(140, yPos - 8, 45, 12, 'FD')
    doc.text('✓ RECEIPT VERIFIED', 142, yPos - 2)
    
    // Reset font
    doc.setTextColor(0, 0, 0)
    doc.setFont(undefined, 'normal')
    doc.setFontSize(10)
    
    yPos += 15
    
    // Payment summary box
    doc.setDrawColor(0, 150, 0)
    doc.setFillColor(240, 255, 240)
    doc.rect(20, yPos, 170, 40, 'FD')
    
    doc.setFontSize(14)
    doc.setTextColor(0, 100, 0)
    doc.text('AMOUNT PAID:', 30, yPos + 15)
    doc.setFontSize(18)
    doc.setFont(undefined, 'bold')
    doc.text(`GHS ${paymentData.amount_paid.toFixed(2)}`, 30, yPos + 30)
    
    if (paymentData.invoice_number) {
      doc.setFontSize(10)
      doc.setTextColor(0, 0, 0)
      doc.setFont(undefined, 'normal')
      doc.text(`For Invoice: ${paymentData.invoice_number}`, 120, yPos + 20)
    }
    
    if (paymentData.balance_due !== undefined) {
      doc.text(`Balance Due: GHS ${paymentData.balance_due.toFixed(2)}`, 120, yPos + 30)
    }
    
    yPos += 60
    
    // Thank you message
    doc.setFontSize(12)
    doc.setTextColor(0, 100, 200)
    doc.text('Thank you for your payment!', 20, yPos)
    yPos += 10
    
    doc.setFontSize(10)
    doc.setTextColor(0, 0, 0)
    doc.text('This receipt confirms that payment has been received and processed.', 20, yPos)
    
    this.addFooter(doc)
    
    return doc.output('arraybuffer')
  }
}

export { ClientPortalPDFGenerator }
export type { EstimateData, InvoiceData, PaymentData }
