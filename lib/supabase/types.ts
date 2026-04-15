// Database types matching Supabase snake_case schema
export interface Database {
  public: {
    Tables: {
      pest_requests: {
        Row: {
          id: number
          request_number: string
          user_id: string | null
          user_name: string | null
          email: string | null
          phone_number: string | null
          department: string | null
          rank_designation: string | null
          location: string | null
          client_name: string | null
          client_contact: string | null
          pest_type: string | null
          facility: string | null
          area_size: number | null
          infestation_level: string | null
          service_required_date: string | null
          urgency_level: string | null
          description: string | null
          special_requirements: string | null
          status: string | null
          approval_status: string | null
          estimated_cost: number | null
          actual_cost: number | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["pest_requests"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["pest_requests"]["Insert"]>
      }
      estimates: {
        Row: {
          id: number
          estimate_number: string
          pest_request_id: number | null
          jcr_number: string | null
          client_name: string | null
          client_email: string | null
          client_phone: string | null
          client_address: string | null
          location: string | null
          service_type: string | null
          service_description: string | null
          subtotal: number | null
          discount_percentage: number | null
          discount_amount: number | null
          tax_rate: number | null
          tax_amount: number | null
          total_amount: number | null
          commission_rate: number | null
          commission_amount: number | null
          status: string | null
          approved_by: string | null
          approved_at: string | null
          sent_to_accounts: boolean | null
          sent_to_accounts_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["estimates"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["estimates"]["Insert"]>
      }
      invoices: {
        Row: {
          id: number
          invoice_number: string
          estimate_id: number | null
          client_name: string | null
          client_email: string | null
          client_phone: string | null
          client_address: string | null
          invoice_date: string | null
          due_date: string | null
          subtotal: number | null
          discount_percentage: number | null
          discount_amount: number | null
          tax_rate: number | null
          tax_amount: number | null
          vat_rate: number | null
          vat_amount: number | null
          nhil_rate: number | null
          nhil_levy: number | null
          getfund_rate: number | null
          getfund_levy: number | null
          covid_rate: number | null
          covid_levy: number | null
          total_amount: number | null
          total_tax_inclusive: number | null
          payment_status: string | null
          status: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["invoices"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["invoices"]["Insert"]>
      }
      payments: {
        Row: {
          id: number
          payment_reference: string | null
          invoice_id: number | null
          invoice_number: string | null
          client_name: string | null
          amount: number | null
          payment_method: string | null
          payment_date: string | null
          transaction_reference: string | null
          status: string | null
          notes: string | null
          processed_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["payments"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["payments"]["Insert"]>
      }
      meeting_requests: {
        Row: {
          id: number
          request_number: string
          user_id: string | null
          user_name: string | null
          email: string | null
          phone_number: string | null
          department: string | null
          meeting_title: string | null
          meeting_date: string | null
          meeting_time: string | null
          venue: string | null
          meeting_purpose: string | null
          expected_attendees: number | null
          status: string | null
          estimated_cost: number | null
          actual_cost: number | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["meeting_requests"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["meeting_requests"]["Insert"]>
      }
      flight_requests: {
        Row: {
          id: number
          request_number: string
          user_id: string | null
          user_name: string | null
          email: string | null
          phone_number: string | null
          department: string | null
          departure_city: string | null
          destination_city: string | null
          departure_date: string | null
          return_date: string | null
          travel_purpose: string | null
          status: string | null
          flight_budget: number | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["flight_requests"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["flight_requests"]["Insert"]>
      }
      chemicals: {
        Row: {
          id: string
          name: string
          chemical_type: string | null
          unit_of_measure: string | null
          cost_per_unit: number | null
          supplier: string | null
          is_active: boolean | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["chemicals"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["chemicals"]["Insert"]>
      }
      ranks: {
        Row: {
          id: string
          code: string
          name: string
          level: number | null
          description: string | null
          is_active: boolean | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["ranks"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["ranks"]["Insert"]>
      }
      pest_service_types: {
        Row: {
          id: number
          service_name: string
          description: string | null
          is_active: boolean | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["pest_service_types"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["pest_service_types"]["Insert"]>
      }
      client_lookup: {
        Row: {
          id: number
          client_code: string | null
          client_name: string
          phone: string | null
          email: string | null
          physical_address: string | null
          gps_address: string | null
          client_category: string | null
          client_status: string | null
          is_active: boolean | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["client_lookup"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["client_lookup"]["Insert"]>
      }
      marketing_categories: {
        Row: {
          id: number
          code: string | null
          name: string
          category_type: string | null
          description: string | null
          rate: number | null
          is_active: boolean | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database["public"]["Tables"]["marketing_categories"]["Row"], "id" | "created_at" | "updated_at">
        Update: Partial<Database["public"]["Tables"]["marketing_categories"]["Insert"]>
      }
    }
  }
}

// Helper type to convert snake_case to camelCase for frontend use
export type CamelCase<S extends string> = S extends `${infer P1}_${infer P2}${infer P3}`
  ? `${Lowercase<P1>}${Uppercase<P2>}${CamelCase<P3>}`
  : Lowercase<S>
