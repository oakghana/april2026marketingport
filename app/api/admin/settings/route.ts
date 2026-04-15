import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export async function GET() {
  try {
    const { data, error } = await supabase.from("system_settings").select("*").order("key")

    if (error) throw error

    const settings: Record<string, Record<string, any>> = {
      smtp: {},
      twilio: {},
      momo: {},
      general: {},
    }

    data?.forEach((item) => {
      const category: string = item.category || "general"
      if (!settings[category]) {
        settings[category] = {}
      }
      settings[category][item.key] = item.value
    })

    const publicDomain = settings.momo.public_domain_url || process.env.NEXT_PUBLIC_APP_URL || ""
    settings.momo = {
      provider_name: settings.momo.provider_name || process.env.NEXT_PUBLIC_MOMO_PROVIDER_NAME || "QCC Mobile Money",
      gateway_url: settings.momo.gateway_url || process.env.MOMO_API_BASE_URL || "https://api.kowri.app",
      app_type: settings.momo.app_type || "API App",
      app_id: settings.momo.app_id || process.env.MOMO_APP_ID || "",
      app_reference: settings.momo.app_reference || process.env.MOMO_APP_REFERENCE || "info@qccgh.com",
      username: settings.momo.username || process.env.MOMO_APP_REFERENCE || "info@qccgh.com",
      app_secret: settings.momo.app_secret || process.env.MOMO_APP_SECRET || "Password0",
      public_domain_url: publicDomain,
      callback_url: settings.momo.callback_url || (publicDomain ? `${publicDomain.replace(/\/$/, "")}/api/payments/momo/callback` : ""),
      login_url: settings.momo.login_url || "https://biz.kowri.app/app",
      ussd_code: settings.momo.ussd_code || "*227*6119#",
      marketplace_link: settings.momo.marketplace_link || "https://collections.kowri.app/6119",
    }

    return NextResponse.json({ settings })
  } catch (error) {
    console.error("[v0] Error fetching settings:", error)
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { category, settings } = body

    if (!category || !settings) {
      return NextResponse.json({ error: "Category and settings are required" }, { status: 400 })
    }

    // Upsert each setting
    const promises = Object.entries(settings).map(([key, value]) =>
      supabase.from("system_settings").upsert(
        {
          key,
          value: value as string,
          category,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "key",
        },
      ),
    )

    await Promise.all(promises)

    return NextResponse.json({ success: true, message: "Settings saved successfully" })
  } catch (error) {
    console.error("[v0] Error saving settings:", error)
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 })
  }
}
