/**
 * Mobile Money Payment Service
 * Handles payment initiation and verification for MTN, Vodafone, AirtelTigo
 */

import { MOMO_CONFIG, MomoProvider, MomoPaymentRequest, MomoPaymentResponse, MomoPaymentStatus } from './config'
import { getSupabaseAdminClient } from '@/lib/supabase/server'

export class MomoPaymentService {
  private provider: MomoProvider
  private config: typeof MOMO_CONFIG.providers.MTN

  constructor(provider: MomoProvider) {
    this.provider = provider
    this.config = MOMO_CONFIG.providers[provider]

    if (!this.config.enabled) {
      throw new Error(`${provider} Mobile Money is not enabled`)
    }
  }

  /**
   * Validate phone number format for specific provider
   */
  validatePhoneNumber(phoneNumber: string): boolean {
    const pattern = MOMO_CONFIG.phoneValidation[this.provider]
    return pattern.test(MomoPaymentService.normalizePhoneNumber(phoneNumber))
  }

  /**
   * Normalize phone number to local Ghana format
   */
  static normalizePhoneNumber(phoneNumber: string): string {
    const digits = phoneNumber.replace(/\D/g, '')
    if (digits.startsWith('233') && digits.length >= 12) {
      return `0${digits.slice(3, 12)}`
    }
    if (digits.length === 9) {
      return `0${digits}`
    }
    return digits.slice(0, 10)
  }

  /**
   * Detect provider from phone number
   */
  static detectProvider(phoneNumber: string): MomoProvider | null {
    const normalized = MomoPaymentService.normalizePhoneNumber(phoneNumber)
    for (const [provider, pattern] of Object.entries(MOMO_CONFIG.phoneValidation)) {
      if (pattern.test(normalized)) {
        return provider as MomoProvider
      }
    }
    return null
  }

  /**
   * Format phone number to international format
   */
  formatPhoneNumber(phoneNumber: string): string {
    const normalized = MomoPaymentService.normalizePhoneNumber(phoneNumber)
    const formatted = normalized.replace(/^0/, '')
    return `233${formatted}`
  }

  private async createTransactionRecord(supabase: any, payload: Record<string, any>) {
    const gatewayPayload = {
      transaction_ref: payload.transaction_id,
      external_id: payload.invoice_id,
      amount: payload.amount,
      currency: this.config.currency,
      payer_phone: payload.phone_number,
      payer_name: payload.customer_name ?? null,
      status: payload.status,
      reason: payload.description ?? null,
      momo_response: {
        provider: payload.provider,
        reference: payload.reference,
        customer_email: payload.customer_email ?? null,
      },
      initiated_at: new Date().toISOString(),
    }

    const attempt = await supabase.from('momo_transactions').insert(gatewayPayload)
    if (!attempt.error) {
      return
    }

    console.warn('[MOMO] Gateway schema insert failed, retrying with reduced payload:', attempt.error)

    const reducedInsert = await supabase.from('momo_transactions').insert({
      transaction_ref: payload.transaction_id,
      external_id: payload.invoice_id,
      amount: payload.amount,
      payer_phone: payload.phone_number,
      status: payload.status,
      momo_response: {
        provider: payload.provider,
        reference: payload.reference,
        customer_email: payload.customer_email ?? null,
      },
    })

    if (!reducedInsert.error) {
      return
    }

    console.warn('[MOMO] Reduced transaction insert failed, using minimum fallback:', reducedInsert.error)

    const fallbackInsert = await supabase.from('momo_transactions').insert({
      transaction_ref: payload.transaction_id,
      amount: payload.amount,
      payer_phone: payload.phone_number,
      status: payload.status,
    })

    if (fallbackInsert.error) {
      throw fallbackInsert.error
    }
  }

