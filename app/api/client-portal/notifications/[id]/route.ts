import { type NextRequest, NextResponse } from "next/server"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const supabase = getSupabaseAdminClient()
    const { id: notificationId } = await params
    const { searchParams } = new URL(request.url)
    const clientEmail = searchParams.get("client_email")

    if (!clientEmail) {
      return NextResponse.json({ success: false, error: "client_email parameter is required" }, { status: 400 })
    }

    // Get notification details
    const { data: notification, error: notificationError } = await supabase
      .from("client_notifications")
      .select("*")
      .eq("id", notificationId)
      .eq("client_email", clientEmail)
      .single()

    if (notificationError || !notification) {
      return NextResponse.json({ success: false, error: "Notification not found or access denied" }, { status: 404 })
    }

    // Check if document has expired
    if (notification.expires_at && new Date(notification.expires_at) < new Date()) {
      return NextResponse.json({ success: false, error: "Document has expired" }, { status: 410 })
    }

    // Get the PDF from storage
    const filePath = notification.document_data?.file_path
    if (!filePath) {
      return NextResponse.json({ success: false, error: "Document file not found" }, { status: 404 })
    }

    const { data: fileData, error: downloadError } = await supabase.storage.from("client-documents").download(filePath)

    if (downloadError || !fileData) {
      return NextResponse.json({ success: false, error: "Failed to download document" }, { status: 500 })
    }

    // Mark notification as downloaded
    await supabase.rpc("mark_notification_downloaded", {
      p_notification_id: notificationId,
      p_client_email: clientEmail,
    })

    // Convert blob to buffer
    const buffer = await fileData.arrayBuffer()

    // Return PDF with proper headers
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${notification.document_title}.pdf"`,
        "Content-Length": buffer.byteLength.toString(),
        "Cache-Control": "no-cache, no-store, must-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    })
  } catch (error: any) {
    console.error("PDF download error:", error)
    return NextResponse.json({ success: false, error: error.message || "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const supabase = getSupabaseAdminClient()
    const { id: notificationId } = await params
    const body = await request.json()
    const { client_email, action } = body

    if (!client_email) {
      return NextResponse.json({ success: false, error: "client_email is required" }, { status: 400 })
    }

    let result
    switch (action) {
      case "mark_read":
        result = await supabase.rpc("mark_notification_read", {
          p_notification_id: notificationId,
          p_client_email: client_email,
        })
        break

      case "mark_downloaded":
        result = await supabase.rpc("mark_notification_downloaded", {
          p_notification_id: notificationId,
          p_client_email: client_email,
        })
        break

      default:
        return NextResponse.json({ success: false, error: "Invalid action" }, { status: 400 })
    }

    if (result.error) {
      throw new Error(result.error.message)
    }

    return NextResponse.json({
      success: true,
      message: `Notification ${action.replace("_", " ")} successfully`,
    })
  } catch (error: any) {
    console.error("Notification update error:", error)
    return NextResponse.json({ success: false, error: error.message || "Internal server error" }, { status: 500 })
  }
}
