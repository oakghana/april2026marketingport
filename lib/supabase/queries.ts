import { getSupabaseBrowserClient } from "./client"

// User queries
export async function getCurrentUser() {
  const supabase = getSupabaseBrowserClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("*, rank:ranks(*), department:departments(*), location:locations(*)")
    .eq("auth_id", user.id)
    .single()

  return profile
}

// Pest Request queries
export async function getPestRequests(filters?: { status?: string; location?: string; userId?: string }) {
  const supabase = getSupabaseBrowserClient()
  let query = supabase.from("pest_requests").select("*").order("created_at", { ascending: false })

  if (filters?.status) query = query.eq("status", filters.status)
  if (filters?.location) query = query.eq("location", filters.location)
  if (filters?.userId) query = query.eq("user_id", filters.userId)

  const { data, error } = await query
  if (error) throw error
  return data
}

export async function getPestRequestById(id: number) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("pest_requests").select("*").eq("id", id).single()

  if (error) throw error
  return data
}

export async function createPestRequest(request: any) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("pest_requests").insert(request).select().single()

  if (error) throw error
  return data
}

export async function updatePestRequest(id: number, updates: any) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("pest_requests").update(updates).eq("id", id).select().single()

  if (error) throw error
  return data
}

// Estimate queries
export async function getEstimates(filters?: { status?: string; sent_to_accounts?: boolean }) {
  const supabase = getSupabaseBrowserClient()
  let query = supabase.from("estimates_table").select("*, estimate_line_items(*)").order("created_at", { ascending: false })

  if (filters?.status) query = query.eq("status", filters.status)
  if (filters?.sent_to_accounts !== undefined) query = query.eq("sent_to_accounts", filters.sent_to_accounts)

  const { data, error } = await query
  if (error) throw error
  return data
}

export async function getEstimateById(id: string) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase
    .from("estimates_table")
    .select("*, estimate_line_items(*), pest_requests(*)")
    .eq("id", id)
    .single()

  if (error) throw error
  return data
}

export async function createEstimate(estimate: any) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("estimates_table").insert(estimate).select().single()

  if (error) throw error
  return data
}

export async function updateEstimate(id: string, updates: any) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("estimates_table").update(updates).eq("id", id).select().single()

  if (error) throw error
  return data
}

// Invoice queries
export async function getInvoices(filters?: { status?: string; payment_status?: string }) {
  const supabase = getSupabaseBrowserClient()
  let query = supabase.from("invoices").select("*").order("created_at", { ascending: false })

  if (filters?.status) query = query.eq("status", filters.status)
  if (filters?.payment_status) query = query.eq("payment_status", filters.payment_status)

  const { data, error } = await query
  if (error) throw error
  return data
}

export async function getInvoiceById(id: number) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("invoices").select("*, estimates_table(*)").eq("id", id).single()

  if (error) throw error
  return data
}

export async function createInvoice(invoice: any) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("invoices").insert(invoice).select().single()

  if (error) throw error
  return data
}

export async function updateInvoice(id: number, updates: any) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("invoices").update(updates).eq("id", id).select().single()

  if (error) throw error
  return data
}

// Payment queries
export async function getPayments(filters?: { status?: string; invoice_id?: number }) {
  const supabase = getSupabaseBrowserClient()
  let query = supabase.from("payments").select("*, invoices(*)").order("payment_date", { ascending: false })

  if (filters?.status) query = query.eq("status", filters.status)
  if (filters?.invoice_id) query = query.eq("invoice_id", filters.invoice_id)

  const { data, error } = await query
  if (error) throw error
  return data
}

export async function getPaymentById(id: number) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("payments").select("*, invoices(*, estimates_table(*))").eq("id", id).single()

  if (error) throw error
  return data
}

export async function createPayment(payment: any) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("payments").insert(payment).select().single()

  if (error) throw error
  return data
}

export async function updatePayment(id: number, updates: any) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("payments").update(updates).eq("id", id).select().single()

  if (error) throw error
  return data
}

// Meeting queries
export async function getMeetingRequests(filters?: { status?: string; user_id?: string }) {
  const supabase = getSupabaseBrowserClient()
  let query = supabase.from("meeting_requests").select("*").order("meeting_date", { ascending: false })

  if (filters?.status) query = query.eq("status", filters.status)
  if (filters?.user_id) query = query.eq("user_id", filters.user_id)

  const { data, error } = await query
  if (error) throw error
  return data
}

export async function getMeetingRequestById(id: number) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("meeting_requests").select("*").eq("id", id).single()

  if (error) throw error
  return data
}