  private async safeUpdateTransaction(supabase: any, transactionId: string, payload: Record<string, any>) {
    const updatePayload: Record<string, any> = {
      status: payload.status,
      updated_at: payload.updated_at ?? new Date().toISOString(),
    }

    if (payload.provider_reference) {
      updatePayload.financial_transaction_id = payload.provider_reference
    }

    if (payload.momo_response) {
      updatePayload.momo_response = payload.momo_response
    }

    const attempt = await supabase.from('momo_transactions').update(updatePayload).eq('transaction_ref', transactionId)
    if (attempt.error) {
      console.warn('[MOMO] Transaction update warning:', attempt.error)
    }
  }

  private async resolveGatewayConfig(supabase: any) {
    const fallback = {
      baseUrl: MOMO_CONFIG.gateway.baseUrl,
      appId: MOMO_CONFIG.gateway.appId,
      appSecret: MOMO_CONFIG.gateway.appSecret,
      appReference: MOMO_CONFIG.gateway.appReference,
      providerName: MOMO_CONFIG.gateway.providerName,
    }

    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('key, value')
        .eq('category', 'momo')
        .in('key', ['gateway_url', 'app_id', 'app_secret', 'app_reference', 'provider_name'])

      if (error || !data) {
        return fallback
      }

      const settings = Object.fromEntries((data || []).map((row: any) => [row.key, row.value]))
      return {
        baseUrl: settings.gateway_url || fallback.baseUrl,
        appId: settings.app_id || fallback.appId,
        appSecret: settings.app_secret || fallback.appSecret,
        appReference: settings.app_reference || fallback.appReference,
        providerName: settings.provider_name || fallback.providerName,
      }
    } catch (error) {
      console.warn('[MOMO] Failed to resolve gateway settings from admin config, using environment fallback:', error)
      return fallback
    }
  }

  /**
   * Initiate MOMO payment request
   */
  async initiatePayment(request: MomoPaymentRequest): Promise<MomoPaymentResponse> {
    try {
      console.log(`[MOMO] Initiating ${this.provider} payment:`, {
        amount: request.amount,
        phone: request.phoneNumber,
        reference: request.reference,
      })

      // Validate phone number
      if (!this.validatePhoneNumber(request.phoneNumber)) {
        return {
          success: false,
          transactionId: '',
          status: 'failed',
          message: `Invalid ${this.provider} phone number format`,
          provider: this.provider,
          amount: request.amount,
          phoneNumber: request.phoneNumber,
          reference: request.reference,
          timestamp: new Date().toISOString(),
        }
      }

      // Format phone number
      const formattedPhone = this.formatPhoneNumber(request.phoneNumber)

      // Generate unique transaction ID
      const transactionId = `MOMO-${this.provider}-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`

      // Create payment record in database where possible, but do not block the live payment prompt on legacy schemas
      const supabase = getSupabaseAdminClient()
      let hasTransactionRecord = true
      try {
        await this.createTransactionRecord(supabase, {
          transaction_id: transactionId,
          invoice_id: request.invoiceId,
          provider: this.provider.toLowerCase(),
          phone_number: formattedPhone,
          amount: request.amount,
          status: 'pending',
          reference: request.reference,
          description: request.description,
          customer_email: request.customerEmail,
          customer_name: request.customerName,
        })
      } catch (dbError) {
        hasTransactionRecord = false
        console.warn('[MOMO] Transaction persistence unavailable, continuing with gateway request:', dbError)
      }

      const gatewayConfig = await this.resolveGatewayConfig(supabase)

      // Call provider API based on provider type
      let apiResponse: any
      if (gatewayConfig.baseUrl && gatewayConfig.appId && gatewayConfig.appSecret) {
        apiResponse = await this.initiateGatewayPayment(transactionId, formattedPhone, request.amount, request.description, gatewayConfig)
      } else if (this.provider === 'MTN') {
        apiResponse = await this.initiateMTNPayment(transactionId, formattedPhone, request.amount, request.description)
      } else if (this.provider === 'VODAFONE') {
        apiResponse = await this.initiateVodafonePayment(transactionId, formattedPhone, request.amount, request.description)
      } else if (this.provider === 'AIRTELTIGO') {
        apiResponse = await this.initiateAirtelTigoPayment(transactionId, formattedPhone, request.amount, request.description)
      } else {
        throw new Error(`Unsupported provider: ${this.provider}`)
      }

      // Update transaction status when persistence is available
      if (hasTransactionRecord) {
        await this.safeUpdateTransaction(supabase, transactionId, {
          status: 'processing',
          provider_reference: apiResponse.providerReference,
          updated_at: new Date().toISOString(),
        })
      }

      return {
        success: true,
        transactionId,
        status: 'processing',
        message: `Payment request sent to ${request.phoneNumber}. Please approve on your phone.${hasTransactionRecord ? '' : ' Tracking will continue after gateway confirmation.'}`,
        provider: this.provider,
        amount: request.amount,
        phoneNumber: request.phoneNumber,
        reference: request.reference,
        timestamp: new Date().toISOString(),
      }
    } catch (error: any) {
      console.error('[MOMO] Payment initiation error:', error)
      return {
        success: false,
        transactionId: '',
        status: 'failed',
        message: error.message || 'Failed to initiate payment',
        provider: this.provider,
        amount: request.amount,
        phoneNumber: request.phoneNumber,
        reference: request.reference,
        timestamp: new Date().toISOString(),
      }
    }
  }

  /**
   * Generic credential-based gateway integration
   */
  private async initiateGatewayPayment(
    transactionId: string,
    phoneNumber: string,
    amount: number,
    description: string,
    gatewayConfig: {
      baseUrl: string
      appId: string
      appSecret: string
      appReference: string
      providerName?: string
    }
  ): Promise<any> {
    const gatewayUrl = gatewayConfig.baseUrl
    if (!gatewayUrl) {
      throw new Error('No MoMo gateway URL configured')
    }

    const response = await fetch(`${gatewayUrl}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-App-Id': gatewayConfig.appId,
        'X-App-Secret': gatewayConfig.appSecret,
        'X-App-Reference': gatewayConfig.appReference,
      },
      body: JSON.stringify({
        transactionId,
        phoneNumber,
        amount,
        currency: this.config.currency,
        provider: this.provider,
        description,
        callbackUrl: this.config.callbackUrl,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text().catch(() => '')
      throw new Error(errorText || `Gateway API error: ${response.status}`)
    }

    const data = await response.json().catch(() => ({}))

    const providerReference = data.requestId || data.transactionId || data.reference || null
    const hasActionableResult = Boolean(providerReference || data.result)

    if (!hasActionableResult) {
      throw new Error('Kowri acknowledged the request but did not generate a live payment prompt. Please confirm the API app is live-approved, collections are enabled, and the correct payNow endpoint is activated on the Kowri portal.')
    }

    return {
      providerReference: providerReference || transactionId,
      status: data.status || 'pending',
    }
  }

  /**
   * MTN Mobile Money API integration
   */
  private async initiateMTNPayment(
    transactionId: string,
    phoneNumber: string,
    amount: number,
    description: string
  ): Promise<any> {
    // MTN MoMo API Request
    const requestBody = {
      amount: amount.toString(),
      currency: this.config.currency,
      externalId: transactionId,
      payer: {
        partyIdType: 'MSISDN',
        partyId: phoneNumber,
      },
      payerMessage: description,
      payeeNote: `Invoice Payment - ${transactionId}`,
    }

    const response = await fetch(`${this.config.apiUrl}/collection/v1_0/requesttopay`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${await this.getMTNAccessToken()}`,
        'X-Reference-Id': transactionId,
        'X-Target-Environment': process.env.MTN_MOMO_ENVIRONMENT || 'sandbox',
        'Ocp-Apim-Subscription-Key': this.config.subscriptionKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.message || `MTN API error: ${response.status}`)
    }

    return {
      providerReference: transactionId,
      status: 'pending',
    }
  }

  /**
   * Get MTN MoMo access token
   */
  private async getMTNAccessToken(): Promise<string> {
    // In production, implement token caching
    const response = await fetch(`${this.config.apiUrl}/collection/token/`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${Buffer.from(`${this.config.apiUser}:${this.config.apiKey}`).toString('base64')}`,
        'Ocp-Apim-Subscription-Key': this.config.subscriptionKey,
      },
    })

    if (!response.ok) {
      throw new Error('Failed to get MTN access token')
    }

    const data = await response.json()
    return data.access_token
  }

  /**
   * Vodafone Cash API integration (placeholder)
   */
  private async initiateVodafonePayment(
    transactionId: string,
    phoneNumber: string,
    amount: number,
    description: string
  ): Promise<any> {
    // Implement Vodafone Cash API integration
    // This is a placeholder - update with actual Vodafone API
    throw new Error('Vodafone Cash integration not yet implemented')
  }

  /**
   * AirtelTigo Money API integration (placeholder)
   */
  private async initiateAirtelTigoPayment(
    transactionId: string,
    phoneNumber: string,
    amount: number,
    description: string
  ): Promise<any> {
    // Implement AirtelTigo Money API integration
    // This is a placeholder - update with actual AirtelTigo API
    throw new Error('AirtelTigo Money integration not yet implemented')
  }

  /**
   * Check payment status
   */
  async checkPaymentStatus(transactionId: string): Promise<MomoPaymentStatus> {
    try {
      // Get transaction from database
      const supabase = getSupabaseAdminClient()
      const { data: transaction, error } = await supabase
        .from('momo_transactions')
        .select('*')
        .eq('transaction_id', transactionId)
        .single()

      if (error || !transaction) {
        throw new Error('Transaction not found')
      }

      // If already final status, return it
      if (['successful', 'failed', 'cancelled'].includes(transaction.status)) {
        return transaction.status as MomoPaymentStatus
      }

      // Check with provider API
      let status: MomoPaymentStatus = 'processing'
      if (this.provider === 'MTN') {
        status = await this.checkMTNPaymentStatus(transactionId)
      }

      // Update database
      await supabase
        .from('momo_transactions')
        .update({
          status,
          updated_at: new Date().toISOString(),
          ...(status === 'successful' ? { completed_at: new Date().toISOString() } : {}),
        })
        .eq('transaction_id', transactionId)

      return status
    } catch (error: any) {
      console.error('[MOMO] Status check error:', error)
      return 'failed'
    }
  }

  /**
   * Check MTN payment status
   */
  private async checkMTNPaymentStatus(transactionId: string): Promise<MomoPaymentStatus> {
    try {
      const response = await fetch(`${this.config.apiUrl}/collection/v1_0/requesttopay/${transactionId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${await this.getMTNAccessToken()}`,
          'X-Target-Environment': process.env.MTN_MOMO_ENVIRONMENT || 'sandbox',
          'Ocp-Apim-Subscription-Key': this.config.subscriptionKey,
        },
      })

      if (!response.ok) {
        return 'failed'
      }

      const data = await response.json()
      
      // Map MTN status to our status
      const statusMap: Record<string, MomoPaymentStatus> = {
        'SUCCESSFUL': 'successful',
        'PENDING': 'processing',
        'FAILED': 'failed',
        'REJECTED': 'cancelled',
      }

      return statusMap[data.status] || 'processing'
    } catch (error) {
      console.error('[MOMO] MTN status check error:', error)
      return 'failed'
    }
  }

  /**
   * Cancel payment request
   */
  async cancelPayment(transactionId: string): Promise<boolean> {
    try {
      const supabase = getSupabaseAdminClient()
      const { error } = await supabase
        .from('momo_transactions')
        .update({
          status: 'cancelled',
          updated_at: new Date().toISOString(),
        })
        .eq('transaction_id', transactionId)
        .eq('status', 'pending') // Only cancel if still pending

      return !error
    } catch (error) {
      console.error('[MOMO] Cancel error:', error)
      return false
    }
  }
}
