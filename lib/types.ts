// Type definitions - moved from mock-data.ts for production use

export interface PestRequest {
  id: string
  requestNumber: string
  clientName: string
  clientEmail: string
  clientPhone: string
  serviceTypes: string[]
  urgencyLevel: "normal" | "urgent" | "critical"
  requestStatus:
    | "draft"
    | "submitted"
    | "hod_review"
    | "director_review"
    | "approved"
    | "rejected"
    | "assigned"
    | "in_progress"
    | "completed"
  location: string
  facility: string
  dateRequired: string
  createdBy: string
  createdByName: string
  assignedTo?: string
  assignedToName?: string
  createdAt: string
  updatedAt: string
  hodApprovedAt?: string
  hodApprovedBy?: string
  directorApprovedAt?: string
  directorApprovedBy?: string
  rejectionReason?: string
}

export interface Meeting {
  id: string
  meetingNumber: string
  department: string
  meetingDate: string
  meetingTime: string
  numberOfParticipants: number
  purpose: string
  requiresWater: boolean
  requiresSnacks: boolean
  requiresLunch: boolean
  status: "yet_to_start" | "in_progress" | "completed"
  createdBy: string
  createdByName: string
  createdAt: string
}

export interface Invoice {
  id: string
  invoiceNumber: string
  requestId: string
  clientName: string
  clientEmail: string
  date: string
  dueDate: string
  subtotal: number
  discount: number
  commission?: number
  totalAmount: number
  status: "draft" | "sent" | "paid" | "partially_paid" | "overdue"
  createdBy: string
  preparedBy?: string
  createdAt: string
  location: string
  region: string
  jcrNumber: string
  estimateId?: string
  pestRequestId?: string
  lineItems: InvoiceLineItem[]
  termsOfPayment?: string
  customerNumber?: string
  salesPerson?: string
  comments?: string
}

export interface InvoiceLineItem {
  id: string
  description: string
  quantity: number
  unitPrice: number
  total: number
}

export interface Payment {
  id: string
  invoiceNumber: string
  clientName: string
  date: string
  amount: number
  method: string
  reference: string
  status: "completed" | "pending" | "processing"
  location: string
  region: string
  jcrNumber: string
  discount: string
  commission: string
  invoiceId?: string
  estimateId?: string
  pestRequestId?: string
  processedBy?: string
}

export interface Communication {
  id: string
  type: "email" | "sms"
  subject: string
  recipient: string
  status: "sent" | "pending" | "failed" | "draft"
  sentAt: string
  openedAt?: string
  createdBy: string
}

export interface Campaign {
  id: string
  name: string
  description: string
  type: "email" | "sms" | "mixed"
  status: "draft" | "scheduled" | "active" | "completed"
  recipientCount: number
  sentCount: number
  openCount: number
  scheduledFor?: string
  createdBy: string
  createdAt: string
}

export interface Chemical {
  id: string
  chemicalId: string
  name: string
  unit: string
  rate: number
  status: "active" | "inactive"
  updatedAt: string
  updatedBy: string
  updatedByName: string
}

export interface Category {
  id: string
  categoryId: string
  name: string
  type: "rank" | "service" | "facility" | "destination" | "client" | "department" | "chemical"
  status: "active" | "inactive"
  dateRegistered: string
  createdBy: string
}

export interface Estimate {
  id: string
  estimateNumber: string
  jcrNumber?: string
  clientName: string
  location: string
  services: string[]
  discount: number
  commission: number
  totalAmount: number
  status: "pending" | "approved" | "invoiced"
  invoiceGenerated: boolean
  invoiceId?: string
  pestRequestId?: string
  createdBy: string
  createdAt: string
  approvedBy?: string
  approvedAt?: string
  lineItems: EstimateLineItem[]
}

export interface EstimateLineItem {
  id: string
  against: string
  jcrNumber: string
  chemical: string
  uom: string
  quantity: number
  rate: number
  total: number
}

export interface Request {
  id: string
  type: string
  title: string
  date: string
  status: string
  requestedBy: string
  approvedBy?: string
  location?: string
}
