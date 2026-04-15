import { NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"

export async function GET() {
  try {
    const sessionSupabase = await createClient()
    const supabase = getSupabaseAdminClient()

    // Get current user for authorization
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get user profile to check role and location
    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("id, location_id, role_id")
      .eq("id", authUser.id)
      .single()

    if (!userProfile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 })
    }

    // Resolve role and location
    const [{ data: role }, { data: location }] = await Promise.all([
      userProfile.role_id
        ? supabase.from("roles").select("name").eq("id", userProfile.role_id).single()
        : Promise.resolve({ data: null as any }),
      userProfile.location_id
        ? supabase.from("locations").select("type").eq("id", userProfile.location_id).single()
        : Promise.resolve({ data: null as any }),
    ])

    const roleName = role?.name || ""
    const locationType = location?.type || ""
    
    const isRegionalAccount = roleName === "Regional Account" || roleName === "regional-account" || roleName === "regional-accounts"
    const isHeadOffice =
      locationType === "head_office" ||
      ["accounts", "admin", "director", "accounts-head-office"].includes(roleName)
    const userLocationId = userProfile.location_id

    // Fetch all estimates
    const { data: allEstimatesRaw, error: estimatesError } = await supabase
      .from("estimates_table")
      .select("id, estimate_number, status, jcr_number, total_amount, created_at, location_id")

    if (estimatesError) {
      console.error("[Estimates Stats] Error fetching estimates:", estimatesError)
      return NextResponse.json({ error: "Failed to fetch estimates" }, { status: 500 })
    }

    // Filter by location if regional account
    let allEstimates = allEstimatesRaw || []
    if (isRegionalAccount && !isHeadOffice && userLocationId) {
      allEstimates = allEstimatesRaw?.filter((est: any) => est.location_id === userLocationId) || []
    }

    // Calculate statistics
    const totalEstimates = allEstimates.length
    const draftEstimates = allEstimates.filter((est: any) => est.status === "draft").length
    const approvedEstimates = allEstimates.filter((est: any) => est.status === "approved").length
    const estimatesWithJCR = allEstimates.filter((est: any) => est.jcr_number != null && est.jcr_number !== "").length
    const totalEstimateValue = allEstimates.reduce((sum, est) => sum + (est.total_amount || 0), 0)

    // Get monthly estimates trend (last 12 months)
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    const currentDate = new Date()
    const monthlyEstimatesData: Record<string, { count: number; value: number; withJCR: number }> = {}

    // Initialize last 12 months
    for (let i = 11; i >= 0; i--) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1)
      const monthKey = `${months[date.getMonth()]} ${String(date.getFullYear()).slice(2)}`
      monthlyEstimatesData[monthKey] = { count: 0, value: 0, withJCR: 0 }
    }

    // Aggregate estimates by month
    allEstimates.forEach((estimate: any) => {
      const date = new Date(estimate.created_at)
      const monthKey = `${months[date.getMonth()]} ${String(date.getFullYear()).slice(2)}`
      if (monthlyEstimatesData[monthKey]) {
        monthlyEstimatesData[monthKey].count += 1
        monthlyEstimatesData[monthKey].value += estimate.total_amount || 0
        if (estimate.jcr_number) {
          monthlyEstimatesData[monthKey].withJCR += 1
        }
      }
    })

    const estimatesTrend = Object.entries(monthlyEstimatesData).map(([month, data]) => ({
      month,
      count: data.count,
      value: Math.round(data.value),
      withJCR: data.withJCR,
    }))

    // Status distribution
    const statusDistribution = [
      { status: "Draft", count: draftEstimates },
      { status: "Approved", count: approvedEstimates },
      { status: "With JCR", count: estimatesWithJCR },
    ]

    // Recent activity (last 7 days)
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    const recentEstimates = allEstimates.filter((est: any) => 
      new Date(est.created_at) >= sevenDaysAgo
    ).length

    const recentJCREstimates = allEstimates.filter((est: any) => 
      est.jcr_number && new Date(est.created_at) >= sevenDaysAgo
    ).length

    return NextResponse.json({
      totalEstimates,
      draftEstimates,
      approvedEstimates,
      estimatesWithJCR,
      totalEstimateValue: Math.round(totalEstimateValue),
      estimatesTrend,
      statusDistribution,
      recentEstimates,
      recentJCREstimates,
      averageEstimateValue: totalEstimates > 0 ? Math.round(totalEstimateValue / totalEstimates) : 0,
      jcrConversionRate: totalEstimates > 0 ? Math.round((estimatesWithJCR / totalEstimates) * 100) : 0,
    })
  } catch (error: any) {
    console.error("[Estimates Stats] Error:", error)
    return NextResponse.json({ error: "Failed to fetch estimates statistics" }, { status: 500 })
  }
}
