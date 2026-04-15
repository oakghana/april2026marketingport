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

export const mockPestRequests: PestRequest[] = [
  {
    id: "1",
    requestNumber: "PT015-894-185",
    clientName: "John Fredua Mensah",
    clientEmail: "john.mensah@example.com",
    clientPhone: "0246879647",
    serviceTypes: ["Insect Control (Mosquitoes, Cockroaches, Termites, Ants, Flies Etc)"],
    urgencyLevel: "normal",
    requestStatus: "submitted",
    location: "North",
    facility: "Flats",
    dateRequired: "2022-11-26",
    createdBy: "6",
    createdByName: "Akua Mensah",
    createdAt: "2022-11-26T08:00:00Z",
    updatedAt: "2022-11-26T08:00:00Z",
  },
  {
    id: "2",
    requestNumber: "ET562-483-774",
    clientName: "Guiness Ghana Limited (Castle) Twumwaa Warehouse",
    clientEmail: "operations@guiness.com.gh",
    clientPhone: "0302123456",
    serviceTypes: ["Insect Control", "Fumigation", "Termite Control"],
    urgencyLevel: "urgent",
    requestStatus: "approved",
    location: "Warehouse",
    facility: "Warehouse",
    dateRequired: "2025-10-21",
    createdBy: "6",
    createdByName: "Akua Mensah",
    assignedTo: "4",
    assignedToName: "Abena Osei",
    createdAt: "2025-10-15T10:30:00Z",
    updatedAt: "2025-10-16T14:20:00Z",
    hodApprovedAt: "2025-10-15T15:00:00Z",
    hodApprovedBy: "3",
    directorApprovedAt: "2025-10-16T09:00:00Z",
    directorApprovedBy: "2",
  },
  {
    id: "3",
    requestNumber: "PT020-156-892",
    clientName: "Cocobod Head Office",
    clientEmail: "admin@cocobod.gh",
    clientPhone: "0302765432",
    serviceTypes: ["Rodent Control (Mice/Rats)", "Insect Control"],
    urgencyLevel: "critical",
    requestStatus: "in_progress",
    location: "Accra",
    facility: "Office Building",
    dateRequired: "2025-10-28",
    createdBy: "6",
    createdByName: "Akua Mensah",
    assignedTo: "4",
    assignedToName: "Abena Osei",
    createdAt: "2025-10-20T11:00:00Z",
    updatedAt: "2025-10-22T16:45:00Z",
    hodApprovedAt: "2025-10-20T14:00:00Z",
    hodApprovedBy: "3",
    directorApprovedAt: "2025-10-21T10:00:00Z",
    directorApprovedBy: "2",
  },
]

export const mockMeetings: Meeting[] = [
  {
    id: "1",
    meetingNumber: "MT827-100-386",
    department: "Audit",
    meetingDate: "2023-07-19",
    meetingTime: "11:00",
    numberOfParticipants: 100,
    purpose: "Digital Training for Marketing, Audit, Accounts, Audit and Procurement",
    requiresWater: true,
    requiresSnacks: true,
    requiresLunch: true,
    status: "completed",
    createdBy: "6",
    createdByName: "Akua Mensah",
    createdAt: "2023-07-12T09:00:00Z",
  },
  {
    id: "2",
    meetingNumber: "MT845-220-512",
    department: "Information Systems",
    meetingDate: "2021-10-21",
    meetingTime: "09:00",
    numberOfParticipants: 7,
    purpose: "System Integration Planning",
    requiresWater: true,
    requiresSnacks: true,
    requiresLunch: false,
    status: "completed",
    createdBy: "6",
    createdByName: "Akua Mensah",
    createdAt: "2021-10-15T10:00:00Z",
  },
  {
    id: "3",
    meetingNumber: "MT901-334-678",
    department: "Marketing",
    meetingDate: "2025-11-05",
    meetingTime: "14:00",
    numberOfParticipants: 15,
    purpose: "Q4 Marketing Strategy Review",
    requiresWater: true,
    requiresSnacks: true,
    requiresLunch: false,
    status: "yet_to_start",
    createdBy: "3",
    createdByName: "Kofi Asante",
    createdAt: "2025-10-25T08:30:00Z",
  },
]

