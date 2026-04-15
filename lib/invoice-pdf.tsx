import type { Invoice } from "./mock-data"
import { COMPANY_LOGO_BASE64 } from "./logo-base64"

export function generateInvoicePDF(invoice: Invoice) {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Invoice ${invoice.invoiceNumber}</title>
      <style>
        @page { size: A4; margin: 12mm; }
        * { box-sizing: border-box; }
        body {
          font-family: Arial, sans-serif;
          font-size: 9pt;
          line-height: 1.3;
          color: #000;
          margin: 0;
          padding: 0;
          background: white;
        }
        .header {
          text-align: center;
          margin-bottom: 15px;
          padding-bottom: 10px;
          border-bottom: 2px solid #000;
        }
        .logo {
          width: 50px;
          height: 50px;
          margin: 0 auto 5px;
          object-fit: contain;
        }
        .company-name {
          font-size: 14pt;
          font-weight: 700;
          margin: 3px 0 1px 0;
          color: #000;
          letter-spacing: 0.3px;
          text-transform: uppercase;
        }
        .company-subtitle {
          font-size: 10pt;
          font-weight: 600;
          margin: 1px 0;
          color: #000;
        }
        .company-address {
          font-size: 8pt;
          margin: 0.5px 0;
          color: #000;
        }
        .company-contact {
          font-size: 7.5pt;
          margin: 2px 0 0 0;
          color: #000;
        }
        .invoice-title {
          font-size: 16pt;
          font-weight: 700;
          text-align: center;
          margin: 12px 0 10px 0;
          color: #000;
          text-decoration: underline;
        }
        .customer-info {
          font-size: 10pt;
          font-weight: 600;
          margin: 12px 0;
          color: #000;
          padding: 5px 0;
        }
        .invoice-meta {
          width: 100%;
          margin-bottom: 15px;
          font-size: 8.5pt;
          border-collapse: collapse;
        }
        .invoice-meta td {
          padding: 3px 8px;
          vertical-align: top;
        }
        .meta-label {
          font-weight: 600;
          color: #000;
          white-space: nowrap;
          padding-right: 5px;
        }
        .meta-value {
          color: #000;
          font-weight: 400;
        }
        .items-table {
          width: 100%;
          border-collapse: collapse;
          margin: 15px 0 10px 0;
          font-size: 8.5pt;
          border: 1px solid #000;
        }
        .items-table th {
          background: #fff;
          color: #000;
          padding: 6px 4px;
          text-align: center;
          font-weight: 700;
          font-size: 8.5pt;
          border: 1px solid #000;
          white-space: nowrap;
        }
        .items-table td {
          padding: 5px 4px;
          vertical-align: middle;
          border: 1px solid #000;
        }
        .text-right {
          text-align: right;
        }
        .text-center {
          text-align: center;
        }
        .comments {
          margin: 10px 0;
          font-size: 8pt;
          padding: 0;
          color: #000;
        }
        .totals-section {
          margin-top: 15px;
        }
        .totals-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 8.5pt;
        }
        .totals-table td {
          border: none;
          padding: 3px 5px 3px 0;
        }
        .total-label {
          text-align: right;
          font-weight: 400;
          width: 75%;
          color: #000;
          padding-right: 15px;
        }
        .total-value {
          text-align: right;
          width: 25%;
          font-weight: 400;
          color: #000;
        }
        .subtotal-line {
          border-bottom: 1px solid #000;
        }
        .grand-total {
          font-weight: 700 !important;
        }
        .grand-total .total-label,
        .grand-total .total-value {
          font-weight: 700 !important;
          padding-top: 5px !important;
        }
        .signatures {
          margin-top: 35px;
          width: 100%;
          border-collapse: collapse;
        }
        .signatures td {
          width: 50%;
          text-align: center;
          vertical-align: bottom;
          padding: 0 20px;
        }
        .signature-line {
          border-top: 1.5px dotted #000;
          padding-top: 5px;
          margin-top: 40px;
          font-weight: 400;
          font-size: 8pt;
          color: #000;
        }
        .footer {
          margin-top: 25px;
          text-align: center;
          font-size: 7.5pt;
          color: #000;
          font-style: italic;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <img src="${COMPANY_LOGO_BASE64}" alt="Company Logo" class="logo" onerror="this.style.display='none'" />
        <div class="company-name">QUALITY CONTROL COMPANY LIMITED</div>
        <div class="company-subtitle">(COCOBOD)</div>
        <div class="company-address">P.O BOX M54</div>
        <div class="company-address">ACCRA</div>
        <div class="company-contact">www.qccgh.com/info@qccgh.com/GA-105-8378/+233-571-461-114</div>
      </div>

      <div class="invoice-title">INVOICE</div>

      <div class="customer-info">CUSTOMER : ${invoice.clientName || 'Unknown Client'}</div>

      <table class="invoice-meta">
        <tr>
          <td class="meta-label">Invoice Number</td>
          <td class="meta-value">${invoice.invoiceNumber}</td>
          <td class="meta-label">Terms of Payment</td>
          <td class="meta-value">${invoice.termsOfPayment || 'Cheque'}</td>
        </tr>
        <tr>
          <td class="meta-label">Invoice Date</td>
          <td class="meta-value">${invoice.date}</td>
          <td class="meta-label">Sales Person</td>
          <td class="meta-value">${invoice.salesPerson || invoice.preparedBy || invoice.createdBy || 'Marketing Staff'}</td>
        </tr>
        <tr>
          <td class="meta-label">Customer Number</td>
          <td class="meta-value">${invoice.customerNumber || '-'}</td>
          <td>&nbsp;</td>
          <td>&nbsp;</td>
        </tr>
      </table>

      <table class="items-table">
        <thead>
          <tr>
            <th style="width: 10%;">JCR No.</th>
            <th style="width: 45%;">Description/Comments</th>
            <th style="width: 15%;">Application Rate</th>
            <th style="width: 13%;">Rate Per Unit</th>
            <th style="width: 17%;">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${(invoice.lineItems || [])
            .map(
              (item) => `
            <tr>
              <td class="text-center">${invoice.jcrNumber || '-'}</td>
              <td style="padding-left: 5px;">${item.description}</td>
              <td class="text-right">${item.quantity || '-'}</td>
              <td class="text-right">${typeof item.unitPrice === 'number' ? item.unitPrice.toFixed(2) : '-'}</td>
              <td class="text-right" style="padding-right: 5px;">${typeof item.total === 'number' ? item.total.toFixed(2) : '-'}</td>
            </tr>
          `,
            )
            .join("")}
        </tbody>
      </table>

      <div class="comments">Comments: ${invoice.comments || '14 days credit'}</div>

      <div class="totals-section">
        <table class="totals-table">
          <tr>
            <td class="total-label">TOTAL</td>
            <td class="total-value">${invoice.subtotal.toFixed(2)}</td>
          </tr>
          <tr>
            <td class="total-label">DISCOUNT (${invoice.discount || 0}%)</td>
            <td class="total-value">${((invoice.subtotal * (invoice.discount || 0)) / 100).toFixed(2)}</td>
          </tr>
          <tr class="subtotal-line">
            <td class="total-label"></td>
            <td class="total-value">${(invoice.subtotal - (invoice.subtotal * (invoice.discount || 0)) / 100).toFixed(2)}</td>
          </tr>
          <tr>
            <td class="total-label">(A) TAX EXCLUSIVE TOTAL</td>
            <td class="total-value">${(invoice.subtotal - (invoice.subtotal * (invoice.discount || 0)) / 100).toFixed(2)}</td>
          </tr>
          <tr>
            <td class="total-label">(B) NHIL (2.5%)</td>
            <td class="total-value">${(Math.round((invoice.subtotal - (invoice.subtotal * (invoice.discount || 0)) / 100) * 0.025 * 100) / 100).toFixed(2)}</td>
          </tr>
          <tr>
            <td class="total-label">(C) GETFund (2.5%)</td>
            <td class="total-value">${(Math.round((invoice.subtotal - (invoice.subtotal * (invoice.discount || 0)) / 100) * 0.025 * 100) / 100).toFixed(2)}</td>
          </tr>
          <tr>
            <td class="total-label">VAT (15%)</td>
            <td class="total-value">${(Math.round((invoice.subtotal - (invoice.subtotal * (invoice.discount || 0)) / 100) * 0.15 * 100) / 100).toFixed(2)}</td>
          </tr>
          <tr>
            <td class="total-label">TOTAL TAX (20%)</td>
            <td class="total-value">${(Math.round((invoice.subtotal - (invoice.subtotal * (invoice.discount || 0)) / 100) * 0.20 * 100) / 100).toFixed(2)}</td>
          </tr>
          <tr class="grand-total">
            <td class="total-label">TOTAL TAX INCLUSIVE</td>
            <td class="total-value">${(Math.round((invoice.subtotal - (invoice.subtotal * (invoice.discount || 0)) / 100) * 1.20 * 100) / 100).toFixed(2)}</td>
          </tr>
        </table>
      </div>

      <table class="signatures">
        <tr>
          <td>
            <div class="signature-line">CHECKED BY: .........................</div>
          </td>
          <td>
            <div class="signature-line">APPROVED BY: .........................</div>
          </td>
        </tr>
      </table>

      <div class="footer">
        Please, in all payments, quote the Invoice Number above as your reference.
      </div>
    </body>
    </html>
  `

  const printWindow = window.open("", "_blank")
  if (printWindow) {
    printWindow.document.write(html)
    printWindow.document.close()
    printWindow.focus()
    setTimeout(() => {
      printWindow.print()
    }, 250)
  }
}
