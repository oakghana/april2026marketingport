import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // Use service role key for admin operations
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Create the certificates table directly
    const { error } = await supabase.rpc("exec_sql", {
      query: `
        -- Create certificates table
        CREATE TABLE IF NOT EXISTS certificates (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          certificate_number VARCHAR(50) UNIQUE NOT NULL,
          estimate_id UUID NOT NULL REFERENCES estimates_table(id) ON DELETE CASCADE,
          issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
          expiry_date DATE NOT NULL,
          client_name VARCHAR(255) NOT NULL,
          location VARCHAR(500),
          gps_coordinates VARCHAR(100),
          house_number VARCHAR(100),
          services_description TEXT,
          job_types JSONB DEFAULT '[]'::jsonb,
          managing_director_signature_url TEXT,
          authorized_by UUID REFERENCES user_profiles(id),
          authorized_at TIMESTAMPTZ,
          status VARCHAR(50) DEFAULT 'draft' CHECK (status IN ('draft', 'generated', 'issued', 'expired', 'revoked')),
          created_by UUID NOT NULL REFERENCES user_profiles(id),
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW(),
          pdf_url TEXT,
          generated_at TIMESTAMPTZ
        );
      `,
    });

    if (error) {
      return NextResponse.json({
        success: false,
        error: error.message,
        message: "Please create the table manually in Supabase SQL Editor",
      });
    }

    return NextResponse.json({
      success: true,
      message: "Certificates table created successfully!",
    });
  } catch (error: any) {
    console.error("Migration error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        instructions:
          "Go to Supabase Dashboard > SQL Editor and run the CREATE_CERTIFICATES_TABLE.sql file manually",
      },
      { status: 500 }
    );
  }
}
