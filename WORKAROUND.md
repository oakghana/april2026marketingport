# Auth Trigger Workaround

## Problem
Supabase auth.users trigger is failing with XX000 database termination errors, preventing user registration.

## Solution
Two-step manual user creation that bypasses the broken trigger:

### 1. Test the Workaround
\`\`\`bash
node scripts/test-auth-workaround.js
\`\`\`

### 2. Implementation

#### For API Routes (recommended)
\`\`\`javascript
// In your API route (e.g., pages/api/auth/register.js or app/api/auth/register/route.js)
import { createClient } from '@supabase/supabase-js'

export async function POST(request) {
  try {
    const userData = await request.json()
    
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    )

    // Step 1: Create auth user (bypassing trigger)
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: userData.email,
      password: userData.password,
      email_confirm: true,
      user_metadata: { bypass_trigger: true }
    })

    if (authError) {
      throw new Error(`Auth creation failed: ${authError.message}`)
    }

    // Step 2: Create profile manually
    const { data: profileData, error: profileError } = await supabaseAdmin.rpc('manual_create_user_profile', {
      p_user_id: authData.user.id,
      p_email: userData.email,
      p_full_name: userData.full_name,
      p_user_type: 'staff'
    })

    if (profileError) {
      // Clean up auth user if profile creation fails
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id)
      throw new Error(`Profile creation failed: ${profileError.message}`)
    }

    return Response.json({ 
      success: true, 
      message: 'User created successfully',
      user_id: authData.user.id 
    })
    
  } catch (error) {
    return Response.json({ 
      success: false, 
      error: error.message 
    }, { status: 500 })
  }
}
\`\`\`

#### For Client-Side (if needed)
\`\`\`javascript
// In your registration form component
async function handleRegistration(userData) {
  try {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    })
    
    const result = await response.json()
    
    if (result.success) {
      // Show success message
      alert('Registration successful! Please wait for admin approval.')
    } else {
      // Show error message
      alert(`Registration failed: ${result.error}`)
    }
  } catch (error) {
    alert(`Registration failed: ${error.message}`)
  }
}
\`\`\`

### 3. When to Remove This Workaround
Remove this workaround and return to normal Supabase auth once:
1. Supabase support fixes the database termination issue
2. The auth.users trigger starts working normally again
3. Test with `supabase.auth.admin.createUser()` succeeds without manual profile creation

### 4. Testing
The workaround creates users that:
- ✅ Have valid auth.users entries
- ✅ Have properly linked user_profiles entries  
- ✅ Can log in normally
- ✅ Work with existing RLS policies
- ⚠️ Start as `is_active: false` (require admin approval)
