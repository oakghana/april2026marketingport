import type { Payment, Invoice, Estimate } from "./mock-data"
import { COMPANY_LOGO_BASE64 } from "./logo-base64"

// COCOBOD Logo path
const COCOBOD_LOGO = "/images/cocobod-logo.png"

export function generatePaymentPDF(payment: Payment, invoice: Invoice, estimate?: Estimate) {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Payment Summary ${payment.reference}</title>
      <style>
        @page { size: A4; margin: 15mm; }
        body {
          font-family: Arial, sans-serif;
          font-size: 10pt;
          line-height: 1.4;
          color: #000;
          margin: 0;
          padding: 15px;
        }
        .header {
          text-align: center;
          margin-bottom: 20px;
        }
        .logo {
          width: 80px;
          height: 80px;
          margin: 0 auto 10px;
        }
        .company-name {
          font-size: 14pt;
          font-weight: bold;
          margin: 3px 0;
        }
        .title {
          font-size: 16pt;
          font-weight: bold;
          text-align: center;
          margin: 15px 0;
          text-decoration: underline;
        }
        .client-info {
          margin: 15px 0;
          display: flex;
          justify-content: space-between;
        }
        .gps-location {
          text-align: right;
          font-size: 9pt;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin: 15px 0;
          font-size: 9pt;
        }
        th {
          background-color: #f5f5f5;
          border: 1px solid #000;
          padding: 8px;
          text-align: left;
          font-weight: bold;
        }
        td {
          border: 1px solid #000;
          padding: 8px;
        }
        .section-title {
          font-weight: bold;
          margin: 20px 0 10px 0;
          font-size: 11pt;
        }
        .detail-row {
          display: flex;
          justify-content: space-between;
          padding: 5px 0;
          font-size: 10pt;
        }
        .signature-section {
          margin-top: 30px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 40px;
        }
        .signature-line {
          margin-top: 40px;
          padding-top: 5px;
        }
        .footer {
          margin-top: 30px;
          font-size: 8pt;
        }
        .status {
          font-weight: bold;
          margin: 15px 0;
        }
        .text-right {
          text-align: right;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <img src="${COCOBOD_LOGO}" alt="COCOBOD Logo" class="logo" style="width: 120px; height: 120px; object-fit: contain;" onerror="this.style.display='none'" />
        <div class="company-name">QUALITY CONTROL COMPANY LIMITED</div>
        <div class="company-name">(COCOBOD)</div>
      </div>

      <div class="title">PAYMENT SUMMARY</div>

      <div class="client-info">
        <div><strong>Name of Client : ${payment.clientName}</strong></div>
        <div class="gps-location">GPS LOCATION: ${payment.location}</div>
      </div>

      <table>
        <thead>
          <tr>
            <th>APPLICATION AGAINST</th>
            <th>CHEMICAL USED</th>
            <th class="text-right">APPLICATION RATE</th>
            <th class="text-right">RATE PER UNIT</th>
            <th class="text-right">AMOUNT</th>
          </tr>
        </thead>
        <tbody>
          ${
            estimate
              ? estimate.lineItems
                  .map(
                    (item) => `
            <tr>
              <td>${item.against}</td>
              <td>${item.chemical}</td>
              <td class="text-right">${item.quantity}</td>
              <td class="text-right">${item.rate.toFixed(2)}</td>
              <td class="text-right">${item.total.toFixed(2)}</td>
            </tr>
          `,
                  )
                  .join("")
              : invoice.lineItems
                  .map(
                    (item) => `
            <tr>
              <td>${item.description.split(" - ")[0] || "Pest Control Service"}</td>
              <td>${item.description.includes(" - ") ? item.description.split(" - ")[1] : item.description}</td>
              <td class="text-right">${item.quantity}</td>
              <td class="text-right">${item.unitPrice.toFixed(2)}</td>
              <td class="text-right">${item.total.toFixed(2)}</td>
            </tr>
          `,
                  )
                  .join("")
          }
        </tbody>
      </table>

      <div class="section-title">METHOD OF PAYMENT:</div>
      <div class="detail-row">
        <span>${payment.method}</span>
        <span></span>
      </div>

      <div class="section-title">ACCOUNT/PAYMENT DETAILS:</div>
      <div class="detail-row">
        <span></span>
        <span style="font-weight: bold;">VAT INCLUSIVE ESTIMATE TOTAL</span>
        <span style="font-weight: bold;">${payment.amount.toFixed(2)}</span>
      </div>

      <div class="section-title">PAYMENT MADE</div>
      <div class="detail-row">
        <span>Payment Date: ${payment.date}</span>
        <span>Reference: ${payment.reference}</span>
        <span style="font-style: italic;">Discount: ${payment.discount}</span>
      </div>

      <div class="signature-section">
        <div>
          <div><strong>PREPARED BY :</strong></div>
          <div style="margin-top: 10px;"><strong>MARKETING OFFICER IN-CHARGE</strong></div>
          <div style="margin-top: 10px;">Region/Location : ${payment.region}</div>
        </div>
        <div>
          <div><strong>ACCOUNT STAFF :</strong> ${payment.processedBy || "N/A"}</div>
          <div style="margin-top: 10px;"><strong>RANK :</strong></div>
          <div style="margin-top: 10px;">Signature :...............................................</div>
        </div>
      </div>

      <div class="status">
        STATUS OF SERVICE/PAYMENT : ${payment.status.toUpperCase()}
      </div>

      <div class="section-title">TEAM ASSIGNED AND COMPLETION :</div>
      <div style="height: 20px;"></div>

      <div class="section-title">REMARK :</div>
      <div style="height: 30px;"></div>

      <div class="footer">
        <div style="display: flex; justify-content: space-between; margin-top: 40px;">
          <div>BY QCC ISD</div>
          <div>PRINTED ON : ${new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })} / ${new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true })}</div>
        </div>
        <div style="text-align: right; margin-top: 10px;">SN.: QCC/NoPP.${payment.reference.split("-")[1]}</div>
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
