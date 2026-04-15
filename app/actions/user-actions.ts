"use server"

import { getSupabaseAdminClient } from "@/lib/supabase/server"
import { getAccountActivationEmailHTML, sendEmail } from "@/lib/email-service"
import { revalidatePath } from "next/cache"

type CreateUserPayload = {
  email: string
  password: string
  firstName: string
  lastName: string
  phoneNumber?: string
  employeeId?: string
  userType: string
  workflowRole?: string
  location?: string
  department?: string
  rank?: string
  hodId?: string
  permissions: {
    canApproveRequests: boolean
    canProcessRequests: boolean
    canInvoice: boolean
    canAdmin: boolean
  }
}

const parseNullableInt = (value?: string | null): number | null => {
  if (!value) {
    return null
  }

  const parsed = Number.parseInt(value, 10)
  return Number.isNaN(parsed) ? null : parsed
}

export async function createUserWithAuth(userData: CreateUserPayload) {
  try {
    console.log("[v0] Starting user creation for:", userData.email)
    const supabase = getSupabaseAdminClient()

    // Step 1: Create auth user using admin API
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: userData.email,
      password: userData.password,
      email_confirm: true, // Auto-confirm email
    })

    if (authError) {
      console.error("[v0] Auth user creation error:", JSON.stringify(authError, null, 2))
      const errorMessage = authError.message || "Authentication system error"
      const errorHint = authError.status === 422 ? " (Email may already be in use)" : ""
      return { success: false, error: `${errorMessage}${errorHint}` }
    }

    if (!authData.user) {
      return { success: false, error: "Failed to create auth user" }
    }

    console.log("[v0] Auth user created:", authData.user.id)

    const requestedRoleId = parseNullableInt(userData.workflowRole)
    let roleId: number | null = null
    let roleName: string | null = null

    if (requestedRoleId !== null) {
      roleId = requestedRoleId
      
      // Also fetch the role name to determine user_type
      const { data: roleData, error: roleError } = await supabase
        .from("roles")
        .select("name")
        .eq("id", roleId)
        .single()

      if (roleError) {
        console.error("[v0] Role lookup error:", roleError)
        // Continue with roleId but without roleName
      } else {
        roleName = roleData?.name
        console.log("[v0] Found role_id:", roleId, "role name:", roleName)
      }
    } else {
      // No role provided - assign default 'staff' role
      console.log("[v0] No role provided, will use default staff role")
      const { data: defaultRole, error: defaultRoleError } = await supabase
        .from("roles")
        .select("id, name")
        .eq("name", "staff")
        .single()
      
      if (defaultRoleError) {
        console.error("[v0] Default role lookup error:", defaultRoleError)
        // Continue without default role
      } else if (defaultRole) {
        roleId = defaultRole.id
        roleName = defaultRole.name
        console.log("[v0] Using default staff role:", roleId)
      }
    }

    const requestedLocationId = parseNullableInt(userData.location)
    let locationId: number | null = null

    if (requestedLocationId !== null) {
      const { data: locationData, error: locError } = await supabase
        .from("locations")
        .select("id")
        .eq("id", requestedLocationId)
        .single()

      if (locError) {
        console.error("[v0] Location lookup error:", locError)
        locationId = requestedLocationId
      } else {
        locationId = locationData?.id ?? requestedLocationId
        console.log("[v0] Found location_id:", locationId)
      }
    } else {
      // No location provided - use first head office
      console.log("[v0] No location provided, will use default head office")
      const { data: defaultLocation, error: defaultLocError } = await supabase
        .from("locations")
        .select("id")
        .eq("type", "head_office")
        .limit(1)
        .single()
      
      if (defaultLocError) {
        console.error("[v0] Default location lookup error:", defaultLocError)
        // Continue without default location
      } else if (defaultLocation) {
        locationId = defaultLocation.id
        console.log("[v0] Using default location:", locationId)
      }
    }

    const requestedDepartmentId = parseNullableInt(userData.department)
    let departmentId: number | null = null

    if (requestedDepartmentId !== null) {
      const { data: deptData, error: deptError } = await supabase
        .from("departments")
        .select("id")
        .eq("id", requestedDepartmentId)
        .single()

      if (deptError) {
        console.error("[v0] Department lookup error:", deptError)
        departmentId = requestedDepartmentId
      } else {
        departmentId = deptData?.id ?? requestedDepartmentId
        console.log("[v0] Found department_id:", departmentId)
      }
    } else {
      // No department provided - use Administration as default
      console.log("[v0] No department provided, will use default Administration")
      const { data: defaultDept, error: defaultDeptError } = await supabase
        .from("departments")
        .select("id")
        .eq("name", "Administration")
        .limit(1)
        .single()
      
      if (defaultDeptError) {
        console.error("[v0] Default department lookup error:", defaultDeptError)
        // Continue without default department
      } else if (defaultDept) {
        departmentId = defaultDept.id
        console.log("[v0] Using default department:", departmentId)
      }
    }

    const baseProfileData = {
      email: userData.email,
      full_name: `${userData.firstName} ${userData.lastName}`.trim(),
      phone: userData.phoneNumber || null,
      staff_number: userData.employeeId || null,
      user_type: roleName === "non-staff" ? "non-staff" : userData.userType || "staff",
      role_id: roleId,
      location_id: locationId,
      department_id: departmentId,
      rank: userData.rank || null,
      head_of_department_id: userData.hodId || null,
      updated_at: new Date().toISOString(),
    }

    console.log("[v0] Preparing profile payload:", JSON.stringify(baseProfileData, null, 2))

    const { data: existingProfile, error: existingProfileError } = await supabase
      .from("user_profiles")
      .select("id, is_active")
      .eq("id", authData.user.id)
      .maybeSingle()

    if (existingProfileError) {
      console.error("[v0] Error checking for existing profile:", existingProfileError)
    }

    let profileId = authData.user.id

    if (existingProfile) {
      console.log("[v0] Profile already exists for auth user. Updating instead of inserting.")

      const profileUpdatePayload = {
        ...baseProfileData,
        is_active: existingProfile.is_active ?? false,
      }

      const { error: profileUpdateError } = await supabase
        .from("user_profiles")
        .update(profileUpdatePayload)
        .eq("id", authData.user.id)

      if (profileUpdateError) {
        console.error("[v0] Profile update error:", JSON.stringify(profileUpdateError, null, 2))
        console.error("[v0] Update payload:", JSON.stringify(profileUpdatePayload, null, 2))
        await supabase.auth.admin.deleteUser(authData.user.id)
        
        const errorDetails = profileUpdateError.message || "Unknown database error"
        const errorHint = profileUpdateError.hint ? ` (${profileUpdateError.hint})` : ""
        const errorCode = profileUpdateError.code ? ` [${profileUpdateError.code}]` : ""
        
        return { 
          success: false, 
          error: `Profile update failed: ${errorDetails}${errorCode}${errorHint}` 
        }
      }
    } else {
      const profileInsertData = {
        ...baseProfileData,
        id: authData.user.id,
        is_active: false,
        created_at: new Date().toISOString(),
      }

      const { data: insertedProfile, error: profileInsertError } = await supabase
        .from("user_profiles")
        .insert(profileInsertData)
        .select("id")
        .single()

      if (profileInsertError) {
        console.error("[v0] Profile creation error:", JSON.stringify(profileInsertError, null, 2))
        console.error("[v0] Profile data attempted:", JSON.stringify(profileInsertData, null, 2))
        await supabase.auth.admin.deleteUser(authData.user.id)
        
        const errorDetails = profileInsertError.message || "Unknown database error"
        const errorHint = profileInsertError.hint ? ` (${profileInsertError.hint})` : ""
        const errorCode = profileInsertError.code ? ` [${profileInsertError.code}]` : ""
        
        return { 
          success: false, 
          error: `Profile creation failed: ${errorDetails}${errorCode}${errorHint}` 
        }
      }

      if (!insertedProfile || !insertedProfile.id) {
        console.error("[v0] Profile insert returned no data:", insertedProfile)
        await supabase.auth.admin.deleteUser(authData.user.id)
        return { 
          success: false, 
          error: "Profile was not created - no ID returned from database" 
        }
      }

      profileId = insertedProfile.id
      console.log("[v0] User profile inserted successfully:", profileId)
    }

    console.log("[v0] User creation completed successfully")
    console.log("[v0] Auth ID:", authData.user.id)
    console.log("[v0] Profile ID:", profileId)

    // Revalidate the users page
    try {
      revalidatePath("/dashboard/admin/users")
      console.log("[v0] Cache revalidated successfully")
    } catch (revalidateError: any) {
      console.error("[v0] Cache revalidation failed (non-critical):", revalidateError.message)
    }

    // Return a simple, serializable response
    return {
      success: true,
      data: {
        authId: authData.user.id,
        profileId: profileId,
      },
    }
  } catch (error: any) {
    console.error("[v0] User creation error (caught in catch block):", error)
    console.error("[v0] Error stack:", error.stack)
    
    // Return a clean error response
    return { 
      success: false, 
      error: error.message || error.toString() || "Failed to create user" 
    }
  }
}