export const mockInvoices: Invoice[] = [
  {
    id: "1",
    invoiceNumber: "INV-2025-001",
    requestId: "2",
    clientName: "Guiness Ghana Limited",
    clientEmail: "operations@guiness.com.gh",
    date: "2025-10-21",
    dueDate: "2025-11-04",
    subtotal: 24194.39,
    discount: 10,
    totalAmount: 26543.67,
    status: "sent",
    createdBy: "5",
    createdAt: "2025-10-21T10:00:00Z",
    location: "Accra",
    region: "Greater Accra",
    jcrNumber: "JCR-2025-001",
    estimateId: "1",
    pestRequestId: "1",
    lineItems: [
      {
        id: "1",
        description: "Fumiphos (Kg) (Ton) - 1899 Tons",
        quantity: 1899,
        unitPrice: 11.1,
        total: 21078.9,
      },
      {
        id: "2",
        description: "Odinafo (m2) - 2500 Meter Square",
        quantity: 2500,
        unitPrice: 0.28,
        total: 700,
      },
      {
        id: "3",
        description: "Defence Ulv (m3) - 1200 Meters Cube",
        quantity: 1200,
        unitPrice: 0.18,
        total: 216,
      },
      {
        id: "4",
        description: "Operational Cost",
        quantity: 1,
        unitPrice: 2199.49,
        total: 2199.49,
      },
    ],
  },
  {
    id: "2",
    invoiceNumber: "INV-2025-002",
    requestId: "3",
    clientName: "Cocobod Head Office",
    clientEmail: "admin@cocobod.gh",
    date: "2025-10-22",
    dueDate: "2025-11-05",
    subtotal: 15000.0,
    discount: 5,
    totalAmount: 17212.5,
    status: "paid",
    createdBy: "5",
    createdAt: "2025-10-22T10:00:00Z",
    location: "Accra",
    region: "Greater Accra",
    jcrNumber: "JCR-2025-002",
    estimateId: "2",
    pestRequestId: "2",
    lineItems: [],
  },
  {
    id: "3",
    invoiceNumber: "INV-2025-003",
    requestId: "1",
    clientName: "John Fredua Mensah",
    clientEmail: "john.mensah@example.com",
    date: "2025-10-25",
    dueDate: "2025-11-08",
    subtotal: 8500.0,
    discount: 5,
    totalAmount: 9752.5,
    status: "draft",
    createdBy: "5",
    createdAt: "2025-10-25T10:00:00Z",
    location: "Kumasi",
    region: "Ashanti",
    jcrNumber: "JCR-2025-003",
    estimateId: "3",
    pestRequestId: "3",
    lineItems: [],
  },
  {
    id: "4",
    invoiceNumber: "INV-2025-004",
    requestId: "2",
    clientName: "Ghana Ports Authority",
    clientEmail: "procurement@ghaports.gov.gh",
    date: "2025-09-15",
    dueDate: "2025-10-15",
    subtotal: 45000.0,
    discount: 7,
    totalAmount: 51577.5,
    status: "overdue",
    createdBy: "5",
    createdAt: "2025-09-15T10:00:00Z",
    location: "Tema",
    region: "Greater Accra",
    jcrNumber: "JCR-2025-004",
    estimateId: "4",
    pestRequestId: "4",
    lineItems: [],
  },
  {
    id: "5",
    invoiceNumber: "INV-2025-005",
    requestId: "3",
    clientName: "Tema Oil Refinery",
    clientEmail: "admin@tor.com.gh",
    date: "2025-10-20",
    dueDate: "2025-11-03",
    subtotal: 32000.0,
    discount: 5,
    totalAmount: 36720.0,
    status: "partially_paid",
    createdBy: "5",
    createdAt: "2025-10-20T10:00:00Z",
    location: "Tema",
    region: "Greater Accra",
    jcrNumber: "JCR-2025-005",
    estimateId: "5",
    pestRequestId: "5",
    lineItems: [],
  },
]

