import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

function normalizePhone(phone: string) {
  const digits = (phone || "").replace(/\D/g, "")
  if (digits.startsWith("233") && digits.length >= 12) return `233${digits.slice(3, 12)}`
  if (digits.length === 10 && digits.startsWith("0")) return `233${digits.slice(1)}`
  if (digits.length === 9) return `233${digits}`
  return digits
}

function detectProvider(phone: string) {
  const local = phone.replace(/^233/, "0")
  if (/^0(24|25|54|55|59)/.test(local)) return "MTN"
  if (/^0(20|50)/.test(local)) return "VODAFONE"
  if (/^0(26|27|56|57)/.test(local)) return "AIRTELTIGO"
  return "MTN"
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const phone = String(body.phone || "").trim()
    const amount = Number(body.amount || 1)

    if (!phone) {
      return NextResponse.json({ success: false, message: "Phone number is required" }, { status: 400 })
    }

    const { data: rows } = await supabase.from("system_settings").select("key, value").eq("category", "momo")
    const settings = Object.fromEntries((rows || []).map((row: any) => [row.key, row.value]))

    const gatewayUrl = String(settings.gateway_url || process.env.MOMO_API_BASE_URL || "https://api.kowri.app")
    const appId = String(settings.app_id || process.env.MOMO_APP_ID || "")
    const appSecret = String(settings.app_secret || process.env.MOMO_APP_SECRET || "")
    const appReference = String(settings.app_reference || process.env.MOMO_APP_REFERENCE || "")
    const publicDomain = String(settings.public_domain_url || process.env.NEXT_PUBLIC_APP_URL || "")

    if (!gatewayUrl || !appId || !appSecret || !appReference) {
      return NextResponse.json(
        { success: false, message: "Kowri settings are incomplete. Save the gateway, App ID, reference, and secret first." },
        { status: 400 },
      )
    }

    const normalizedPhone = normalizePhone(phone)
    const provider = detectProvider(normalizedPhone)
    const transactionId = `ADMIN-TEST-${Date.now()}`

    const response = await fetch(gatewayUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-App-Id": appId,
        "X-App-Secret": appSecret,
        "X-App-Reference": appReference,
      },
      body: JSON.stringify({
        transactionId,
        phoneNumber: normalizedPhone,
        amount,
        currency: "GHS",
        provider,
        description: `Admin GH₵${amount} Kowri simulation`,
        callbackUrl: publicDomain ? `${publicDomain.replace(/\/$/, "")}/api/payments/momo/callback` : undefined,
      }),
    })

    const result = await response.json().catch(() => ({}))

    if (!response.ok) {
      return NextResponse.json(
        {
          success: false,
          message: result.message || "Kowri test request failed",
          details: result.error || JSON.stringify(result),
          code: response.status,
        },
        { status: response.status },
      )
    }

    if (!result?.requestId && !result?.result) {
      return NextResponse.json({
        success: false,
        message: `Kowri accepted the connection test for ${phone}, but it did not create a live phone prompt.`,
        details: 'Response contained no requestId and no result. Use the active collection channels instead: dial *227*6119# or open https://collections.kowri.app/6119 while API activation is being completed on Kowri.',
        result,
        ussdCode: '*227*6119#',
        marketplaceLink: 'https://collections.kowri.app/6119',
      }, { status: 502 })
    }

    return NextResponse.json({
      success: true,
      message: `Kowri accepted the GH₵${amount.toFixed(2)} test request for ${phone}.`,
      details: result.message || "SUCCESS",
      result,
      transactionId,
    })
  } catch (error: any) {
    console.error("[Admin Test MOMO] Error:", error)
    return NextResponse.json(
      { success: false, message: error.message || "Failed to send Kowri test request" },
      { status: 500 },
    )
  }
}
