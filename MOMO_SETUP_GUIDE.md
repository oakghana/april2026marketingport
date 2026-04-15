# Mobile Money (MOMO) Payment Integration Setup Guide

## Overview
This guide will help you set up mobile money payment integration for your application, allowing clients to pay invoices directly via MTN Mobile Money, Vodafone Cash, or AirtelTigo Money.

## Features
✅ Support for multiple providers (MTN, Vodafone, AirtelTigo)
✅ Automated payment verification
✅ Email invoices with payment links
✅ Real-time payment status updates
✅ Secure payment processing
✅ Automatic invoice status updates

## Prerequisites

1. **MTN Mobile Money Developer Account**
   - Sign up at: https://momodeveloper.mtn.com/
   - Subscribe to Collections API
   - Get API credentials (User ID, API Key, Subscription Key)

2. **Email Service (SMTP)**
   - Gmail, SendGrid, or any SMTP provider
   - SMTP credentials for sending emails

## Step 1: Database Setup

Run the SQL migration to create the `momo_transactions` table:

\`\`\`bash
# Navigate to Supabase SQL Editor and run:
\`\`\`

\`\`\`sql
-- File: prisma/migrations/20251107_create_momo_transactions/migration.sql
-- This creates the momo_transactions table and RLS policies
\`\`\`

Execute the migration file in your Supabase SQL Editor.

## Step 2: Environment Variables

Add these variables to your `.env.local` file:

\`\`\`env
# App URL (used for payment links in emails)
NEXT_PUBLIC_APP_URL=http://localhost:3000
# In production: NEXT_PUBLIC_APP_URL=https://your-domain.com

# MTN Mobile Money Configuration
MTN_MOMO_API_URL=https://sandbox.momodeveloper.mtn.com
MTN_MOMO_SUBSCRIPTION_KEY=your_subscription_key_here
MTN_MOMO_API_USER=your_api_user_id_here
MTN_MOMO_API_KEY=your_api_key_here
MTN_MOMO_ENVIRONMENT=sandbox
# Change to 'production' when going live

# Vodafone Cash (Optional - when available)
VODAFONE_CASH_API_URL=
VODAFONE_CASH_MERCHANT_ID=
VODAFONE_CASH_API_KEY=

# AirtelTigo Money (Optional - when available)
AIRTELTIGO_API_URL=
AIRTELTIGO_MERCHANT_ID=
AIRTELTIGO_API_KEY=

# SMTP Configuration for sending invoice emails
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM="Your Company <noreply@yourcompany.com>"
\`\`\`

## Step 3: MTN Mobile Money Setup

### Sandbox Testing

1. **Create MTN Developer Account**
   - Go to https://momodeveloper.mtn.com/
   - Sign up and verify your email

2. **Subscribe to Collections API**
   - Subscribe to "Collections" product
   - Copy your **Subscription Key**

3. **Create API User** (Sandbox)
   \`\`\`bash
   # Use the MTN API or their portal to create:
   # - API User ID
   # - API Key
   \`\`\`

4. **Test Numbers** (Sandbox)
   - MTN test numbers: 024XXXXXXX, 054XXXXXXX, etc.
   - Any valid format will work in sandbox

### Production Setup

1. **KYC Verification**
   - Submit business registration documents
   - Provide business bank account details
   - Complete KYC verification process

2. **Production Credentials**
   - Receive production API credentials
   - Update environment variables
   - Change `MTN_MOMO_ENVIRONMENT` to `production`

## Step 4: Install Dependencies

\`\`\`bash
npm install nodemailer
npm install --save-dev @types/nodemailer
\`\`\`

## Step 5: Usage

### Sending Invoice with MOMO Payment Link

\`\`\`typescript
// In your application
const response = await fetch('/api/invoices/send-with-momo', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    invoiceId: '123', // Your invoice ID
  }),
})

const data = await response.json()
console.log(data.paymentLink) // https://your-domain.com/pay/123
\`\`\`

### Direct Payment Link

Share this link with clients:
\`\`\`
https://your-domain.com/pay/{invoiceId}
\`\`\`

### Testing Payment Flow

1. **Send Invoice Email**
   - Go to invoices page
   - Click "Send with MOMO" button
   - Client receives email with payment link

2. **Make Payment**
   - Client clicks payment link
   - Enters mobile money number
   - Approves payment on phone
   - Payment processed automatically

3. **Verify Payment**
   - Check payments table
   - Invoice status updated automatically
   - Payment receipt generated

## Step 6: Testing

### Test Payment (Sandbox)

\`\`\`bash
# 1. Create a test invoice
# 2. Send email with payment link
# 3. Open payment link: http://localhost:3000/pay/[invoice-id]
# 4. Enter test phone number: 0245551234
# 5. Approve payment (sandbox auto-approves)
# 6. Check payment status updates
\`\`\`

### Test API Endpoints

\`\`\`bash
# Initiate payment
curl -X POST http://localhost:3000/api/payments/momo/initiate \
  -H "Content-Type: application/json" \
  -d '{
    "invoiceId": "1",
    "phoneNumber": "0245551234",
    "provider": "MTN"
  }'

# Check payment status
curl "http://localhost:3000/api/payments/momo/status?transactionId=MOMO-MTN-xxxxx"
\`\`\`

## Supported Network Providers

### MTN Mobile Money
- **Prefixes:** 024, 025, 054, 055, 059
- **Dial Code:** *170#
- **Status:** ✅ Fully Supported

### Vodafone Cash
- **Prefixes:** 020, 050
- **Dial Code:** *110#
- **Status:** ⚠️ Ready (needs credentials)

### AirtelTigo Money
- **Prefixes:** 026, 027, 056, 057
- **Dial Code:** *110#
- **Status:** ⚠️ Ready (needs credentials)

## Payment Flow

1. **Email Sent**
   - Client receives invoice email
   - Email contains payment link

2. **Payment Page**
   - Client clicks link → /pay/[invoiceId]
   - Sees invoice details and amount due

3. **Enter Phone Number**
   - Client enters mobile money number
   - Provider auto-detected from number

4. **Payment Request**
   - System sends payment request to provider
   - Client receives prompt on phone

5. **Approve Payment**
   - Client enters PIN on phone
   - Payment processed instantly

6. **Confirmation**
   - Payment status updated to "successful"
   - Payment record created automatically
   - Invoice marked as paid/partially paid
   - Confirmation shown to client

## Security Features

- ✅ RLS policies for transaction access
- ✅ Server-side payment validation
- ✅ Secure API key storage
- ✅ Encrypted communication with providers
- ✅ Transaction logging and audit trail
- ✅ Automatic fraud detection (duplicate payments blocked)

## Troubleshooting

### Payment Not Initiating
- Check MTN credentials in `.env.local`
- Verify phone number format
- Check API subscription is active
- Review server logs for errors

### Payment Stuck in "Processing"
- Client may not have approved on phone
- Check network connectivity
- Verify sufficient balance
- Status updates every 3 seconds (2min timeout)

### Email Not Sending
- Verify SMTP credentials
- Check SMTP_USER has "Less secure app access" enabled (Gmail)
- Or use Gmail App Password
- Check spam folder

### Payment Successful But Invoice Not Updated
- Check `momo_transactions` table
- Verify payment record created in `payments` table
- Check server logs for errors
- Manually trigger status check

## Going Live Checklist

- [ ] Complete MTN MoMo KYC verification
- [ ] Obtain production API credentials
- [ ] Update environment variables (production)
- [ ] Change `MTN_MOMO_ENVIRONMENT` to `production`
- [ ] Test with real phone numbers
- [ ] Set up monitoring and alerts
- [ ] Configure production SMTP
- [ ] Update `NEXT_PUBLIC_APP_URL` to production domain
- [ ] Test end-to-end payment flow
- [ ] Set up error notifications
- [ ] Document payment reconciliation process

## Support

For MTN Mobile Money support:
- Developer Portal: https://momodeveloper.mtn.com/
- Documentation: https://momodeveloper.mtn.com/api-documentation/
- Email: developer@mtn.com

## Additional Features (Coming Soon)

- [ ] Vodafone Cash integration
- [ ] AirtelTigo Money integration
- [ ] Partial payment support
- [ ] Payment reminders
- [ ] Refund functionality
- [ ] Payment analytics dashboard
- [ ] Bulk payment processing
- [ ] Payment receipts via SMS

## License

This integration is part of your main application license.
