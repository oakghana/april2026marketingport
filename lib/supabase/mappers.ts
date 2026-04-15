import type { Database } from "./types"

// Convert snake_case to camelCase
function toCamelCase(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())
}

// Convert camelCase to snake_case
function toSnakeCase(str: string): string {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)
}

// Generic mapper to convert object keys
export function mapDbToFrontend<T extends Record<string, any>>(dbObject: T): any {
  if (!dbObject) return null

  const mapped: any = {}
  for (const [key, value] of Object.entries(dbObject)) {
    mapped[toCamelCase(key)] = value
  }
  return mapped
}

export function mapFrontendToDb<T extends Record<string, any>>(frontendObject: T): any {
  if (!frontendObject) return null

  const mapped: any = {}
  for (const [key, value] of Object.entries(frontendObject)) {
    mapped[toSnakeCase(key)] = value
  }
  return mapped
}

// Specific mappers for each entity
export function mapPestRequestFromDb(dbRow: Database["public"]["Tables"]["pest_requests"]["Row"]) {
  return {
    id: dbRow.id.toString(),
    requestNumber: dbRow.request_number,
    userId: dbRow.user_id,
    userName: dbRow.user_name,
    email: dbRow.email,
    phoneNumber: dbRow.phone_number,
    department: dbRow.department,
    rankDesignation: dbRow.rank_designation,
    location: dbRow.location,
    clientName: dbRow.client_name,
    clientContact: dbRow.client_contact,
    pestType: dbRow.pest_type,
    facility: dbRow.facility,
    areaSize: dbRow.area_size,
    infestationLevel: dbRow.infestation_level,
    serviceRequiredDate: dbRow.service_required_date,
    urgencyLevel: dbRow.urgency_level,
    description: dbRow.description,
    specialRequirements: dbRow.special_requirements,
    status: dbRow.status,
    approvalStatus: dbRow.approval_status,
    estimatedCost: dbRow.estimated_cost,
    actualCost: dbRow.actual_cost,
    createdAt: dbRow.created_at,
    updatedAt: dbRow.updated_at,
  }
}

export function mapEstimateFromDb(dbRow: Database["public"]["Tables"]["estimates"]["Row"]) {
  return {
    id: dbRow.id.toString(),
    estimateNumber: dbRow.estimate_number,
    pestRequestId: dbRow.pest_request_id?.toString(),
    jcrNumber: dbRow.jcr_number,
    clientName: dbRow.client_name,
    clientEmail: dbRow.client_email,
    clientPhone: dbRow.client_phone,
    clientAddress: dbRow.client_address,
    location: dbRow.location,
    serviceType: dbRow.service_type,
    serviceDescription: dbRow.service_description,
    subtotal: dbRow.subtotal,
    discountPercentage: dbRow.discount_percentage,
    discountAmount: dbRow.discount_amount,
    taxRate: dbRow.tax_rate,
    taxAmount: dbRow.tax_amount,
    totalAmount: dbRow.total_amount,
    commissionRate: dbRow.commission_rate,
    commissionAmount: dbRow.commission_amount,
    status: dbRow.status,
    approvedBy: dbRow.approved_by,
    approvedAt: dbRow.approved_at,
    sentToAccounts: dbRow.sent_to_accounts,
    sentToAccountsAt: dbRow.sent_to_accounts_at,
    invoiceGenerated: false, // This field doesn't exist in DB, calculate from invoices table
    createdAt: dbRow.created_at,
    updatedAt: dbRow.updated_at,
    lineItems: [], // Will be populated separately
  }
}

export function mapInvoiceFromDb(dbRow: Database["public"]["Tables"]["invoices"]["Row"]) {
  return {
    id: dbRow.id.toString(),
    invoiceNumber: dbRow.invoice_number,
    estimateId: dbRow.estimate_id?.toString(),
    clientName: dbRow.client_name,
    clientEmail: dbRow.client_email,
    clientPhone: dbRow.client_phone,
    clientAddress: dbRow.client_address,
    invoiceDate: dbRow.invoice_date,
    dueDate: dbRow.due_date,
    subtotal: dbRow.subtotal,
    discountPercentage: dbRow.discount_percentage,
    discountAmount: dbRow.discount_amount,
    taxRate: dbRow.tax_rate,
    taxAmount: dbRow.tax_amount,
    vatRate: dbRow.vat_rate,
    vatAmount: dbRow.vat_amount,
    nhilRate: dbRow.nhil_rate,
    nhilLevy: dbRow.nhil_levy,
    getfundRate: dbRow.getfund_rate,
    getfundLevy: dbRow.getfund_levy,
    covidRate: dbRow.covid_rate,
    covidLevy: dbRow.covid_levy,
    totalAmount: dbRow.total_amount,
    totalTaxInclusive: dbRow.total_tax_inclusive,
    paymentStatus: dbRow.payment_status,
    status: dbRow.status,
    createdAt: dbRow.created_at,
    updatedAt: dbRow.updated_at,
    lineItems: [], // Will be populated separately
  }
}

export function mapPaymentFromDb(dbRow: Database["public"]["Tables"]["payments"]["Row"]) {
  return {
    id: dbRow.id.toString(),
    paymentReference: dbRow.payment_reference,
    invoiceId: dbRow.invoice_id?.toString(),
    invoiceNumber: dbRow.invoice_number,
    clientName: dbRow.client_name,
    amount: dbRow.amount,
    paymentMethod: dbRow.payment_method,
    paymentDate: dbRow.payment_date,
    transactionReference: dbRow.transaction_reference,
    status: dbRow.status,
    notes: dbRow.notes,
    processedBy: dbRow.processed_by,
    createdAt: dbRow.created_at,
    updatedAt: dbRow.updated_at,
  }
}