export const mockPayments: Payment[] = [
  {
    id: "1",
    invoiceNumber: "INV-2025-002",
    clientName: "Cocobod Head Office",
    date: "2025-10-28",
    amount: 17212.5,
    method: "Bank Transfer",
    reference: "TRX-20251028-001",
    status: "completed",
    location: "Accra",
    region: "Greater Accra",
    jcrNumber: "JCR-2025-002",
    discount: "5%",
    commission: "0%",
    invoiceId: "2",
    estimateId: "2",
    pestRequestId: "2",
    processedBy: "Nicholas Awere",
  },
  {
    id: "2",
    invoiceNumber: "INV-2025-005",
    clientName: "Tema Oil Refinery",
    date: "2025-10-26",
    amount: 18360.0,
    method: "Mobile Money",
    reference: "MM-20251026-445",
    status: "completed",
    location: "Tema",
    region: "Greater Accra",
    jcrNumber: "JCR-2025-005",
    discount: "5%",
    commission: "0%",
    invoiceId: "5",
    estimateId: "5",
    pestRequestId: "5",
    processedBy: "Akua Mensah",
  },
  {
    id: "3",
    invoiceNumber: "INV-2025-001",
    clientName: "Guiness Ghana Limited",
    date: "2025-10-27",
    amount: 26543.67,
    method: "Cheque",
    reference: "CHQ-789456",
    status: "pending",
    location: "Accra",
    region: "Greater Accra",
    jcrNumber: "JCR-2025-001",
    discount: "10%",
    commission: "0%",
    invoiceId: "1",
    estimateId: "1",
    pestRequestId: "1",
    processedBy: "Kofi Asante",
  },
  {
    id: "4",
    invoiceNumber: "INV-2025-006",
    clientName: "Volta River Authority",
    date: "2025-10-25",
    amount: 12500.0,
    method: "Bank Transfer",
    reference: "TRX-20251025-334",
    status: "processing",
    location: "Akosombo",
    region: "Eastern",
    jcrNumber: "JCR-2025-006",
    discount: "0%",
    commission: "0%",
    invoiceId: "6",
    estimateId: "6",
    pestRequestId: "6",
    processedBy: "Abena Osei",
  },
  {
    id: "5",
    invoiceNumber: "INV-2025-007",
    clientName: "Ghana Water Company",
    date: "2025-10-24",
    amount: 8900.0,
    method: "Cash",
    reference: "CASH-20251024",
    status: "completed",
    location: "Kumasi",
    region: "Ashanti",
    jcrNumber: "JCR-2025-007",
    discount: "0%",
    commission: "0%",
    invoiceId: "7",
    estimateId: "7",
    pestRequestId: "7",
    processedBy: "Kwame Boateng",
  },
]

export const mockCommunications: Communication[] = [
  {
    id: "1",
    type: "email",
    subject: "Invoice INV-2025-001 - Payment Reminder",
    recipient: "operations@guiness.com.gh",
    status: "sent",
    sentAt: "2025-10-25 09:30",
    openedAt: "2025-10-25 10:15",
    createdBy: "5",
  },
  {
    id: "2",
    type: "sms",
    subject: "Service Appointment Confirmation",
    recipient: "+233 24 687 9647",
    status: "sent",
    sentAt: "2025-10-26 14:20",
    createdBy: "4",
  },
  {
    id: "3",
    type: "email",
    subject: "Quarterly Service Report",
    recipient: "admin@cocobod.gh",
    status: "sent",
    sentAt: "2025-10-27 08:00",
    openedAt: "2025-10-27 08:45",
    createdBy: "3",
  },
  {
    id: "4",
    type: "email",
    subject: "New Service Offerings",
    recipient: "procurement@ghaports.gov.gh",
    status: "pending",
    sentAt: "2025-10-27 16:00",
    createdBy: "3",
  },
]

