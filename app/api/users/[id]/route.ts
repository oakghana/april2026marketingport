import { type NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
import { getAccountActivationEmailHTML, sendEmail } from "@/lib/email-service"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = getSupabaseAdminClient()

    console.log("[v0] GET /api/users/[id] - Fetching user:", id)

    const { data: user, error } = await supabase
      .from("user_profiles")
      .select(`
        *,
        role:roles(*),
        department:departments!department_id(*),
        location:locations!location_id(*)
      `)
      .eq("id", id)
      .single()

    if (error) {
      console.error("[v0] Error fetching user:", {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint
      })
      return NextResponse.json({ 
        error: error.message || "Failed to fetch user",
        details: error.details,
        code: error.code,
        hint: error.hint
      }, { status: 500 })
    }

    console.log("[v0] User fetched successfully:", { 
      id: user.id, 
      email: user.email,
      role_id: user.role_id,
      department_id: user.department_id,
      location_id: user.location_id
    })

    return NextResponse.json({ user })
  } catch (error: any) {
    console.error("[v0] Error fetching user:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = getSupabaseAdminClient()
    const body = await request.json()

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
    const supportEmail = process.env.SUPPORT_EMAIL || process.env.NEXT_PUBLIC_SUPPORT_EMAIL || undefined

    const sendActivationNotification = async (email: string, fullName?: string) => {
      const activationHtml = getAccountActivationEmailHTML({
        fullName,
        loginUrl: siteUrl,
        supportEmail,
      })

      const emailSent = await sendEmail({
        to: email,
        subject: "Your QCC account is now active",
        html: activationHtml,
      })

      if (emailSent) {
        console.log("[v0] Activation email sent to:", email)
      } else {
        console.error("[v0] Failed to send activation email to:", email)
      }
    }

    console.log("[v0] Updating user with data:", body)

    // Fetch current profile state to detect activation
    const { data: currentProfile, error: fetchError } = await supabase
      .from("user_profiles")
      .select("id, email, is_active, full_name")
      .eq("id", id)
      .single()

    if (fetchError || !currentProfile) {
      console.error("[v0] Error fetching current profile:", fetchError)
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Build update data object with only provided fields
    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    // Only include fields that are actually provided in the request
    if (body.full_name !== undefined) updateData.full_name = body.full_name
    if (body.phone !== undefined) updateData.phone = body.phone
    if (body.staff_number !== undefined) updateData.staff_number = body.staff_number
    if (body.department_id !== undefined) {
      updateData.department_id = body.department_id ? Number.parseInt(body.department_id) : null
    }
    if (body.location_id !== undefined) {
      updateData.location_id = body.location_id ? Number.parseInt(body.location_id) : null
    }
    if (body.rank !== undefined) updateData.rank = body.rank || null
    if (body.role_id !== undefined) {
      updateData.role_id = body.role_id ? Number.parseInt(body.role_id) : null
    }
    if (body.is_active !== undefined) updateData.is_active = body.is_active

    // Check if activation is happening (false -> true)
    const isBeingActivated = currentProfile.is_active === false && body.is_active === true

    if (isBeingActivated) {
      console.log("[v0] User activation detected for:", currentProfile.email)

      // Check if auth user already exists
      const { data: authUser, error: authCheckError } = await supabase.auth.admin.getUserById(id)

      if (authCheckError || !authUser?.user) {
        console.log("[v0] Auth user not found, creating auth credentials for:", currentProfile.email)

        // Step 1: Delete the current profile (we'll recreate it with matching UUID)
        console.log("[v0] Backing up profile data...")
        const profileBackup = { ...currentProfile, ...updateData }
        
        console.log("[v0] Deleting old profile to avoid UUID mismatch...")
        const { error: deleteError } = await supabase
          .from("user_profiles")
          .delete()
          .eq("id", id)
        
        if (deleteError) {
          console.error("[v0] Failed to delete old profile:", deleteError)
          return NextResponse.json(
            {
              error: "Failed to prepare account for activation",
              details: deleteError.message,
            },
            { status: 500 }
          )
        }

        // Step 2: Generate a temporary password
        const tempPassword = `Temp${Math.random().toString(36).slice(-8)}@${Date.now()}`

        // Step 3: Create auth user (this will auto-create profile via trigger with matching UUID)
        console.log("[v0] Creating auth user...")
        const { data: newAuthUser, error: authCreateError } = await supabase.auth.admin.createUser({
          email: currentProfile.email,
          password: tempPassword,
          email_confirm: true,
          user_metadata: {
            full_name: currentProfile.full_name,
          },
        })

        if (authCreateError) {
          console.error("[v0] Failed to create auth user:", authCreateError)
          
          // Try to restore the old profile
          console.log("[v0] Attempting to restore old profile...")
          await supabase.from("user_profiles").insert({ ...profileBackup, id })
          
          return NextResponse.json(
            {
              error: "Failed to create authentication credentials",
              details: authCreateError.message,
              hint: "Profile has been restored. Please contact support.",
            },
            { status: 500 }
          )
        }

        const newAuthUserId = newAuthUser.user.id
        console.log("[v0] Auth user created with UUID:", newAuthUserId)

        // Step 4: Update the newly created profile with the backed up data
        console.log("[v0] Updating new profile with backed up data...")
        const { error: updateNewProfileError } = await supabase
          .from("user_profiles")
          .update({
            full_name: profileBackup.full_name,
            phone: profileBackup.phone,
            user_type: profileBackup.user_type,
            role_id: profileBackup.role_id,
            department_id: profileBackup.department_id,
            location_id: profileBackup.location_id,
            is_active: true, // Activate the account
            staff_number: profileBackup.staff_number,
            rank: profileBackup.rank,
          })
          .eq("id", newAuthUserId)

        if (updateNewProfileError) {
          console.error("[v0] Failed to update new profile:", updateNewProfileError)
        }

        // Step 5: Send password reset email
        console.log("[v0] Sending password reset email...")
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(currentProfile.email, {
          redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/auth/callback?type=recovery`,
        })

        if (resetError) {
          console.error("[v0] Failed to send password reset email:", resetError)
        } else {
          console.log("[v0] Password reset email sent successfully")
        }

        console.log("[v0] ✅ Account activated successfully with auth credentials")

        await sendActivationNotification(profileBackup.email, profileBackup.full_name)
        
        // Return success with the new UUID
        return NextResponse.json({ 
          user: { 
            ...profileBackup, 
            id: newAuthUserId,
            is_active: true 
          },
          message: "User activated successfully. Password reset email sent."
        })
      } else {
        console.log("[v0] Auth user already exists for:", currentProfile.email)

        if (!authUser.user.email_confirmed_at) {
          console.log("[v0] Forcing email confirmation for existing auth user:", currentProfile.email)
          const { error: confirmError } = await supabase.auth.admin.updateUserById(id, {
            email_confirm: true,
          })

          if (confirmError) {
            console.error("[v0] Failed to confirm email for user:", confirmError)
          }
        }
      }
    }

    const { data: user, error } = await supabase
      .from("user_profiles")
      .update(updateData)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("[v0] Error updating user:", error)
      throw error
    }

    console.log("[v0] User updated successfully:", user)

    if (isBeingActivated) {
      await sendActivationNotification(user.email, user.full_name)
    }

    return NextResponse.json({ user })
  } catch (error: any) {
    console.error("[v0] Error updating user:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const supabase = getSupabaseAdminClient()

    console.log("[v0] Deleting user:", id)

    const dependencyChecks: Array<{
      table: string
      label: string
      columns: string[]
    }> = [
      { table: "pest_requests", label: "pest requests", columns: ["requested_by", "assigned_to", "claimed_by"] },
      { table: "meeting_requests", label: "meeting requests", columns: ["requested_by", "assigned_to", "hod_id", "claimed_by"] },
      { table: "card_requests", label: "card requests", columns: ["requested_by", "marketing_completed_by", "hod_id", "marketing_reviewed_by"] },
      { table: "flight_requests", label: "flight requests", columns: ["requested_by"] },
      { table: "hotel_requests", label: "hotel requests", columns: ["requested_by"] },
      { table: "protocol_requests", label: "protocol requests", columns: ["requester_id", "approved_by"] },
      { table: "marketing_team_assignments", label: "marketing assignments", columns: ["assigned_to", "assigned_by"] },
      { table: "marketing_task_updates", label: "marketing task updates", columns: ["updated_by"] },
      { table: "estimates_table", label: "estimates", columns: ["prepared_by", "approved_by", "generated_by", "ho_marketing_approved_by"] },
      { table: "estimate_approvals", label: "estimate approvals", columns: ["approver_id", "reviewer_id"] },
      { table: "invoices", label: "invoices", columns: ["prepared_by"] },
      { table: "payments", label: "payments", columns: ["received_by"] },
      { table: "notifications", label: "notifications", columns: ["user_id"] },
      { table: "audit_logs", label: "audit logs", columns: ["user_id"] },
      { table: "feedback_assignments", label: "feedback assignments", columns: ["assigned_to", "assigned_by"] },
    ]

    const blockingDependencies: Array<{ label: string; count: number }> = []

    for (const check of dependencyChecks) {
      const validColumns = check.columns.filter(Boolean)
      const filters = validColumns
        .map((column) => `${column}.eq.${id}`)
        .join(",")

      if (!filters) {
        continue
      }

      const query = supabase
        .from(check.table)
        .select("id", { head: true, count: "exact" })

      const { count, error } = await (filters.includes(",")
        ? query.or(filters)
        : query.eq(validColumns[0], id))

      if (error) {
        console.warn(`[v0] Skipping dependency check for ${check.table}:`, error.message)
        continue
      }

      if ((count ?? 0) > 0) {
        blockingDependencies.push({ label: check.label, count: count ?? 0 })
      }
    }

    if (blockingDependencies.length) {
      return NextResponse.json(
        {
          error: "User cannot be deleted while linked records exist.",
          blocking: blockingDependencies,
          hint: "Reassign or archive the related records, or deactivate this user instead.",
        },
        { status: 409 }
      )
    }

    // Check if user exists in user_profiles first
    const { data: profile, error: profileCheckError } = await supabase
      .from("user_profiles")
      .select("id")
      .eq("id", id)
      .single()

    if (profileCheckError || !profile) {
      console.error("[v0] User not found in user_profiles:", profileCheckError)
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Delete from auth.users (this will cascade to user_profiles due to FK)
    const { error: authError } = await supabase.auth.admin.deleteUser(id)

    if (authError) {
      console.error("[v0] Error deleting auth user:", authError)
      
      // If user doesn't exist in auth, try deleting from user_profiles directly
      if (authError.message?.includes("not found")) {
        const { error: profileDeleteError } = await supabase
          .from("user_profiles")
          .delete()
          .eq("id", id)

        if (profileDeleteError) {
          throw profileDeleteError
        }
      } else {
        throw authError
      }
    }

    console.log("[v0] User deleted successfully")

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("[v0] Error deleting user:", error)
    return NextResponse.json({ error: error.message || "Failed to delete user" }, { status: 500 })
  }
}
