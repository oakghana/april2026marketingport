"use client"

export type UserRole =
  | "admin"
  | "director"
  | "hod"
  | "marketing-head"
  | "marketing-staff"
  | "regional-marketing"
  | "regional-accounts"
  | "regional-manager"
  | "accounts"
  | "staff"
  | "non-staff"

export interface MockUser {
  id: string
  name: string
  email: string
  role: UserRole
  department?: string
  location?: string
  hodId?: string // For staff users mapped to HOD
  managedDepartment?: string // For HOD users - which department they manage
  rank?: string
  isActive?: boolean
}

const mockUsers: Record<UserRole, MockUser> = {
  admin: {
    id: "1",
    name: "Kwaku Appiah Ohemeng",
    email: "admin@qccgh.com",
    role: "admin",
    department: "Administration",
    location: "Accra",
    isActive: true,
  },
  director: {
    id: "2",
    name: "Ama Serwaa Mensah",
    email: "director@qccgh.com",
    role: "director",
    department: "Executive",
    location: "Accra",
    rank: "Director",
    isActive: true,
  },
  hod: {
    id: "3",
    name: "Kofi Asante",
    email: "hod@qccgh.com",
    role: "hod",
    department: "Marketing",
    managedDepartment: "Marketing",
    location: "Accra",
    rank: "HOD",
    isActive: true,
  },
  "marketing-head": {
    id: "4",
    name: "Erica Pinamang Peprah",
    email: "marketing.head@qccgh.com",
    role: "marketing-head",
    department: "Marketing",
    location: "Head Office",
    rank: "Manager",
    isActive: true,
  },
  "marketing-staff": {
    id: "5",
    name: "Abena Osei",
    email: "marketing.staff@qccgh.com",
    role: "marketing-staff",
    department: "Marketing",
    location: "Head Office",
    rank: "Senior Staff",
    isActive: true,
  },
  "regional-marketing": {
    id: "6",
    name: "Yaw Boateng",
    email: "regional@qccgh.com",
    role: "regional-marketing",
    department: "Marketing",
    location: "Kumasi",
    rank: "Manager",
    isActive: true,
  },
  "regional-accounts": {
    id: "10",
    name: "Nicholas Awere",
    email: "regional.accounts@qccgh.com",
    role: "regional-accounts",
    department: "Finance",
    location: "Kumasi",
    rank: "Manager",
    isActive: true,
  },
  "regional-manager": {
    id: "11",
    name: "Samuel Addai",
    email: "regional.manager@qccgh.com",
    role: "regional-manager",
    department: "Marketing",
    location: "Kumasi",
    rank: "Regional Manager",
    isActive: true,
  },
  accounts: {
    id: "7",
    name: "Akosua Mensah",
    email: "accounts@qccgh.com",
    role: "accounts",
    department: "Finance",
    location: "Accra",
    rank: "Senior Staff",
    isActive: true,
  },
  staff: {
    id: "8",
    name: "Akua Mensah",
    email: "staff@qccgh.com",
    role: "staff",
    department: "Operations",
    location: "Takoradi",
    hodId: "3",
    rank: "Staff",
    isActive: true,
  },
  "non-staff": {
    id: "9",
    name: "John Fredua Mensah",
    email: "client@example.com",
    role: "non-staff",
    location: "North",
    isActive: true,
  },
}

export function getMockUser(): MockUser | null {
  if (typeof window === "undefined") return null

  const role = localStorage.getItem("mockUserRole") as UserRole
  return role ? mockUsers[role] : null
}

export function getCurrentUser(): MockUser | null {
  return getMockUser()
}

export function setMockUserRole(role: UserRole) {
  if (typeof window !== "undefined") {
    localStorage.setItem("mockUserRole", role)
  }
}

export function clearMockUser() {
  if (typeof window !== "undefined") {
    localStorage.removeItem("mockUserRole")
  }
}

export function getRoleDisplayName(role: UserRole): string {
  const names: Record<UserRole, string> = {
    admin: "Administrator",
    director: "Director",
    hod: "Head of Department",
    "regional-manager": "Regional Manager",
    "marketing-head": "Head Office Marketing Head",
    "marketing-staff": "Head Office Marketing Staff",
    "regional-marketing": "Regional Marketing",
    "regional-accounts": "Regional Accounts",
    accounts: "Head Office Accounts",
    staff: "Staff User",
    "non-staff": "Non-Staff User",
  }
  return names[role]
}

export function getRoleDescription(role: UserRole): string {
  const descriptions: Record<UserRole, string> = {
    admin: "Full system access, user management, role assignment, and system configuration",
    director: "Executive oversight, global approvals for discounts, commissions, and major requests",
    hod: "Department head at Head Office, manage all department staff and approve requests",
    "regional-manager": "Department head at regional branch, manage branch department staff and approve requests",
    "marketing-head": "Global marketing oversight, team assignment, discount/commission requests",
    "marketing-staff": "Process assigned marketing tasks and requests",
    "regional-marketing": "Manage regional pest, meeting, and card requests",
    "regional-accounts": "Regional financial oversight, estimates, invoices, and payment tracking",
    accounts: "Financial oversight, estimates, invoices, and payment tracking",
    staff: "Internal services access (pest, meeting, card) for own location",
    "non-staff": "External pest service requests only",
  }
  return descriptions[role]
}

export function getRoleScope(role: UserRole): string {
  const scopes: Record<UserRole, string> = {
    admin: "Full System",
    director: "All Modules/Regions",
    hod: "Department (All Locations)",
    "regional-manager": "Department (Branch Only)",
    "marketing-head": "All Locations/Branches (Global)",
    "marketing-staff": "Assigned Queues",
    "regional-marketing": "Regional Only",
    "regional-accounts": "Regional Only (Financial)",
    accounts: "All Branches/Regions (Financial)",
    staff: "Own Branch/Location",
    "non-staff": "Own Requests Only",
  }
  return scopes[role]
}