export const mockCampaigns: Campaign[] = [
  {
    id: "1",
    name: "Q4 Pest Control Promotion",
    description: "Special discount campaign for Q4 pest control services",
    type: "email",
    status: "active",
    recipientCount: 450,
    sentCount: 450,
    openCount: 312,
    createdBy: "3",
    createdAt: "2025-10-01T10:00:00Z",
  },
  {
    id: "2",
    name: "Fumigation Service Awareness",
    description: "Educational campaign about fumigation services",
    type: "mixed",
    status: "completed",
    recipientCount: 280,
    sentCount: 280,
    openCount: 195,
    createdBy: "3",
    createdAt: "2025-09-15T10:00:00Z",
  },
  {
    id: "3",
    name: "Holiday Season Greetings",
    description: "Seasonal greetings and service reminders",
    type: "email",
    status: "scheduled",
    recipientCount: 600,
    sentCount: 0,
    openCount: 0,
    scheduledFor: "2025-12-20 08:00",
    createdBy: "3",
    createdAt: "2025-10-20T10:00:00Z",
  },
  {
    id: "4",
    name: "Client Feedback Survey",
    description: "Quarterly satisfaction survey",
    type: "sms",
    status: "active",
    recipientCount: 150,
    sentCount: 150,
    openCount: 98,
    createdBy: "3",
    createdAt: "2025-10-22T10:00:00Z",
  },
]

export const mockChemicals: Chemical[] = [
  {
    id: "1",
    chemicalId: "CL-988975",
    name: "Agropower 1Ew (m2)",
    unit: "m",
    rate: 0.088,
    status: "active",
    updatedAt: "2025-05-06 12:49:44",
    updatedBy: "3",
    updatedByName: "LOVE KESEWAA",
  },
  {
    id: "2",
    chemicalId: "CL-234567",
    name: "ANTI SNAKE CONCENTRATE",
    unit: "liter",
    rate: 15.5,
    status: "inactive",
    updatedAt: "2025-05-06 12:50:52",
    updatedBy: "3",
    updatedByName: "LOVE KESEWAA",
  },
  {
    id: "3",
    chemicalId: "CL-345678",
    name: "ANTI SNAKE SOLUTION",
    unit: "liter",
    rate: 12.75,
    status: "active",
    updatedAt: "2025-05-06 13:17:12",
    updatedBy: "3",
    updatedByName: "LOVE KESEWAA",
  },
  {
    id: "4",
    chemicalId: "CL-456789",
    name: "ANTI SNAKE-WATER BASED (M2)",
    unit: "m2",
    rate: 0.95,
    status: "active",
    updatedAt: "2025-05-06 13:18:00",
    updatedBy: "3",
    updatedByName: "LOVE KESEWAA",
  },
  {
    id: "5",
    chemicalId: "CL-567890",
    name: "BARAKI",
    unit: "kg",
    rate: 25.0,
    status: "active",
    updatedAt: "2025-05-06 13:19:00",
    updatedBy: "3",
    updatedByName: "LOVE KESEWAA",
  },
  {
    id: "6",
    chemicalId: "CL-678901",
    name: "BIF fog",
    unit: "liter",
    rate: 18.5,
    status: "active",
    updatedAt: "2025-05-06 13:10:31",
    updatedBy: "3",
    updatedByName: "LOVE KESEWAA",
  },
  {
    id: "7",
    chemicalId: "CL-789012",
    name: "Chlorine (Water Base) Nimozone (m2)",
    unit: "m2",
    rate: 0.65,
    status: "active",
    updatedAt: "2024-08-29 11:07:24",
    updatedBy: "3",
    updatedByName: "LOVE KESEWAA",
  },
  {
    id: "8",
    chemicalId: "CL-890123",
    name: "COCKROACH KILLING BAIT",
    unit: "unit",
    rate: 5.5,
    status: "active",
    updatedAt: "2022-10-27 08:32:49",
    updatedBy: "3",
    updatedByName: "LOVE KESEWAA",
  },
  {
    id: "9",
    chemicalId: "CL-901234",
    name: "COCKROACH POWDER",
    unit: "kg",
    rate: 12.0,
    status: "inactive",
    updatedAt: "2023-02-22 16:55:02",
    updatedBy: "3",
    updatedByName: "LOVE KESEWAA",
  },
  {
    id: "10",
    chemicalId: "CL-012345",
    name: "CRAW BUSTER",
    unit: "liter",
    rate: 22.5,
    status: "inactive",
    updatedAt: "2023-03-15 10:20:00",
    updatedBy: "3",
    updatedByName: "LOVE KESEWAA",
  },
]

