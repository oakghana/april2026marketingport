/**
 * Email template for invoice with Mobile Money payment link
 */

interface InvoiceEmailWithMomoProps {
  clientName: string
  invoiceNumber: string
  invoiceAmount: number
  dueDate: string
  invoiceId: string
  services: string[]
  paymentLink: string
}

export function generateInvoiceEmailWithMomo({
  clientName,
  invoiceNumber,
  invoiceAmount,
  dueDate,
  invoiceId,
  services,
  paymentLink,
}: InvoiceEmailWithMomoProps): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Invoice ${invoiceNumber}</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px 20px;
      text-align: center;
      border-radius: 8px 8px 0 0;
    }
    .header h1 {
      margin: 0;
      font-size: 28px;
    }
    .content {
      background: #f9fafb;
      padding: 30px 20px;
      border: 1px solid #e5e7eb;
    }
    .invoice-details {
      background: white;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 20px;
    }
    .detail-row {
      display: flex;
      justify-content: space-between;
      padding: 10px 0;
      border-bottom: 1px solid #e5e7eb;
    }
    .detail-row:last-child {
      border-bottom: none;
    }
    .detail-label {
      font-weight: 600;
      color: #6b7280;
    }
    .detail-value {
      color: #111827;
    }
    .services-list {
      background: white;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 20px;
    }
    .services-list h3 {
      margin-top: 0;
      color: #111827;
    }
    .service-item {
      padding: 8px 0;
      border-bottom: 1px dashed #e5e7eb;
    }
    .service-item:last-child {
      border-bottom: none;
    }
    .total-amount {
      background: #fff;
      padding: 20px;
      border-radius: 8px;
      text-align: center;
      margin-bottom: 30px;
    }
    .total-amount .label {
      font-size: 14px;
      color: #6b7280;
      margin-bottom: 5px;
    }
    .total-amount .amount {
      font-size: 36px;
      font-weight: bold;
      color: #111827;
    }
    .payment-section {
      background: white;
      padding: 30px 20px;
      border-radius: 8px;
      text-align: center;
      margin-bottom: 20px;
    }
    .payment-section h2 {
      margin-top: 0;
      color: #111827;
    }
    .momo-button {
      display: inline-block;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 16px 40px;
      text-decoration: none;
      border-radius: 8px;
      font-weight: bold;
      font-size: 18px;
      margin: 20px 0;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    }
    .momo-button:hover {
      opacity: 0.9;
    }
    .network-logos {
      display: flex;
      justify-content: center;
      gap: 20px;
      margin-top: 20px;
      flex-wrap: wrap;
    }
    .network-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 10px;
    }
    .network-name {
      font-size: 12px;
      color: #6b7280;
      margin-top: 5px;
    }
    .instructions {
      background: #fef3c7;
      border-left: 4px solid #f59e0b;
      padding: 15px;
      margin: 20px 0;
      border-radius: 4px;
    }
    .instructions h4 {
      margin-top: 0;
      color: #92400e;
    }
    .instructions ol {
      margin: 10px 0;
      padding-left: 20px;
    }
    .instructions li {
      margin: 5px 0;
      color: #78350f;
    }
    .footer {
      text-align: center;
      padding: 20px;
      color: #6b7280;
      font-size: 14px;
    }
    .footer a {
      color: #667eea;
      text-decoration: none;
    }
    @media only screen and (max-width: 600px) {
      body {
        padding: 10px;
      }
      .header h1 {
        font-size: 22px;
      }
      .total-amount .amount {
        font-size: 28px;
      }
      .momo-button {
        padding: 14px 30px;
        font-size: 16px;
      }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>📄 Invoice Received</h1>
    <p>Invoice #${invoiceNumber}</p>
  </div>
  
  <div class="content">
    <p>Dear <strong>${clientName}</strong>,</p>
    <p>Thank you for your business! Please find your invoice details below.</p>
    
    <div class="invoice-details">
      <div class="detail-row">
        <span class="detail-label">Invoice Number:</span>
        <span class="detail-value">${invoiceNumber}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Issue Date:</span>
        <span class="detail-value">${new Date().toLocaleDateString()}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Due Date:</span>
        <span class="detail-value">${new Date(dueDate).toLocaleDateString()}</span>
      </div>
    </div>

    ${services.length > 0 ? `
    <div class="services-list">
      <h3>Services Provided</h3>
      ${services.map(service => `<div class="service-item">✓ ${service}</div>`).join('')}
    </div>
    ` : ''}

    <div class="total-amount">
      <div class="label">Total Amount Due</div>
      <div class="amount">GH₵ ${invoiceAmount.toFixed(2)}</div>
    </div>

    <div class="payment-section">
      <h2>💰 Pay with Mobile Money</h2>
      <p>Make payment quickly and securely using your mobile money account</p>
      
      <a href="${paymentLink}" class="momo-button">
        📱 Pay Now with Mobile Money
      </a>
      
      <div class="network-logos">
        <div class="network-item">
          <div style="width: 50px; height: 50px; background: #FFCC00; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; color: #000;">MTN</div>
          <span class="network-name">MTN MoMo</span>
        </div>
        <div class="network-item">
          <div style="width: 50px; height: 50px; background: #E60000; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; color: #fff; font-size: 12px;">VOD</div>
          <span class="network-name">Vodafone Cash</span>
        </div>
        <div class="network-item">
          <div style="width: 50px; height: 50px; background: #00A651; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; color: #fff; font-size: 12px;">AT</div>
          <span class="network-name">AirtelTigo</span>
        </div>
      </div>

      <div class="instructions">
        <h4>📋 How to Pay:</h4>
        <ol>
          <li>Click the "Pay Now" button above</li>
          <li>Enter your mobile money number</li>
          <li>Select your network provider</li>
          <li>Approve the payment prompt on your phone</li>
          <li>You're done! Payment confirmed instantly</li>
        </ol>
      </div>
    </div>

    <div style="background: white; padding: 20px; border-radius: 8px; margin-top: 20px;">
      <h3 style="margin-top: 0;">Alternative Payment Methods</h3>
      <p>You can also pay via:</p>
      <ul>
        <li><strong>Bank Transfer:</strong> Contact our accounts department</li>
        <li><strong>Cash:</strong> Visit our office during business hours</li>
        <li><strong>Cheque:</strong> Made payable to [Company Name]</li>
      </ul>
    </div>

    <p style="margin-top: 30px; font-size: 14px; color: #6b7280;">
      If you have any questions about this invoice, please don't hesitate to contact us.
    </p>

    <p style="margin-top: 20px;">
      Best regards,<br>
      <strong>QUALITY CONTROL COMPANY LIMITED (COCOBOD)</strong>
    </p>
  </div>

  <div class="footer">
    <p>This is an automated email. Please do not reply directly to this message.</p>
    <p>Payment Link: <a href="${paymentLink}">${paymentLink}</a></p>
    <p>&copy; ${new Date().getFullYear()} QUALITY CONTROL COMPANY LIMITED. All rights reserved.</p>
  </div>
</body>
</html>
  `.trim()
}

/**
 * Generate payment link for invoice
 */
export function generatePaymentLink(invoiceId: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  return `${baseUrl}/pay/${invoiceId}`
}
