import { NextResponse } from "next/server"
import { createClient, getSupabaseAdminClient } from "@/lib/supabase/server"
import { updateWorkflowStatus } from "@/lib/workflow-status"
import { normalizeRoleName } from "@/lib/roles"

export async function GET() {
  try {
    const sessionSupabase = await createClient()
    const supabase = getSupabaseAdminClient()

    // Get current user for location filtering
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    // Get user profile with role and location
    const { data: userProfile, error: profileError } = await supabase
      .from("user_profiles")
      .select(`
        id, 
        location_id, 
        role_id,
        roles(name),
        locations!user_profiles_location_id_fkey(type, name)
      `)
      .eq("id", authUser.id)
      .single()

    if (!userProfile || profileError) {
      console.error("[Invoices API] User profile error:", profileError)
      return NextResponse.json({ 
        success: false, 
        error: "User profile not found or incomplete. Please ensure your profile has a role and location assigned." 
      }, { status: 404 })
    }

    const roleName = (userProfile.roles as any)?.name || ""
    const normalizedRoleName = normalizeRoleName(roleName)
    const locationType = (userProfile.locations as any)?.type || ""
    const normalizedLocationType = String(locationType || "").toLowerCase().replace(/_/g, "-")
    const isHeadOfficeLocation = normalizedLocationType.includes("head-office") || normalizedLocationType.includes("head office")
    const isHeadOfficeRole = ["accounts", "accounts-head-office", "admin", "director", "hod"].includes(normalizedRoleName)
    const isHeadOffice = isHeadOfficeLocation || isHeadOfficeRole
    const isRegionalAccount = normalizedRoleName === "regional-accounts"
    const userLocationId = userProfile.location_id

    let query = supabase
      .from("invoices")
      .select(`
        *,
        client:clients(name, email, phone),
        estimate:estimates_table!invoices_estimate_id_fkey(
          id,
          estimate_number,
          jcr_number,
          client_id,
          location_id,
          target_accounts_type
        )
      `)
      .order("created_at", { ascending: false})

    const { data: invoices, error } = await query

    if (error) {
      console.error("[Invoices API] Error fetching invoices:", error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }
    
    console.log("[Invoices API] Raw query result:", {
      totalRecords: invoices?.length || 0,
      sampleRecord: invoices?.[0] ? {
        id: invoices[0].id,
        invoice_number: invoices[0].invoice_number,
        client_id: invoices[0].client_id,
        location_id: invoices[0].location_id,
        extra_location_id: invoices[0].extra?.location_id
      } : null
    })

    // Fetch all locations to enrich invoice data
    const { data: locations } = await supabase.from("locations").select("id, name, region, type")
    
    // Fetch all user profiles to enrich invoice data
    const { data: users } = await supabase.from("user_profiles").select("id, full_name, email")
    
    // Fetch all clients to backfill missing client data
    const { data: allClients } = await supabase.from("clients").select("id, name, email, phone")
    
    // Create maps for quick lookup
    const locationMap = new Map(locations?.map(loc => [loc.id, loc]) || [])
    const userMap = new Map(users?.map(user => [user.id, user]) || [])
    const clientMap = new Map(allClients?.map(client => [client.id, client]) || [])
    
    // Debug logging to trace invoice filtering issues
    console.log("[Invoices API] Query result:", {
      totalInvoices: invoices?.length || 0,
      userRole: normalizedRoleName,
      isHeadOffice,
      isRegionalAccount,
      userLocationId
    })
    
    // Filter by location for regional accounts (location_id is now a direct column)
    // Head office accounts can see ALL invoices regardless of location
    let filteredInvoices = invoices
    if (isRegionalAccount && !isHeadOffice && userLocationId) {
      filteredInvoices = invoices?.filter((inv: any) => {
        const invoiceLocationId = inv.location_id || inv.extra?.location_id || inv.estimate?.location_id
        const targetAccountsType = inv.estimate?.target_accounts_type || inv.extra?.target_accounts_type || inv.target_accounts_type
        const matchesLocation = invoiceLocationId ? invoiceLocationId === userLocationId : false
        const isHeadOfficeInvoice = targetAccountsType === "head-office-accounts"

        if (!matchesLocation || isHeadOfficeInvoice) {
          return false
        }

        return true
      })

      console.log("[Invoices API] Filtered to regional location:", {
        beforeFilter: invoices?.length || 0,
        afterFilter: filteredInvoices?.length || 0,
        userLocationId,
        excludedHeadOffice: (invoices?.length || 0) - (filteredInvoices?.length || 0)
      })
    }
    
    // Enrich invoices with location and user data, and backfill missing client data from estimate
    const enrichedInvoices = filteredInvoices?.map(invoice => {
      let clientData = invoice.client
      
      // If invoice doesn't have client data but has estimate with client_id, fetch it
      if (!clientData && invoice.estimate?.client_id) {
        clientData = clientMap.get(invoice.estimate.client_id) || null
      }
      
      // Also get jcr_number from extra JSONB if not in estimate
      const jcrNumber = invoice.estimate?.jcr_number || invoice.extra?.jcr_number || null
      
      return {
        ...invoice,
        client: clientData,
        estimate: invoice.estimate ? {
          ...invoice.estimate,
          jcr_number: jcrNumber
        } : null,
        location: invoice.location_id ? locationMap.get(invoice.location_id) : null,
        prepared_by_user: invoice.prepared_by ? userMap.get(invoice.prepared_by) : null
      }
    })

    return NextResponse.json({ success: true, invoices: enrichedInvoices || [] })
  } catch (error: any) {
    console.error("[v0] Error in invoices API:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch invoices" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const sessionSupabase = await createClient()
    const supabase = getSupabaseAdminClient()

    // Get current user
    const {
      data: { user: authUser },
    } = await sessionSupabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
    }

    // Get user profile to set location
    const { data: userProfile } = await supabase
      .from("user_profiles")
      .select("id, location_id")
      .eq("id", authUser.id)
      .single()

    if (!userProfile) {
      return NextResponse.json({ success: false, error: "User profile not found" }, { status: 404 })
    }

    // If creating from estimate, fetch estimate details
    let estimateData: any = null
    if (body.estimate_id) {
      const { data: estimate, error: estimateError } = await supabase
        .from("estimates_table")
        .select(
          `
          id,
          estimate_number,
          total_amount,
          subtotal,
          discount_percentage,
          discount_amount,
          commission_percentage,
          commission_amount,
          pest_request_id,
          location_id,
          client_id,
          invoice_generated,
          target_accounts_type,
          jcr_number,
          chemicals_used,
          pest_requests!estimates_table_pest_request_id_fkey (
            location_id,
            locations!pest_requests_location_id_fkey (
              name,
              type
            )
          )
        `,
        )
        .eq("id", body.estimate_id)
        .single()

      if (estimateError || !estimate) {
        return NextResponse.json(
          { success: false, error: "Estimate not found or invalid" },
          { status: 404 },
        )
      }

      // Check if an actual invoice exists in the invoices table for this estimate
      const { data: existingInvoice } = await supabase
        .from("invoices")
        .select("id")
        .eq("estimate_id", body.estimate_id)
        .single()

      if (existingInvoice) {
        return NextResponse.json(
          { success: false, error: "Invoice already exists for this estimate" },
          { status: 400 },
        )
      }

      estimateData = estimate

      // Validate routing authorization - only appropriate accounts team can create invoices
      if (estimate.target_accounts_type) {
        const { data: userRoleProfile } = await supabase
          .from("user_profiles")
          .select("roles!user_profiles_role_id_fkey!inner(name), location_id")
          .eq("id", authUser.id)
          .single()

        const userRole = (userRoleProfile?.roles as any)?.name
        const normalizedUserRole = normalizeRoleName(userRole)
        const userLocationId = userRoleProfile?.location_id

        // Debug logging
        console.log("[Invoice API] Authorization check:", {
          userRole,
          normalizedUserRole,
          estimateTargetAccountsType: estimate.target_accounts_type,
          estimateId: estimate.id,
          estimateNumber: estimate.estimate_number
        })

        // Check if user has authorization to create invoice based on target accounts type
        const isHeadOfficeAccounts = ["accounts", "accounts-head-office", "admin", "director"].includes(normalizedUserRole)
        const isRegionalAccounts = normalizedUserRole === "regional-accounts"

        console.log("[Invoice API] Role flags:", { isHeadOfficeAccounts, isRegionalAccounts })

        if (estimate.target_accounts_type === "head-office-accounts" && !isHeadOfficeAccounts) {
          console.error("[Invoice API] BLOCKED: Head Office estimate but user is not Head Office Accounts")
          return NextResponse.json(
            { success: false, error: "This estimate is routed to Head Office Accounts. Only Head Office Accounts team can create invoices for this estimate." },
            { status: 403 }
          )
        }

        // If user is head office accounts but estimate is regional, block it
        if (estimate.target_accounts_type === "regional-accounts" && isHeadOfficeAccounts && !isRegionalAccounts) {
          return NextResponse.json(
            { success: false, error: "This estimate is routed to Regional Accounts. Head Office Accounts can view but cannot raise invoices on regional estimates." },
            { status: 403 }
          )
        }

        // Regional estimates can ONLY be worked on by the regional accounts user from the SAME location
        // Head office accounts can VIEW but NOT raise invoices on regional estimates
        if (estimate.target_accounts_type === "regional-accounts") {
          if (!isRegionalAccounts) {
            return NextResponse.json(
              { success: false, error: "This estimate is routed to Regional Accounts. Only Regional Accounts team can create invoices for this estimate. Head Office Accounts can view but cannot raise invoices on regional estimates." },
              { status: 403 }
            )
          }
          
          // Check location match - regional accounts user must be from the same location as the estimate
          const pestRequestData: any = (estimate as any).pest_requests
          const estimateLocationId = (estimate as any).location_id || (Array.isArray(pestRequestData) ? pestRequestData[0]?.location_id : pestRequestData?.location_id)
          if (estimateLocationId && userLocationId !== estimateLocationId) {
            return NextResponse.json(
              { success: false, error: `This estimate is from a different regional location. Only the Regional Accounts user from the estimate's location can raise invoices for it.` },
              { status: 403 }
            )
          }
        }
      }

      // Check if estimate has JCR (required for invoice generation)
      if (!estimate.jcr_number || !estimate.jcr_number.trim()) {
        return NextResponse.json(
          { success: false, error: "JCR number is required before generating invoice. Please add JCR to the estimate first." },
          { status: 400 }
        )
      }
      
      // Try to get client_id from estimate or its associated pest request
      // Allow proceeding without client_id if client name/email are provided in the request body
      if (!estimate.client_id) {
        // Try to get client_id from the pest request
        if (estimate.pest_request_id) {
          const { data: pestRequest } = await supabase
            .from("pest_requests")
            .select("client_id")
            .eq("id", estimate.pest_request_id)
            .single()
          
          if (pestRequest?.client_id) {
            // Update the estimate with the client_id from pest request
            await supabase
              .from("estimates_table")
              .update({ client_id: pestRequest.client_id })
              .eq("id", body.estimate_id)
            
            // Update estimateData with the client_id
            estimateData = { ...estimateData, client_id: pestRequest.client_id }
          } else if (!body.client_name || !body.client_name.trim()) {
            // No client_id in pest request and no client name provided in request
            return NextResponse.json(
              { 
                success: false, 
                error: "Client is required before generating invoice. The estimate and its pest request both lack client information. Please assign a client to the pest request first or provide client name in the invoice form." 
              },
              { status: 400 }
            )
          }
          // If client_name is provided in body, we can proceed without client_id
        } else if (!body.client_name || !body.client_name.trim()) {
          // No pest request and no client name provided
          return NextResponse.json(
            { 
              success: false, 
              error: "Client is required before generating invoice. Please provide client name and email in the invoice form." 
            },
            { status: 400 }
          )
        }
        // If client_name is provided in body, we can proceed without client_id
      }
    }

    // Generate invoice number if not provided
    const invoiceNumber =
      body.invoice_number || `INV-${Date.now()}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`

    // Calculate due date if not provided (default 30 days from invoice date)
    const invoiceDate = body.invoice_date || new Date().toISOString().split("T")[0]
    // Accept both payment_terms and terms_of_payment from UI
    const paymentTerms = Number(body.terms_of_payment || body.payment_terms || 30) || 30 // Default 30 days
    const dueDate =
      body.due_date ||
      new Date(new Date(invoiceDate).getTime() + paymentTerms * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0]

    // Get location_id from estimate if available
    const estimateLocationId =
      estimateData?.pest_requests && Array.isArray(estimateData.pest_requests)
        ? estimateData.pest_requests[0]?.location_id
        : null

    // Get client_id if available, but allow NULL if client name is provided
    const clientId = body.client_id || estimateData?.client_id || null
    
    // If no client_id, ensure we at least have client name
    if (!clientId && (!body.client_name || !body.client_name.trim())) {
      return NextResponse.json(
        { success: false, error: "Client name is required for invoice creation when client ID is not available." },
        { status: 400 }
      )
    }

    const invoiceData: any = {
      invoice_number: invoiceNumber,
      invoice_date: invoiceDate,
      due_date: dueDate,
      client_id: clientId, // Can be NULL if client name is provided
      client_name: body.client_name || estimateData?.client_name || null, // Store client name directly
      location_id: body.location_id || estimateLocationId || userProfile.location_id, // Set location_id as direct column
      prepared_by: authUser.id, // Set prepared_by as direct column
      total_amount: body.total_amount || estimateData?.total_amount,
      subtotal: body.subtotal || estimateData?.subtotal || estimateData?.total_amount,
      discount_percentage: body.discount_percentage ?? estimateData?.discount_percentage ?? 0,
      discount_amount: body.discount_amount ?? estimateData?.discount_amount ?? 0,
      commission_percentage: body.commission_percentage ?? estimateData?.commission_percentage ?? 0,
      commission_amount: body.commission_amount ?? estimateData?.commission_amount ?? 0,
      status: body.status || "pending",
      payment_terms: paymentTerms,
      notes: body.notes || body.comments || "",
      estimate_id: body.estimate_id || null,
      created_by: authUser.id, // Track accounts staff who generated the invoice
    }

    // Persist line items (JSONB) and additional UI fields into extra JSONB
    // Use chemicals_used from estimate if line_items not provided
    if (Array.isArray(body.line_items) && body.line_items.length > 0) {
      // Transform frontend line items to database format
      invoiceData.line_items = body.line_items.map((item: any) => ({
        chemical_name: item.chemical || item.chemical_name || "",
        unit_cost: parseFloat(item.rate || item.unit_cost || "0"),
        quantity: parseFloat(item.quantity || "0"),
        unit: item.uom || item.unit || "",
        against: item.against || "",
        total_cost: parseFloat(item.quantity || "0") * parseFloat(item.rate || item.unit_cost || "0"),
        // Preserve any additional fields
        ...item
      }))
    } else if (estimateData?.chemicals_used && Array.isArray(estimateData.chemicals_used)) {
      invoiceData.line_items = estimateData.chemicals_used
    }

    invoiceData.extra = {
      ...(body.extra || {}),
      terms_of_payment: body.terms_of_payment ?? undefined,
      customer_number: body.customer_number ?? undefined,
      comments: body.comments ?? undefined,
      client_name: body.client_name ?? undefined,
      client_email: body.client_email ?? undefined,
      client_phone: body.client_phone ?? undefined,
      estimate_number: body.estimate_number ?? estimateData?.estimate_number ?? undefined,
      jcr_number: estimateData?.jcr_number ?? undefined,
      location_id: body.location_id || estimateLocationId || userProfile.location_id,
      prepared_by: authUser.id, // Store prepared_by in extra JSONB
      // Include discount and commission for reference
      discount_percentage: body.discount_percentage ?? estimateData?.discount_percentage ?? 0,
      discount_amount: body.discount_amount ?? estimateData?.discount_amount ?? 0,
      commission_percentage: body.commission_percentage ?? estimateData?.commission_percentage ?? 0,
      commission_amount: body.commission_amount ?? estimateData?.commission_amount ?? 0,
      // Source indicator: track if invoice was generated from estimate with JCR
      source: body.estimate_id && estimateData?.jcr_number ? "jcr_estimate" : "manual",
      generated_from_estimate: !!body.estimate_id
    }

  console.log("[Invoices API] Creating invoice with data:", {
      invoice_number: invoiceData.invoice_number,
      client_id: invoiceData.client_id,
      location_id: invoiceData.location_id,
      estimate_id: invoiceData.estimate_id,
      total_amount: invoiceData.total_amount
    })

    const { data, error } = await supabase.from("invoices").insert(invoiceData).select().single()

    if (error) {
      console.error("[Invoices API] Error creating invoice:", error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }
    
    console.log("[Invoices API] Invoice created successfully:", {
      id: data.id,
      invoice_number: data.invoice_number,
      client_id: data.client_id,
      location_id: data.location_id
    })

    // If estimate_id is provided, mark estimate as invoice_generated
    if (body.estimate_id) {
      await supabase
        .from("estimates_table")
        .update({ invoice_generated: true })
        .eq("id", body.estimate_id)
      
      // Update pest_request workflow status if estimate has a pest_request_id
      if (estimateData?.pest_request_id) {
        try {
          // Get user profile for name
          const { data: userProfileForWorkflow } = await supabase
            .from("user_profiles")
            .select("full_name")
            .eq("id", authUser.id)
            .single()
          
          const userName = userProfileForWorkflow?.full_name || "Accounts Staff"
          
          // Update pest_request status to invoice_generated
          await supabase
            .from("pest_requests")
            .update({ 
              status: "invoice_generated",
              updated_at: new Date().toISOString()
            })
            .eq("id", estimateData.pest_request_id)
          
          // Record workflow history
          await updateWorkflowStatus(
            estimateData.pest_request_id,
            "invoice_generated",
            authUser.id,
            userName,
            `Invoice ${invoiceNumber} generated from estimate ${estimateData.estimate_number}`
          )
          
          console.log("[Invoice API] Updated pest_request workflow status to invoice_generated")
        } catch (workflowError) {
          console.warn("[Invoice API] Workflow update failed (non-blocking):", workflowError)
        }
      }
    }

    return NextResponse.json({ success: true, data })
  } catch (error: any) {
    console.error("Error in invoice creation:", error)
    return NextResponse.json({ success: false, error: error.message || "Failed to create invoice" }, { status: 500 })
  }
}