export async function createMeetingRequest(meeting: any) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("meeting_requests").insert(meeting).select().single()

  if (error) throw error
  return data
}

export async function updateMeetingRequest(id: number, updates: any) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("meeting_requests").update(updates).eq("id", id).select().single()

  if (error) throw error
  return data
}

// Flight Request queries
export async function getFlightRequests(filters?: { status?: string; user_id?: string }) {
  const supabase = getSupabaseBrowserClient()
  let query = supabase.from("flight_requests").select("*").order("departure_date", { ascending: false })

  if (filters?.status) query = query.eq("status", filters.status)
  if (filters?.user_id) query = query.eq("user_id", filters.user_id)

  const { data, error } = await query
  if (error) throw error
  return data
}

export async function getFlightRequestById(id: number) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("flight_requests").select("*").eq("id", id).single()

  if (error) throw error
  return data
}

export async function createFlightRequest(flight: any) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("flight_requests").insert(flight).select().single()

  if (error) throw error
  return data
}

export async function updateFlightRequest(id: number, updates: any) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("flight_requests").update(updates).eq("id", id).select().single()

  if (error) throw error
  return data
}

// Hotel Request queries
export async function getHotelRequests(filters?: { status?: string; user_id?: string }) {
  const supabase = getSupabaseBrowserClient()
  let query = supabase.from("hotel_requests").select("*").order("check_in_date", { ascending: false })

  if (filters?.status) query = query.eq("status", filters.status)
  if (filters?.user_id) query = query.eq("user_id", filters.user_id)

  const { data, error } = await query
  if (error) throw error
  return data
}

// Card Request queries
export async function getCardRequests(filters?: { status?: string; user_id?: string }) {
  const supabase = getSupabaseBrowserClient()
  let query = supabase.from("card_requests").select("*").order("created_at", { ascending: false })

  if (filters?.status) query = query.eq("status", filters.status)
  if (filters?.user_id) query = query.eq("user_id", filters.user_id)

  const { data, error } = await query
  if (error) throw error
  return data
}

// Lookup data queries
export async function getClients() {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .eq("client_status", "active")
    .order("client_name")

  if (error) throw error
  return data
}

export async function getAllClients() {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("clients").select("*").order("name")

  if (error) throw error
  return data
}

export async function createClient(client: any) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("clients").insert(client).select().single()

  if (error) throw error
  return data
}

export async function updateClient(id: number, updates: any) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("clients").update(updates).eq("id", id).select().single()

  if (error) throw error
  return data
}

export async function deleteClient(id: number) {
  const supabase = getSupabaseBrowserClient()
  const { error } = await supabase.from("clients").delete().eq("id", id)

  if (error) throw error
}

export async function getChemicals() {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("chemicals").select("*").order("name")

  if (error) throw error
  return data
}

export async function createChemical(chemical: any) {
  const supabase = getSupabaseBrowserClient()
  const chemicalData = {
    name: chemical.name,
    description: chemical.description || null,
    unit: chemical.unit || null,
    rate: chemical.rate || 0,
    status: chemical.status || "Active",
    category: chemical.category || null,
  }
  const { data, error } = await supabase.from("chemicals").insert(chemicalData).select().single()

  if (error) throw error
  return data
}

export async function updateChemical(id: string, updates: any) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("chemicals").update(updates).eq("id", id).select().single()

  if (error) throw error
  return data
}

export async function deleteChemical(id: string) {
  const supabase = getSupabaseBrowserClient()
  const { error } = await supabase.from("chemicals").delete().eq("id", id)

  if (error) throw error
}

export async function getLocations() {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("locations").select("*").order("name")

  if (error) throw error
  return data
}

export async function createLocation(location: any) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("locations").insert(location).select().single()

  if (error) throw error
  return data
}

export async function updateLocation(id: number, updates: any) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("locations").update(updates).eq("id", id).select().single()

  if (error) throw error
  return data
}

export async function deleteLocation(id: number) {
  const supabase = getSupabaseBrowserClient()
  const { error } = await supabase.from("locations").delete().eq("id", id)

  if (error) throw error
}

export async function getRanks() {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("ranks").select("*").order("level", { ascending: false })

  if (error) throw error
  return data
}

export async function createRank(rank: any) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("ranks").insert(rank).select().single()

  if (error) throw error
  return data
}

export async function updateRank(id: string, updates: any) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("ranks").update(updates).eq("id", id).select().single()

  if (error) throw error
  return data
}

