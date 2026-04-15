-- =====================================================
-- QCC Marketing App - Financial Tables
-- Script 04: Create estimates, invoices, and payments tables
-- =====================================================

-- Create estimates table
CREATE TABLE IF NOT EXISTS estimates_table (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  estimate_number VARCHAR(50) UNIQUE NOT NULL,
  jcr_number VARCHAR(50),
  pest_request_id UUID REFERENCES pest_requests(id),
  client_id UUID REFERENCES clients(id),
  location_id UUID REFERENCES locations(id),
  prepared_by UUID REFERENCES user_profiles(id),
  subtotal DECIMAL(12, 2) NOT NULL,
  discount_percentage DECIMAL(5, 2) DEFAULT 0,
  discount_amount DECIMAL(12, 2) DEFAULT 0,
  commission_percentage DECIMAL(5, 2) DEFAULT 0,
  commission_amount DECIMAL(12, 2) DEFAULT 0,
  total_amount DECIMAL(12, 2) NOT NULL,
  status VARCHAR(50) DEFAULT 'draft',
  approved_by UUID REFERENCES user_profiles(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  completion_date TIMESTAMP WITH TIME ZONE,
  invoice_generated BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create estimate_line_items table
CREATE TABLE IF NOT EXISTS estimate_line_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  estimate_id UUID REFERENCES estimates_table(id) ON DELETE CASCADE,
  jcr_number VARCHAR(50),
  service_description TEXT,
  chemical_id UUID REFERENCES chemicals(id),
  unit_of_measure VARCHAR(50),
  quantity DECIMAL(10, 2),
  rate_per_unit DECIMAL(10, 2),
  amount DECIMAL(12, 2),
  line_order INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create invoices table
CREATE TABLE IF NOT EXISTS invoices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_number VARCHAR(50) UNIQUE NOT NULL,
  estimate_id UUID REFERENCES estimates_table(id),
  client_id UUID REFERENCES clients(id),
  location_id UUID REFERENCES locations(id),
  invoice_date DATE NOT NULL,
  due_date DATE,
  prepared_by UUID REFERENCES user_profiles(id),
  customer_number VARCHAR(50),
  terms_of_payment VARCHAR(100),
  comments TEXT,
  subtotal DECIMAL(12, 2) NOT NULL,
  discount_percentage DECIMAL(5, 2) DEFAULT 0,
  discount_amount DECIMAL(12, 2) DEFAULT 0,
  tax_exclusive_total DECIMAL(12, 2),
  nhil_amount DECIMAL(12, 2),
  getfund_amount DECIMAL(12, 2),
  covid_levy_amount DECIMAL(12, 2),
  vat_amount DECIMAL(12, 2),
  total_amount DECIMAL(12, 2) NOT NULL,
  status VARCHAR(50) DEFAULT 'draft',
  sent_to_client_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create invoice_line_items table
CREATE TABLE IF NOT EXISTS invoice_line_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id UUID REFERENCES invoices(id) ON DELETE CASCADE,
  jcr_number VARCHAR(50),
  description TEXT,
  application_rate DECIMAL(10, 2),
  rate_per_unit DECIMAL(10, 2),
  amount DECIMAL(12, 2),
  line_order INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create payments table
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  payment_number VARCHAR(50) UNIQUE NOT NULL,
  invoice_id UUID REFERENCES invoices(id),
  client_id UUID REFERENCES clients(id),
  location_id UUID REFERENCES locations(id),
  payment_date DATE NOT NULL,
  amount_paid DECIMAL(12, 2) NOT NULL,
  payment_method VARCHAR(50),
  reference_number VARCHAR(100),
  processed_by UUID REFERENCES user_profiles(id),
  status VARCHAR(50) DEFAULT 'completed',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes (IF NOT EXISTS to avoid errors on re-run)
CREATE INDEX IF NOT EXISTS idx_estimates_pest_request ON estimates_table(pest_request_id);
CREATE INDEX IF NOT EXISTS idx_estimates_client ON estimates_table(client_id);
CREATE INDEX IF NOT EXISTS idx_estimates_status ON estimates_table(status);
CREATE INDEX IF NOT EXISTS idx_estimates_jcr ON estimates_table(jcr_number);
CREATE INDEX IF NOT EXISTS idx_estimate_line_items_estimate ON estimate_line_items(estimate_id);
CREATE INDEX IF NOT EXISTS idx_invoices_estimate ON invoices(estimate_id);
CREATE INDEX IF NOT EXISTS idx_invoices_client ON invoices(client_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoice_line_items_invoice ON invoice_line_items(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_invoice ON payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_client ON payments(client_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);

-- Add updated_at triggers (drop first if they exist to avoid errors)
DROP TRIGGER IF EXISTS update_estimates_updated_at ON estimates_table;
CREATE TRIGGER update_estimates_updated_at BEFORE UPDATE ON estimates_table
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_invoices_updated_at ON invoices;
CREATE TRIGGER update_invoices_updated_at BEFORE UPDATE ON invoices
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_payments_updated_at ON payments;
CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
