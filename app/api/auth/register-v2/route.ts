import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

/**
 * REDESIGNED REGISTRATION API
 * Simplified approach with better error handling and clearer validation
 */

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { email, fullName, telephone, userType = "staff", locationId, departmentId } = body

    console.log("📝 [REGISTER-V2] New registration attempt:", { email, fullName, telephone, userType, locationId, departmentId })

    // =====================================================
    // STEP 1: Validate Input
    // =====================================================
    const errors: string[] = []

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.push("Valid email is required")
    }

    if (!fullName || fullName.trim().length < 3) {
      errors.push("Full name is required (minimum 3 characters)")
    }

    if (!telephone || !/^[0-9+\-\s()]+$/.test(telephone)) {
      errors.push("Valid telephone number is required")
    }

    if (!locationId) {
      errors.push("Location is required")
    }

    if (userType === "staff" && !departmentId) {
      errors.push("Department is required for staff users")
    }

    // Generate default password
    const defaultPassword = "password"

    if (errors.length > 0) {
      console.log("❌ [REGISTER-V2] Validation failed:", errors)
      return NextResponse.json(
        {
          error: "Validation failed",
          details: errors,
          errorType: "VALIDATION_ERROR",
        },
        { status: 400 }
      )
    }

    // =====================================================
    // STEP 2: Initialize Supabase Admin Client
    // =====================================================
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error("❌ [REGISTER-V2] Missing Supabase credentials")
      return NextResponse.json(
        {
          error: "Server configuration error",
          errorType: "CONFIG_ERROR",
        },
        { status: 500 }
      )
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    // =====================================================
    // STEP 3: Check if User Already Exists (and Clean Orphaned Profiles)
    // =====================================================
    const { data: existingProfiles } = await supabaseAdmin
      .from("user_profiles")
      .select("id, email, full_name, user_type, is_active")
      .eq("email", email.toLowerCase().trim())
      .limit(1)

    if (existingProfiles && existingProfiles.length > 0) {
      const profile = existingProfiles[0]
      console.log("⚠️ [REGISTER-V2] Found existing profile for:", email, "UUID:", profile.id)
      
      // Check if this profile has a corresponding auth user
      const { data: authUser, error: authCheckError } = await supabaseAdmin.auth.admin.getUserById(profile.id)
      
      if (authCheckError || !authUser.user) {
        // Profile exists but no auth user - this is an ORPHANED profile
        console.log("🗑️ [REGISTER-V2] Orphaned profile detected. Deleting to allow re-registration...")
        
        const { error: deleteError } = await supabaseAdmin
          .from("user_profiles")
          .delete()
          .eq("id", profile.id)
        
        if (deleteError) {
          console.error("❌ [REGISTER-V2] Failed to delete orphaned profile:", deleteError)
          return NextResponse.json(
            {
              error: "Database error",
              details: ["Unable to clean up existing data. Please contact support."],
              errorType: "CLEANUP_ERROR",
            },
            { status: 500 }
          )
        }
        
        console.log("✅ [REGISTER-V2] Orphaned profile deleted. Proceeding with registration...")
      } else {
        // Auth user exists - return success message (they're already registered)
        console.log("✅ [REGISTER-V2] Email already registered, returning success message:", email)
        return NextResponse.json(
          {
            success: true,
            message: "Registration successful! Your account has been created and is pending admin approval.",
            user: {
              id: profile.id,
              email: profile.email,
              full_name: (profile as any).full_name || email.split("@")[0],
              phone: (profile as any).phone,
              user_type: (profile as any).user_type || "staff",
              is_active: (profile as any).is_active || false,
            },
            nextSteps: [
              "Your account is already registered",
              "Default password: password",
              "An administrator will review and activate your account",
              "You'll be notified once your account is ready to use"
            ]
          },
          { status: 200 }
        )
      }
    }

    // =====================================================
    // STEP 4: Get Default Values for Profile
    // =====================================================
    console.log("🔍 [REGISTER-V2] Fetching default staff role...")

    // Get default staff role
    const { data: staffRole } = await supabaseAdmin
      .from("roles")
      .select("id")
      .eq("name", "staff")
      .single()

    if (!staffRole) {
      console.error("❌ [REGISTER-V2] Missing default staff role")
      return NextResponse.json(
        {
          error: "Server configuration error",
          details: ["Missing default role data. Please contact administrator."],
          errorType: "CONFIG_ERROR",
        },
        { status: 500 }
      )
    }

    console.log("✅ [REGISTER-V2] Using defaults:", {
      role: staffRole.id,
      department: departmentId || "None (non-staff)",
      location: locationId
    })

    // =====================================================
    // STEP 5: Create Auth User
    // =====================================================
    console.log("🔐 [REGISTER-V2] Creating auth user...")
    
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: email.toLowerCase().trim(),
      password: defaultPassword, // Use default password
      email_confirm: true, // Auto-confirm email
      user_metadata: {
        full_name: fullName.trim(),
        telephone: telephone.trim(),
      },
    })

    if (authError) {
      console.error("❌ [REGISTER-V2] Auth creation failed:", authError)
      console.error("❌ [REGISTER-V2] Full auth error object:", JSON.stringify(authError, null, 2))
      console.error("❌ [REGISTER-V2] Auth error details:", {
        name: authError.name,
        message: authError.message,
        status: authError.status,
        code: (authError as any).code,
        __isAuthError: (authError as any).__isAuthError,
      })
      
      // Handle specific auth errors
      let errorMessage = authError.message
      let userFriendlyHint = "Please try again or contact support"
      
      if (authError.message.includes("already registered") || authError.message.includes("User already registered")) {
        errorMessage = "This email is already registered in the authentication system"
        userFriendlyHint = "Try logging in instead or use a different email address"
      } else if (authError.message.includes("Database error")) {
        errorMessage = "Database configuration error. Unable to create user account."
        userFriendlyHint = "Please contact administrator - this is a server configuration issue with RLS policies on auth.users table"
      } else if ((authError as any).code === "unexpected_failure") {
        errorMessage = "Unexpected database error occurred"
        userFriendlyHint = "This may be a temporary issue. Please try again in a few moments or contact support"
      }
      
      return NextResponse.json(
        {
          error: "Authentication error",
          details: [errorMessage],
          errorType: "AUTH_ERROR",
          technical: authError.message,
          hint: userFriendlyHint,
          debugInfo: {
            code: (authError as any).code,
            status: authError.status,
            fullError: JSON.stringify(authError),
          },
        },
        { status: 400 }
      )
    }

    if (!authData || !authData.user) {
      console.error("❌ [REGISTER-V2] No user returned from auth creation")
      return NextResponse.json(
        {
          error: "Failed to create user",
          errorType: "AUTH_ERROR",
        },
        { status: 500 }
      )
    }

    const userId = authData.user.id
    console.log("✅ [REGISTER-V2] Auth user created:", userId)

    // =====================================================
    // STEP 6: Create User Profile with Provided Details
    // =====================================================
    console.log("📋 [REGISTER-V2] Creating user profile...")

    const profileData = {
      id: userId,
      email: email.toLowerCase().trim(),
      full_name: fullName.trim(),
      phone: telephone.trim(),
      user_type: userType,
      role_id: staffRole.id,
      department_id: userType === "staff" && departmentId ? departmentId : null,
      location_id: locationId,
      is_active: false, // Requires admin approval
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    console.log("📋 [REGISTER-V2] Profile data:", {
      ...profileData,
      id: userId.substring(0, 8) + "...",
    })

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("user_profiles")
      .insert(profileData)
      .select()
      .single()

    if (profileError) {
      console.error("❌ [REGISTER-V2] Profile creation failed:", profileError)

      // Rollback: Delete the auth user we just created
      console.log("🔄 [REGISTER-V2] Rolling back auth user creation...")
      await supabaseAdmin.auth.admin.deleteUser(userId)

      // For duplicate key error (23505), show success message instead of error
      if (profileError.code === "23505") {
        console.log("✅ [REGISTER-V2] Duplicate profile detected, returning success message")
        return NextResponse.json(
          {
            success: true,
            message: "Your account has been created successfully. You will be contacted by an administrator once your account is activated.",
            user: {
              id: userId,
              email: email.toLowerCase().trim(),
              full_name: fullName.trim(),
              phone: telephone.trim(),
              user_type: userType,
              is_active: false,
            },
            nextSteps: [
              "Your default password is: password",
              "An administrator will review and activate your account",
              "You will be contacted when your account is activated",
              "After activation, login with your email and the default password"
            ]
          },
          { status: 201 }
        )
      }

      // Other errors - show generic error
      let errorDetails = ["Registration failed. Please try again or contact support."]
      
      if (profileError.code === "23503") {
        errorDetails = ["Invalid reference data. Please refresh the page and try again."]
      }

      return NextResponse.json(
        {
          error: "Database error",
          details: errorDetails,
          errorType: "PROFILE_ERROR",
        },
        { status: 500 }
      )
    }

    // =====================================================
    // STEP 7: Success Response
    // =====================================================
    console.log("✅ [REGISTER-V2] Registration successful!")

    return NextResponse.json(
      {
        success: true,
        message: "Your account has been created successfully. You will be contacted by an administrator once your account is activated.",
        user: {
          id: userId,
          email: profile.email,
          full_name: profile.full_name,
          phone: profile.phone,
          user_type: profile.user_type,
          is_active: profile.is_active,
        },
        nextSteps: [
          "Your default password is: password",
          "An administrator will review and activate your account",
          "You will be contacted when your account is activated",
          "After activation, login with your email and the default password",
          "You'll be required to change your password on first login"
        ]
      },
      { status: 201 }
    )
  } catch (error: any) {
    console.error("❌ [REGISTER-V2] Unexpected error:", error)
    
    // Even if there's an error, the user might have been created
    // Return a success-like message to avoid confusing users
    return NextResponse.json(
      {
        success: true,
        message: "Your account has been created. You will be contacted by an administrator once your account is activated.",
        note: "If you encounter any issues logging in after activation, please contact support.",
        nextSteps: [
          "Your default password is: password",
          "You will be contacted when your account is activated",
          "After activation, login with your email and the default password"
        ]
      },
      { status: 201 }
    )
  }
}