export const mockCategories: Category[] = [
  {
    id: "1",
    categoryId: "CT-125718",
    name: "ADMINISTRATOR",
    type: "rank",
    status: "active",
    dateRegistered: "22-02-2024",
    createdBy: "1",
  },
  {
    id: "2",
    categoryId: "CT-404814",
    name: "AG. MANAGING DIRECTOR",
    type: "rank",
    status: "active",
    dateRegistered: "17-04-2025",
    createdBy: "1",
  },
  {
    id: "3",
    categoryId: "CT-559756",
    name: "ASSISTANT OFFICER",
    type: "rank",
    status: "active",
    dateRegistered: "19-10-2021",
    createdBy: "1",
  },
  {
    id: "4",
    categoryId: "CT-309446",
    name: "AUDIT MANAGER",
    type: "rank",
    status: "active",
    dateRegistered: "06-07-2022",
    createdBy: "1",
  },
  {
    id: "5",
    categoryId: "CT-197365",
    name: "BOARD CHAIRMAN",
    type: "rank",
    status: "active",
    dateRegistered: "24-05-2022",
    createdBy: "1",
  },
  {
    id: "6",
    categoryId: "CT-401291",
    name: "BOARD MEMBER",
    type: "rank",
    status: "active",
    dateRegistered: "23-05-2022",
    createdBy: "1",
  },
  {
    id: "7",
    categoryId: "CT-721047",
    name: "BOARD SECRETARY",
    type: "rank",
    status: "active",
    dateRegistered: "24-05-2022",
    createdBy: "1",
  },
  {
    id: "8",
    categoryId: "CT-979259",
    name: "CHED",
    type: "rank",
    status: "active",
    dateRegistered: "03-10-2022",
    createdBy: "1",
  },
  {
    id: "9",
    categoryId: "CT-796173",
    name: "CHIEF EXECUTIVE OFFICER- GHANA COCOA BOARD",
    type: "rank",
    status: "active",
    dateRegistered: "10-02-2022",
    createdBy: "1",
  },
  {
    id: "10",
    categoryId: "CT-841609",
    name: "CHRISTMAS COMMITTEE",
    type: "department",
    status: "active",
    dateRegistered: "29-12-2023",
    createdBy: "1",
  },
]

