-- Marketing Service Certificates master table
-- Run inside Supabase SQL editor or psql before deploying the UI/API changes.

-- 1) Ensure uuid extension exists
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2) Serial sequence used to build human readable certificate numbers
CREATE SEQUENCE IF NOT EXISTS service_certificates_serial_seq
    START WITH 4000
    INCREMENT BY 1
    OWNED BY NONE;

-- 3) Main table
CREATE TABLE IF NOT EXISTS service_certificates (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  serial_no integer NOT NULL DEFAULT nextval('service_certificates_serial_seq'),
  certificate_number text UNIQUE GENERATED ALWAYS AS ('QCC-CERT-' || lpad(serial_no::text, 4, '0')) STORED,
    estimate_id uuid REFERENCES estimates_table(id) ON DELETE SET NULL,
    -- NOTE: existing environments use integer IDs for pest_requests
    -- so we store the UUID/ID without a FK to avoid type mismatch errors
    pest_request_id uuid,
    -- client profiles originated as integers in legacy DB, store without FK
    client_id uuid,
    client_name text NOT NULL,
    client_contact text,
    client_email text,
    client_location text,
    house_number text,
    service_against jsonb NOT NULL DEFAULT '[]'::jsonb,
    chemical_treatments jsonb NOT NULL DEFAULT '[]'::jsonb,
    services_effective_from date,
    services_effective_to date,
    license_number text DEFAULT 'EPA/CCMC/GAR/LCO-697/25',
    status text NOT NULL DEFAULT 'draft',
    prepared_by uuid REFERENCES user_profiles(id) ON DELETE SET NULL,
    approved_by uuid REFERENCES user_profiles(id) ON DELETE SET NULL,
    notes text,
    emailed_at timestamptz,
    last_emailed_to text,
    metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

  ALTER TABLE service_certificates
    ADD CONSTRAINT service_certificates_serial_unique UNIQUE (serial_no);

-- 4) Helpful indexes
CREATE INDEX IF NOT EXISTS idx_service_certificates_estimate ON service_certificates(estimate_id);
CREATE INDEX IF NOT EXISTS idx_service_certificates_client ON service_certificates(client_id);
CREATE INDEX IF NOT EXISTS idx_service_certificates_status ON service_certificates(status);

-- 5) Trigger to keep updated_at fresh
CREATE OR REPLACE FUNCTION update_service_certificates_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_service_certificates_updated_at ON service_certificates;
CREATE TRIGGER trg_service_certificates_updated_at
BEFORE UPDATE ON service_certificates
FOR EACH ROW
EXECUTE FUNCTION update_service_certificates_updated_at();