export async function deleteRank(id: string) {
  const supabase = getSupabaseBrowserClient()
  const { error } = await supabase.from("ranks").delete().eq("id", id)

  if (error) throw error
}

export async function getPestServices() {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase
    .from("pest_service_types")
    .select("*")
    .eq("is_active", true)
    .order("service_name")

  if (error) throw error
  return data
}

export async function createPestService(service: any) {
  const supabase = getSupabaseBrowserClient()
  const serviceData = {
    service_name: service.service_name,
    description: service.description || null,
    is_active: service.is_active !== undefined ? service.is_active : true,
  }
  const { data, error } = await supabase.from("pest_service_types").insert(serviceData).select().single()

  if (error) throw error
  return data
}

export async function updatePestService(id: number, updates: any) {
  const supabase = getSupabaseBrowserClient()
  const updateData = {
    service_name: updates.service_name,
    description: updates.description,
    is_active: updates.is_active !== undefined ? updates.is_active : true,
  }
  const { data, error } = await supabase.from("pest_service_types").update(updateData).eq("id", id).select().single()

  if (error) throw error
  return data
}

export async function deletePestService(id: number) {
  const supabase = getSupabaseBrowserClient()
  const { error } = await supabase.from("pest_service_types").delete().eq("id", id)

  if (error) throw error
}

export async function getMarketingCategories() {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("marketing_categories").select("*").eq("is_active", true).order("name")

  if (error) throw error
  return data
}

export async function createMarketingCategory(category: any) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("marketing_categories").insert(category).select().single()

  if (error) throw error
  return data
}

export async function updateMarketingCategory(id: number, updates: any) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("marketing_categories").update(updates).eq("id", id).select().single()

  if (error) throw error
  return data
}

export async function deleteMarketingCategory(id: number) {
  const supabase = getSupabaseBrowserClient()
  const { error } = await supabase.from("marketing_categories").delete().eq("id", id)

  if (error) throw error
}

export async function getDepartments() {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("departments").select("*").order("name")

  if (error) throw error
  return data
}

export async function createDepartment(department: any) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("departments").insert(department).select().single()

  if (error) throw error
  return data
}

export async function updateDepartment(id: number, updates: any) {
  const supabase = getSupabaseBrowserClient()
  const { data, error } = await supabase.from("departments").update(updates).eq("id", id).select().single()

  if (error) throw error
  return data
}

export async function deleteDepartment(id: number) {
  const supabase = getSupabaseBrowserClient()
  const { error } = await supabase.from("departments").delete().eq("id", id)

  if (error) throw error
}

// Dashboard statistics
export async function getDashboardStats() {
  const supabase = getSupabaseBrowserClient()

  const [
    { count: totalRequests },
    { count: pendingRequests },
    { count: totalEstimates },
    { count: totalInvoices },
    { count: totalPayments },
    { data: recentPayments },
  ] = await Promise.all([
    supabase.from("pest_requests").select("*", { count: "exact", head: true }),
    supabase.from("pest_requests").select("*", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("estimates_table").select("*", { count: "exact", head: true }),
    supabase.from("invoices").select("*", { count: "exact", head: true }),
    supabase.from("payments").select("*", { count: "exact", head: true }),
    supabase.from("payments").select("*, invoices(*)").order("payment_date", { ascending: false }).limit(10),
  ])

  return {
    totalRequests: totalRequests || 0,
    pendingRequests: pendingRequests || 0,
    totalEstimates: totalEstimates || 0,
    totalInvoices: totalInvoices || 0,
    totalPayments: totalPayments || 0,
    recentPayments: recentPayments || [],
  }
}

// Payment summary for director
export async function getPaymentSummary() {
  const supabase = getSupabaseBrowserClient()

  const { data: payments } = await supabase.from("payments").select("*, invoices(*)")

  if (!payments) return null

  const totalRevenue = payments.reduce((sum: number, p: any) => sum + (p.amount || 0), 0)
  const completedPayments = payments.filter((p: any) => p.status === "completed")
  const pendingPayments = payments.filter((p: any) => p.status === "pending")

  return {
    totalRevenue,
    completedRevenue: completedPayments.reduce((sum: number, p: any) => sum + (p.amount || 0), 0),
    pendingRevenue: pendingPayments.reduce((sum: number, p: any) => sum + (p.amount || 0), 0),
    totalPayments: payments.length,
    completedPayments: completedPayments.length,
    pendingPayments: pendingPayments.length,
    recentPayments: payments.slice(0, 10),
  }
}