export async function updateUserProfile(
  userId: string,
  updates: {
    firstName?: string
    lastName?: string
    phoneNumber?: string
    employeeId?: string
    location?: string
    department?: string
    rank?: string
    role?: string
    isActive?: boolean
  },
) {
  try {
    console.log("[v0] Updating user profile:", userId)
    const supabase = getSupabaseAdminClient()
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
    const supportEmail = process.env.SUPPORT_EMAIL || process.env.NEXT_PUBLIC_SUPPORT_EMAIL || undefined

    const sendActivationNotification = async (email?: string | null, fullName?: string | null) => {
      if (!email) {
        return
      }

      const activationHtml = getAccountActivationEmailHTML({
        fullName: fullName || undefined,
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

    const updateData: any = {}

    if (updates.firstName || updates.lastName) {
      const { data: currentUser } = await supabase.from("user_profiles").select("full_name").eq("id", userId).single()

      const currentName = currentUser?.full_name || ""
      const [currentFirst, ...currentLastParts] = currentName.split(" ")
      const currentLast = currentLastParts.join(" ")

      const firstName = updates.firstName || currentFirst
      const lastName = updates.lastName || currentLast
      updateData.full_name = `${firstName} ${lastName}`
    }

    if (updates.phoneNumber !== undefined) updateData.phone = updates.phoneNumber
    if (updates.employeeId !== undefined) updateData.staff_number = updates.employeeId
    if (updates.rank !== undefined) updateData.rank = updates.rank
    if (updates.isActive !== undefined) updateData.is_active = updates.isActive

    if (updates.role) {
      const { data: roleData } = await supabase.from("roles").select("id").eq("name", updates.role).single()
      if (roleData) updateData.role_id = roleData.id
    }

    if (updates.location) {
      updateData.location_id = Number.parseInt(updates.location)
    }
    if (updates.department) {
      updateData.department_id = Number.parseInt(updates.department)
    }

    console.log("[v0] Updating with data:", updateData)

    // Fetch current profile state to detect activation
    const { data: currentProfile } = await supabase
      .from("user_profiles")
      .select("id, email, is_active, full_name")
      .eq("id", userId)
      .single()

    // Check if activation is happening (false -> true)
    const isBeingActivated = currentProfile?.is_active === false && updates.isActive === true

    let activationEmailPayload: { email?: string | null; fullName?: string | null } | null = null

    if (isBeingActivated && currentProfile) {
      console.log("[v0] User activation detected for:", currentProfile.email)
      activationEmailPayload = {
        email: currentProfile.email,
        fullName: updateData.full_name || currentProfile.full_name,
      }

      // Check if auth user already exists
      const { data: authUser, error: authCheckError } = await supabase.auth.admin.getUserById(userId)

      if (authCheckError || !authUser?.user) {
        console.log("[v0] Auth user not found, creating auth credentials for:", currentProfile.email)

        // Generate a temporary password
        const tempPassword = `Temp${Math.random().toString(36).slice(-8)}@${Date.now()}`

        // Create auth user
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
          return { success: false, error: "Failed to create authentication credentials" }
        }

        console.log("[v0] Auth user created successfully:", newAuthUser.user.email)

        // Send password reset email
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(currentProfile.email, {
          redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/auth/callback?type=recovery`,
        })

        if (resetError) {
          console.error("[v0] Failed to send password reset email:", resetError)
        } else {
          console.log("[v0] Password reset email sent to:", currentProfile.email)
        }
      } else {
        console.log("[v0] Auth user already exists for:", currentProfile.email)

        if (!authUser.user.email_confirmed_at) {
          console.log("[v0] Forcing email confirmation for existing auth user:", currentProfile.email)
          const { error: confirmError } = await supabase.auth.admin.updateUserById(userId, {
            email_confirm: true,
          })

          if (confirmError) {
            console.error("[v0] Failed to confirm email for user:", confirmError)
          }
        }
      }
    }

    const { error } = await supabase.from("user_profiles").update(updateData).eq("id", userId)

    if (error) {
      console.error("[v0] Update error:", error)
      return { success: false, error: error.message }
    }

    console.log("[v0] User profile updated successfully")

    if (activationEmailPayload) {
      await sendActivationNotification(activationEmailPayload.email, activationEmailPayload.fullName)
    }

    revalidatePath("/dashboard/admin/users")
    return { success: true }
  } catch (error: any) {
    console.error("[v0] Update error:", error)
    return { success: false, error: error.message || "Failed to update user" }
  }
}

export async function deactivateUser(userId: string) {
  try {
    const supabase = getSupabaseAdminClient()

    const { error } = await supabase.from("user_profiles").update({ is_active: false }).eq("id", userId)

    if (error) {
      return { success: false, error: error.message }
    }

    revalidatePath("/dashboard/admin/users")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to deactivate user" }
  }
}