export const mockEstimates: Estimate[] = [
  {
    id: "1",
    estimateNumber: "ET053-001-212",
    jcrNumber: "0044619",
    clientName: "TOYOTA GHANA - KUMASI",
    location: "Kumasi",
    services: ["Insect Control (Mosquitoes, Cockroaches, Termites, Ants, Flies Etc)"],
    discount: 0,
    commission: 0,
    totalAmount: 2547.0,
    status: "approved",
    invoiceGenerated: false,
    pestRequestId: "1",
    createdBy: "4",
    createdAt: "2023-01-17",
    approvedBy: "2",
    approvedAt: "2023-01-18",
    lineItems: [
      {
        id: "1",
        against: "Insect Control (Mosquitoes, Cockroaches, Termites, Ants, Flies Etc)",
        jcrNumber: "0044619",
        chemical: "Natural Pyrethrum",
        uom: "Liter",
        quantity: 15,
        rate: 120.0,
        total: 1800.0,
      },
      {
        id: "2",
        against: "Insect Control (Mosquitoes, Cockroaches, Termites, Ants, Flies Etc)",
        jcrNumber: "0044619",
        chemical: "AGRO POWER",
        uom: "Liter",
        quantity: 6,
        rate: 83.0,
        total: 498.0,
      },
      {
        id: "3",
        against: "Insect Control (Mosquitoes, Cockroaches, Termites, Ants, Flies Etc)",
        jcrNumber: "0044619",
        chemical: "AGRO POWER",
        uom: "Liter",
        quantity: 3,
        rate: 83.0,
        total: 249.0,
      },
    ],
  },
  {
    id: "2",
    estimateNumber: "ET124-753-461",
    jcrNumber: "0015448",
    clientName: "PARENTS ASSOCIATION APGSS",
    location: "Accra",
    services: ["Fumigation"],
    discount: 0,
    commission: 0,
    totalAmount: 61196.2,
    status: "approved",
    invoiceGenerated: false,
    pestRequestId: "2",
    createdBy: "4",
    createdAt: "2023-01-18",
    approvedBy: "2",
    approvedAt: "2023-01-19",
    lineItems: [
      {
        id: "1",
        against: "Fumigation",
        jcrNumber: "0015448",
        chemical: "Fumiphos (Kg)",
        uom: "Kg",
        quantity: 5000,
        rate: 11.5,
        total: 57500.0,
      },
      {
        id: "2",
        against: "Fumigation",
        jcrNumber: "0015448",
        chemical: "Operational Cost",
        uom: "Unit",
        quantity: 1,
        rate: 3696.2,
        total: 3696.2,
      },
    ],
  },
  {
    id: "3",
    estimateNumber: "ET165-028-752",
    jcrNumber: "0044618",
    clientName: "State Insurance Company - Kumasi",
    location: "Kumasi",
    services: ["Insect Control"],
    discount: 5,
    commission: 0,
    totalAmount: 6859.99,
    status: "approved",
    invoiceGenerated: false,
    pestRequestId: "3",
    createdBy: "4",
    createdAt: "2022-03-31",
    approvedBy: "2",
    approvedAt: "2022-04-01",
    lineItems: [
      {
        id: "1",
        against: "Insect Control",
        jcrNumber: "0044618",
        chemical: "Natural Pyrethrum",
        uom: "Liter",
        quantity: 30,
        rate: 120.0,
        total: 3600.0,
      },
      {
        id: "2",
        against: "Insect Control",
        jcrNumber: "0044618",
        chemical: "NIMOZINE",
        uom: "Liter",
        quantity: 15,
        rate: 40.0,
        total: 600.0,
      },
      {
        id: "3",
        against: "Insect Control",
        jcrNumber: "0044618",
        chemical: "ANTI SNAKE CONCENTRATE",
        uom: "Liter",
        quantity: 10,
        rate: 99.999,
        total: 999.99,
      },
      {
        id: "4",
        against: "Insect Control",
        jcrNumber: "0044618",
        chemical: "AGRO POWER",
        uom: "Liter",
        quantity: 20,
        rate: 83.0,
        total: 1660.0,
      },
    ],
  },
  {
    id: "4",
    estimateNumber: "ET266-581-484",
    jcrNumber: "0044614",
    clientName: "ECOBANK - KNUST BRANCH",
    location: "Kumasi",
    services: ["Insect Control", "Rodent Control"],
    discount: 0,
    commission: 0,
    totalAmount: 556.35,
    status: "approved",
    invoiceGenerated: false,
    pestRequestId: "4",
    createdBy: "4",
    createdAt: "2023-03-23",
    approvedBy: "2",
    approvedAt: "2023-03-24",
    lineItems: [
      {
        id: "1",
        against: "Insect Control",
        jcrNumber: "0044614",
        chemical: "AGRO POWER",
        uom: "Liter",
        quantity: 5,
        rate: 83.0,
        total: 415.0,
      },
      {
        id: "2",
        against: "Rodent Control",
        jcrNumber: "0044614",
        chemical: "BARAKI",
        uom: "Kg",
        quantity: 5,
        rate: 25.0,
        total: 125.0,
      },
      {
        id: "3",
        against: "Service Charge",
        jcrNumber: "0044614",
        chemical: "Operational Cost",
        uom: "Unit",
        quantity: 1,
        rate: 16.35,
        total: 16.35,
      },
    ],
  },
  {
    id: "5",
    estimateNumber: "ET206-790-763",
    jcrNumber: "0044615",
    clientName: "ECOBANK-STADIUM",
    location: "Kumasi",
    services: ["Insect Control"],
    discount: 0,
    commission: 0,
    totalAmount: 676.75,
    status: "approved",
    invoiceGenerated: false,
    pestRequestId: "5",
    createdBy: "4",
    createdAt: "2023-03-23",
    approvedBy: "2",
    approvedAt: "2023-03-24",
    lineItems: [
      {
        id: "1",
        against: "Insect Control",
        jcrNumber: "0044615",
        chemical: "Natural Pyrethrum",
        uom: "Liter",
        quantity: 4,
        rate: 120.0,
        total: 480.0,
      },
      {
        id: "2",
        against: "Insect Control",
        jcrNumber: "0044615",
        chemical: "AGRO POWER",
        uom: "Liter",
        quantity: 2,
        rate: 83.0,
        total: 166.0,
      },
      {
        id: "3",
        against: "Service Charge",
        jcrNumber: "0044615",
        chemical: "Operational Cost",
        uom: "Unit",
        quantity: 1,
        rate: 30.75,
        total: 30.75,
      },
    ],
  },
  {
    id: "6",
    estimateNumber: "ET902-560-562",
    jcrNumber: "0044616",
    clientName: "ECOBANK - Abrepo",
    location: "Kumasi",
    services: ["Insect Control", "Fumigation"],
    discount: 0,
    commission: 0,
    totalAmount: 600.0,
    status: "approved",
    invoiceGenerated: false,
    pestRequestId: "6",
    createdBy: "4",
    createdAt: "2023-03-07",
    approvedBy: "2",
    approvedAt: "2023-03-08",
    lineItems: [
      {
        id: "1",
        against: "Insect Control",
        jcrNumber: "0044616",
        chemical: "AGRO POWER",
        uom: "Liter",
        quantity: 6,
        rate: 83.0,
        total: 498.0,
      },
      {
        id: "2",
        against: "Fumigation",
        jcrNumber: "0044616",
        chemical: "BIF fog",
        uom: "Liter",
        quantity: 5,
        rate: 18.5,
        total: 92.5,
      },
      {
        id: "3",
        against: "Service Charge",
        jcrNumber: "0044616",
        chemical: "Operational Cost",
        uom: "Unit",
        quantity: 1,
        rate: 9.5,
        total: 9.5,
      },
    ],
  },
  {
    id: "7",
    estimateNumber: "ET607-740-520",
    jcrNumber: "0044617",
    clientName: "ECOBANK - SUAME",
    location: "Kumasi",
    services: ["Insect Control"],
    discount: 0,
    commission: 0,
    totalAmount: 440.3,
    status: "approved",
    invoiceGenerated: false,
    pestRequestId: "7",
    createdBy: "4",
    createdAt: "2023-03-08",
    approvedBy: "2",
    approvedAt: "2023-03-09",
    lineItems: [
      {
        id: "1",
        against: "Insect Control",
        jcrNumber: "0044617",
        chemical: "Natural Pyrethrum",
        uom: "Liter",
        quantity: 3,
        rate: 120.0,
        total: 360.0,
      },
      {
        id: "2",
        against: "Insect Control",
        jcrNumber: "0044617",
        chemical: "Chlorine (Water Base) Nimozone",
        uom: "M2",
        quantity: 100,
        rate: 0.65,
        total: 65.0,
      },
      {
        id: "3",
        against: "Service Charge",
        jcrNumber: "0044617",
        chemical: "Operational Cost",
        uom: "Unit",
        quantity: 1,
        rate: 15.3,
        total: 15.3,
      },
    ],
  },
  {
    id: "8",
    estimateNumber: "ET687-334-817",
    jcrNumber: "0057587",
    clientName: "KATA LOUNGE",
    location: "Kumasi",
    services: ["Insect Control", "Rodent Control"],
    discount: 0,
    commission: 0,
    totalAmount: 946.46,
    status: "approved",
    invoiceGenerated: false,
    pestRequestId: "8",
    createdBy: "4",
    createdAt: "2023-03-22",
    approvedBy: "2",
    approvedAt: "2023-03-23",
    lineItems: [
      {
        id: "1",
        against: "Insect Control",
        jcrNumber: "0057587",
        chemical: "Natural Pyrethrum",
        uom: "Liter",
        quantity: 5,
        rate: 120.0,
        total: 600.0,
      },
      {
        id: "2",
        against: "Insect Control",
        jcrNumber: "0057587",
        chemical: "AGRO POWER",
        uom: "Liter",
        quantity: 3,
        rate: 83.0,
        total: 249.0,
      },
      {
        id: "3",
        against: "Rodent Control",
        jcrNumber: "0057587",
        chemical: "BARAKI",
        uom: "Kg",
        quantity: 3,
        rate: 25.0,
        total: 75.0,
      },
      {
        id: "4",
        against: "Service Charge",
        jcrNumber: "0057587",
        chemical: "Operational Cost",
        uom: "Unit",
        quantity: 1,
        rate: 22.46,
        total: 22.46,
      },
    ],
  },
  {
    id: "9",
    estimateNumber: "ET355-127-698",
    jcrNumber: "0044623",
    clientName: "ECOBANK- HAPPER ROAD",
    location: "Kumasi",
    services: ["Insect Control", "Fumigation"],
    discount: 0,
    commission: 0,
    totalAmount: 1355.53,
    status: "approved",
    invoiceGenerated: false,
    pestRequestId: "9",
    createdBy: "4",
    createdAt: "2023-03-23",
    approvedBy: "2",
    approvedAt: "2023-03-24",
    lineItems: [
      {
        id: "1",
        against: "Insect Control",
        jcrNumber: "0044623",
        chemical: "Natural Pyrethrum",
        uom: "Liter",
        quantity: 8,
        rate: 120.0,
        total: 960.0,
      },
      {
        id: "2",
        against: "Insect Control",
        jcrNumber: "0044623",
        chemical: "AGRO POWER",
        uom: "Liter",
        quantity: 3,
        rate: 83.0,
        total: 249.0,
      },
      {
        id: "3",
        against: "Fumigation",
        jcrNumber: "0044623",
        chemical: "BIF fog",
        uom: "Liter",
        quantity: 6,
        rate: 18.5,
        total: 111.0,
      },
      {
        id: "4",
        against: "Service Charge",
        jcrNumber: "0044623",
        chemical: "Operational Cost",
        uom: "Unit",
        quantity: 1,
        rate: 35.53,
        total: 35.53,
      },
    ],
  },
  {
    id: "10",
    estimateNumber: "ET908-031-986",
    jcrNumber: "0044619",
    clientName: "TOYOTA GHANA - KUMASI",
    location: "Kumasi",
    services: ["Insect Control (Mosquitoes, Cockroaches, Termites, Ants, Flies Etc)"],
    discount: 0,
    commission: 0,
    totalAmount: 2058.0,
    status: "approved",
    invoiceGenerated: false,
    pestRequestId: "10",
    createdBy: "4",
    createdAt: "2023-01-17",
    approvedBy: "2",
    approvedAt: "2023-01-18",
    lineItems: [
      {
        id: "1",
        against: "Insect Control (Mosquitoes, Cockroaches, Termites, Ants, Flies Etc)",
        jcrNumber: "0044619",
        chemical: "Natural Pyrethrum",
        uom: "Liter",
        quantity: 13,
        rate: 120.0,
        total: 1560.0,
      },
      {
        id: "2",
        against: "Insect Control (Mosquitoes, Cockroaches, Termites, Ants, Flies Etc)",
        jcrNumber: "0044619",
        chemical: "AGRO POWER",
        uom: "Liter",
        quantity: 6,
        rate: 83.0,
        total: 498.0,
      },
    ],
  },
]

export const mockRequests: Request[] = [
  ...mockPestRequests.map((req) => ({
    id: req.id,
    type: "pest-control",
    title: `${req.clientName} - ${req.serviceTypes[0]}`,
    date: req.createdAt,
    status: req.requestStatus === "approved" ? "Approved" : req.requestStatus === "rejected" ? "Rejected" : "Pending",
    requestedBy: req.createdByName,
    approvedBy: req.hodApprovedBy ? "HOD" : req.directorApprovedBy ? "Director" : undefined,
    location: req.location,
  })),
  ...mockMeetings.map((meeting) => ({
    id: meeting.id,
    type: "meeting",
    title: `${meeting.department} - ${meeting.purpose}`,
    date: meeting.createdAt,
    status: meeting.status === "completed" ? "Approved" : "Pending",
    requestedBy: meeting.createdByName,
    approvedBy: meeting.status === "completed" ? "HOD" : undefined,
    location: meeting.department,
  })),
]
