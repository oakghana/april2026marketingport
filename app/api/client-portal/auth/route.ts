import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdminClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  try {
    const supabase = getSupabaseAdminClient()
    const body = await request.json()
    const { email, access_code } = body

    if (!email) {
      return NextResponse.json(
        { success: false, error: 'Email is required' },
        { status: 400 }
      )
    }

    // Check if the client has portal access
    const { data: clientAccess, error: accessError } = await supabase
      .from('client_portal_access')
      .select('*')
      .eq('client_email', email.toLowerCase())
      .eq('is_active', true)
      .single()

    if (accessError || !clientAccess) {
      // Check if the email exists in any notifications (auto-create access)
      const { data: notification, error: notificationError } = await supabase
        .from('client_notifications')
        .select('client_email, client_name')
        .eq('client_email', email.toLowerCase())
        .limit(1)
        .single()

      if (notificationError || !notification) {
        return NextResponse.json(
          { success: false, error: 'No documents found for this email address' },
          { status: 404 }
        )
      }

      // Auto-create portal access
      const { data: newAccess, error: createError } = await supabase
        .from('client_portal_access')
        .insert({
          client_email: email.toLowerCase(),
          client_name: notification.client_name,
          is_active: true
        })
        .select()
        .single()

      if (createError) {
        return NextResponse.json(
          { success: false, error: 'Failed to create portal access' },
          { status: 500 }
        )
      }

      // Update login count and last login
      await supabase
        .from('client_portal_access')
        .update({
          last_login: new Date().toISOString(),
          login_count: 1
        })
        .eq('id', newAccess.id)

      return NextResponse.json({
        success: true,
        data: {
          client_email: newAccess.client_email,
          client_name: newAccess.client_name,
          business_name: newAccess.business_name
        }
      })
    }

    // Update login statistics
    await supabase
      .from('client_portal_access')
      .update({
        last_login: new Date().toISOString(),
        login_count: (clientAccess.login_count || 0) + 1
      })
      .eq('id', clientAccess.id)

    return NextResponse.json({
      success: true,
      data: {
        client_email: clientAccess.client_email,
        client_name: clientAccess.client_name,
        business_name: clientAccess.business_name
      }
    })

  } catch (error: any) {
    console.error('Client portal authentication error:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Authentication failed' },
      { status: 500 }
    )
  }
}
