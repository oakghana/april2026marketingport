/**
 * Mobile Money (MOMO) Payment Configuration
 * Supports: MTN Mobile Money, Vodafone Cash, AirtelTigo Money
 */

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
const hasGatewayCredentials = Boolean(process.env.MOMO_APP_ID && process.env.MOMO_APP_SECRET)
const gatewayBaseUrl = process.env.MOMO_API_BASE_URL || (hasGatewayCredentials ? 'https://api.kowri.app' : '')

export const MOMO_CONFIG = {
  gateway: {
    appId: process.env.MOMO_APP_ID || '',
    appReference: process.env.MOMO_APP_REFERENCE || '',
    appSecret: process.env.MOMO_APP_SECRET || '',
    providerName: process.env.NEXT_PUBLIC_MOMO_PROVIDER_NAME || 'QCC Mobile Money',
    baseUrl: gatewayBaseUrl,
  },

  // Provider configurations
  providers: {
    MTN: {
      name: 'MTN Mobile Money',
      apiUrl: process.env.MTN_MOMO_API_URL || 'https://sandbox.momodeveloper.mtn.com',
      subscriptionKey: process.env.MTN_MOMO_SUBSCRIPTION_KEY || '',
      apiUser: process.env.MTN_MOMO_API_USER || '',
      apiKey: process.env.MTN_MOMO_API_KEY || '',
      callbackUrl: appUrl + '/api/payments/momo/callback',
      currency: 'GHS',
      enabled: hasGatewayCredentials || Boolean(process.env.MTN_MOMO_SUBSCRIPTION_KEY),
    },
    VODAFONE: {
      name: 'Vodafone Cash',
      apiUrl: process.env.VODAFONE_CASH_API_URL || '',
      merchantId: process.env.VODAFONE_CASH_MERCHANT_ID || '',
      apiKey: process.env.VODAFONE_CASH_API_KEY || '',
      callbackUrl: appUrl + '/api/payments/momo/callback',
      currency: 'GHS',
      enabled: hasGatewayCredentials || Boolean(process.env.VODAFONE_CASH_API_KEY),
    },
    AIRTELTIGO: {
      name: 'AirtelTigo Money',
      apiUrl: process.env.AIRTELTIGO_API_URL || '',
      merchantId: process.env.AIRTELTIGO_MERCHANT_ID || '',
      apiKey: process.env.AIRTELTIGO_API_KEY || '',
      callbackUrl: appUrl + '/api/payments/momo/callback',
      currency: 'GHS',
      enabled: hasGatewayCredentials || Boolean(process.env.AIRTELTIGO_API_KEY),
    },
  },

  // Payment settings
  settings: {
    maxRetries: 3,
    timeoutSeconds: 120,
    autoApprove: false, // Require manual approval after successful payment
  },

  // Phone number validation
  phoneValidation: {
    MTN: /^0(24|25|54|55|59)\d{7}$/,
    VODAFONE: /^0(20|50)\d{7}$/,
    AIRTELTIGO: /^0(26|27|56|57)\d{7}$/,
  },
}

export type MomoProvider = keyof typeof MOMO_CONFIG.providers
export type MomoPaymentStatus = 'pending' | 'processing' | 'successful' | 'failed' | 'cancelled' | 'timeout'

export interface MomoPaymentRequest {
  amount: number
  phoneNumber: string
  provider: MomoProvider
  invoiceId: string
  reference: string
  description: string
  customerEmail?: string
  customerName?: string
}

export interface MomoPaymentResponse {
  success: boolean
  transactionId: string
  status: MomoPaymentStatus
  message: string
  provider: MomoProvider
  amount: number
  phoneNumber: string
  reference: string
  timestamp: string
}
