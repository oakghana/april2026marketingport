import { getSupabaseAdminClient } from '@/lib/supabase/server'

interface AutoNotificationData {
  client_email: string
  client_name: string
  business_name?: string
  created_by: string
}

export class ClientPortalNotificationService {
  private static supabase = getSupabaseAdminClient()

  /**
   * Automatically send estimate PDF to client portal when approved
   */
  static async sendEstimateNotification(
    estimateId: string,
    clientData: AutoNotificationData
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Fetch estimate data
      const { data: estimate, error: estimateError } = await this.supabase
        .from('estimates_table')
        .select(`
          *,
          pest_requests (
            jcr_number,
            client_name,
            client_email,
            business_name,
            location
          ),
          estimate_items (*)
        `)
        .eq('id', estimateId)
        .eq('status', 'approved')
        .single()

      if (estimateError || !estimate) {
        return { success: false, error: 'Estimate not found or not approved' }
      }

      // Format data for PDF generation
      const pdfData = {
        id: estimate.id,
        jcr_number: estimate.pest_requests?.jcr_number || '',
        client_name: estimate.pest_requests?.client_name || clientData.client_name,
        client_email: estimate.pest_requests?.client_email || clientData.client_email,
        business_name: estimate.pest_requests?.business_name || clientData.business_name,
        location: estimate.pest_requests?.location || '',
        total_amount: parseFloat(estimate.total_amount || '0'),
        discount_percentage: parseFloat(estimate.discount_percentage || '0'),
        commission_percentage: parseFloat(estimate.commission_percentage || '0'),
        final_amount: parseFloat(estimate.final_amount || '0'),
        items: estimate.estimate_items?.map((item: any) => ({
          name: item.item_name,
          type: item.item_type,
          quantity: parseFloat(item.quantity),
          unit: item.unit,
          unit_price: parseFloat(item.unit_price),
          total_price: parseFloat(item.total_price)
        })) || [],
        created_date: estimate.created_at,
        approved_date: estimate.approved_date,
        notes: estimate.notes
      }

      // Send to PDF generation API
      const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/client-portal/notifications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'estimate',
          data: pdfData,
          client_info: {
            client_email: clientData.client_email,
            client_name: clientData.client_name,
            business_name: clientData.business_name
          },
          created_by: clientData.created_by
        })
      })

      const result = await response.json()

      if (!result.success) {
        return { success: false, error: result.error }
      }

      return { success: true }

    } catch (error: any) {
      console.error('Error sending estimate notification:', error)
      return { success: false, error: error.message }
    }
  }

  /**
   * Automatically send invoice PDF to client portal when generated
   */
  static async sendInvoiceNotification(
    invoiceId: string,
    clientData: AutoNotificationData
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Fetch invoice data
      const { data: invoice, error: invoiceError } = await this.supabase
        .from('invoices')
        .select(`
          *,
          invoice_items (*)
        `)
        .eq('id', invoiceId)
        .single()

      if (invoiceError || !invoice) {
        return { success: false, error: 'Invoice not found' }
      }

      // Format data for PDF generation
      const pdfData = {
        id: invoice.id,
        invoice_number: invoice.invoice_number,
        client_name: clientData.client_name,
        client_email: clientData.client_email,
        business_name: clientData.business_name,
        location: invoice.location || '',
        total_amount: parseFloat(invoice.total_amount || '0'),
        tax_amount: parseFloat(invoice.tax_amount || '0'),
        final_amount: parseFloat(invoice.final_amount || '0'),
        due_date: invoice.due_date,
        items: invoice.invoice_items?.map((item: any) => ({
          description: item.description,
          quantity: parseFloat(item.quantity),
          unit_price: parseFloat(item.unit_price),
          total_price: parseFloat(item.total_price)
        })) || [],
        created_date: invoice.created_at,
        payment_terms: invoice.payment_terms,
        notes: invoice.notes
      }

      // Send to PDF generation API
      const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/client-portal/notifications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'invoice',
          data: pdfData,
          client_info: {
            client_email: clientData.client_email,
            client_name: clientData.client_name,
            business_name: clientData.business_name
          },
          created_by: clientData.created_by
        })
      })

      const result = await response.json()

      if (!result.success) {
        return { success: false, error: result.error }
      }

      return { success: true }

    } catch (error: any) {
      console.error('Error sending invoice notification:', error)
      return { success: false, error: error.message }
    }
  }

  /**
   * Automatically send payment receipt PDF to client portal when payment is processed
   */
  static async sendPaymentNotification(
    paymentId: string,
    clientData: AutoNotificationData
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Fetch payment data
      const { data: payment, error: paymentError } = await this.supabase
        .from('payments')
        .select(`
          *,
          invoices (invoice_number)
        `)
        .eq('id', paymentId)
        .single()

      if (paymentError || !payment) {
        return { success: false, error: 'Payment not found' }
      }

      // Format data for PDF generation
      const pdfData = {
        id: payment.id,
        receipt_number: payment.receipt_number || `RCP-${payment.id.slice(-8)}`,
        client_name: clientData.client_name,
        client_email: clientData.client_email,
        business_name: clientData.business_name,
        amount_paid: parseFloat(payment.amount_paid || '0'),
        payment_method: payment.payment_method,
        payment_date: payment.payment_date || payment.created_at,
        invoice_number: payment.invoices?.invoice_number,
        balance_due: parseFloat(payment.balance_due || '0'),
        notes: payment.notes
      }

      // Send to PDF generation API
      const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/client-portal/notifications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'payment',
          data: pdfData,
          client_info: {
            client_email: clientData.client_email,
            client_name: clientData.client_name,
            business_name: clientData.business_name
          },
          created_by: clientData.created_by
        })
      })

      const result = await response.json()

      if (!result.success) {
        return { success: false, error: result.error }
      }

      return { success: true }

    } catch (error: any) {
      console.error('Error sending payment notification:', error)
      return { success: false, error: error.message }
    }
  }

  /**
   * Trigger notification after estimate approval
   */
  static async onEstimateApproved(estimateId: string, approvedBy: string) {
    try {
      // Get client info from estimate
      const { data: estimate } = await this.supabase
        .from('estimates_table')
        .select(`
          pest_requests (
            client_name,
            client_email, 
            business_name
          )
        `)
        .eq('id', estimateId)
        .single()

      if (estimate?.pest_requests) {
        const clientData = {
          client_email: estimate.pest_requests.client_email,
          client_name: estimate.pest_requests.client_name,
          business_name: estimate.pest_requests.business_name,
          created_by: approvedBy
        }

        await this.sendEstimateNotification(estimateId, clientData)
      }
    } catch (error) {
      console.error('Error in estimate approval notification:', error)
    }
  }

  /**
   * Trigger notification after invoice generation
   */
  static async onInvoiceGenerated(invoiceId: string, createdBy: string) {
    try {
      // Get client info from invoice
      const { data: invoice } = await this.supabase
        .from('invoices')
        .select(`
          client_name,
          client_email,
          business_name
        `)
        .eq('id', invoiceId)
        .single()

      if (invoice) {
        const clientData = {
          client_email: invoice.client_email,
          client_name: invoice.client_name,
          business_name: invoice.business_name,
          created_by: createdBy
        }

        await this.sendInvoiceNotification(invoiceId, clientData)
      }
    } catch (error) {
      console.error('Error in invoice generation notification:', error)
    }
  }

  /**
   * Trigger notification after payment processing
   */
  static async onPaymentProcessed(paymentId: string, processedBy: string) {
    try {
      // Get client info from payment
      const { data: payment } = await this.supabase
        .from('payments')
        .select(`
          client_name,
          client_email,
          business_name
        `)
        .eq('id', paymentId)
        .single()

      if (payment) {
        const clientData = {
          client_email: payment.client_email,
          client_name: payment.client_name,
          business_name: payment.business_name,
          created_by: processedBy
        }

        await this.sendPaymentNotification(paymentId, clientData)
      }
    } catch (error) {
      console.error('Error in payment processing notification:', error)
    }
  }
}
