-- =====================================================
-- Client Portal Notifications System
-- Creates tables and functions for sending PDF documents to client portal
-- =====================================================

-- Create client portal notifications table
CREATE TABLE IF NOT EXISTS client_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES auth.users(id),
  client_email VARCHAR(255) NOT NULL,
  client_name VARCHAR(255) NOT NULL,
  notification_type VARCHAR(50) NOT NULL CHECK (notification_type IN ('estimate', 'invoice', 'payment', 'receipt')),
  document_title VARCHAR(255) NOT NULL,
  document_type VARCHAR(20) NOT NULL DEFAULT 'pdf',
  document_url TEXT, -- URL to the PDF file
  document_data JSONB, -- Structured data for the document
  related_id UUID NOT NULL, -- ID of the estimate/invoice/payment
  related_number VARCHAR(100), -- JCR number, invoice number, etc.
  amount DECIMAL(12,2),
  status VARCHAR(20) DEFAULT 'unread' CHECK (status IN ('unread', 'read', 'downloaded')),
  priority VARCHAR(20) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  read_at TIMESTAMPTZ,
  downloaded_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '90 days'), -- Documents expire after 90 days
  created_by UUID REFERENCES profiles(id)
);

-- Create client portal access table
CREATE TABLE IF NOT EXISTS client_portal_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES auth.users(id),
  client_email VARCHAR(255) UNIQUE NOT NULL,
  client_name VARCHAR(255) NOT NULL,
  business_name VARCHAR(255),
  phone VARCHAR(20),
  is_active BOOLEAN DEFAULT true,
  last_login TIMESTAMPTZ,
  login_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Function to create PDF notification for estimates
CREATE OR REPLACE FUNCTION create_estimate_notification(
  p_estimate_id UUID,
  p_client_email VARCHAR(255),
  p_client_name VARCHAR(255),
  p_jcr_number VARCHAR(100),
  p_amount DECIMAL(12,2),
  p_created_by UUID,
  p_message TEXT DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  notification_id UUID;
BEGIN
  -- Insert notification
  INSERT INTO client_notifications (
    client_email,
    client_name,
    notification_type,
    document_title,
    document_type,
    related_id,
    related_number,
    amount,
    message,
    created_by
  ) VALUES (
    p_client_email,
    p_client_name,
    'estimate',
    'Estimate ' || p_jcr_number,
    'pdf',
    p_estimate_id,
    p_jcr_number,
    p_amount,
    COALESCE(p_message, 'Your service estimate has been approved and is ready for review.'),
    p_created_by
  ) RETURNING id INTO notification_id;

  -- Ensure client has portal access
  INSERT INTO client_portal_access (
    client_email,
    client_name
  ) VALUES (
    p_client_email,
    p_client_name
  ) ON CONFLICT (client_email) DO UPDATE SET
    client_name = EXCLUDED.client_name,
    updated_at = NOW();

  RETURN notification_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to create PDF notification for invoices
CREATE OR REPLACE FUNCTION create_invoice_notification(
  p_invoice_id UUID,
  p_client_email VARCHAR(255),
  p_client_name VARCHAR(255),
  p_invoice_number VARCHAR(100),
  p_amount DECIMAL(12,2),
  p_created_by UUID,
  p_message TEXT DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  notification_id UUID;
BEGIN
  INSERT INTO client_notifications (
    client_email,
    client_name,
    notification_type,
    document_title,
    document_type,
    related_id,
    related_number,
    amount,
    priority,
    message,
    created_by
  ) VALUES (
    p_client_email,
    p_client_name,
    'invoice',
    'Invoice ' || p_invoice_number,
    'pdf',
    p_invoice_id,
    p_invoice_number,
    p_amount,
    'high',
    COALESCE(p_message, 'Your invoice has been generated and payment is due.'),
    p_created_by
  ) RETURNING id INTO notification_id;

  INSERT INTO client_portal_access (
    client_email,
    client_name
  ) VALUES (
    p_client_email,
    p_client_name
  ) ON CONFLICT (client_email) DO UPDATE SET
    client_name = EXCLUDED.client_name,
    updated_at = NOW();

  RETURN notification_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to create PDF notification for payments/receipts
CREATE OR REPLACE FUNCTION create_payment_notification(
  p_payment_id UUID,
  p_client_email VARCHAR(255),
  p_client_name VARCHAR(255),
  p_receipt_number VARCHAR(100),
  p_amount DECIMAL(12,2),
  p_created_by UUID,
  p_message TEXT DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  notification_id UUID;
BEGIN
  INSERT INTO client_notifications (
    client_email,
    client_name,
    notification_type,
    document_title,
    document_type,
    related_id,
    related_number,
    amount,
    priority,
    message,
    created_by
  ) VALUES (
    p_client_email,
    p_client_name,
    'payment',
    'Payment Receipt ' || p_receipt_number,
    'pdf',
    p_payment_id,
    p_receipt_number,
    p_amount,
    'normal',
    COALESCE(p_message, 'Payment received successfully. Thank you for your business!'),
    p_created_by
  ) RETURNING id INTO notification_id;

  INSERT INTO client_portal_access (
    client_email,
    client_name
  ) VALUES (
    p_client_email,
    p_client_name
  ) ON CONFLICT (client_email) DO UPDATE SET
    client_name = EXCLUDED.client_name,
    updated_at = NOW();

  RETURN notification_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to mark notification as read
CREATE OR REPLACE FUNCTION mark_notification_read(p_notification_id UUID, p_client_email VARCHAR(255)) 
RETURNS BOOLEAN AS $$
BEGIN
  UPDATE client_notifications 
  SET status = 'read', read_at = NOW()
  WHERE id = p_notification_id 
    AND client_email = p_client_email 
    AND status = 'unread';
  
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to mark notification as downloaded
CREATE OR REPLACE FUNCTION mark_notification_downloaded(p_notification_id UUID, p_client_email VARCHAR(255)) 
RETURNS BOOLEAN AS $$
BEGIN
  UPDATE client_notifications 
  SET status = 'downloaded', downloaded_at = NOW()
  WHERE id = p_notification_id 
    AND client_email = p_client_email;
  
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create RLS policies for client notifications
ALTER TABLE client_notifications ENABLE ROW LEVEL SECURITY;

-- Clients can only see their own notifications
CREATE POLICY "Clients can view own notifications" ON client_notifications
  FOR SELECT USING (
    client_email = (SELECT email FROM auth.users WHERE id = auth.uid())
    OR 
    client_id = auth.uid()
  );

-- Staff can view all notifications
CREATE POLICY "Staff can view all notifications" ON client_notifications
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() 
      AND user_type IN ('staff', 'admin')
    )
  );

-- Create RLS policies for client portal access
ALTER TABLE client_portal_access ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Clients can view own portal access" ON client_portal_access
  FOR SELECT USING (
    client_email = (SELECT email FROM auth.users WHERE id = auth.uid())
    OR 
    client_id = auth.uid()
  );

CREATE POLICY "Staff can view all portal access" ON client_portal_access
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() 
      AND user_type IN ('staff', 'admin')
    )
  );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_client_notifications_client_email ON client_notifications(client_email);
CREATE INDEX IF NOT EXISTS idx_client_notifications_client_id ON client_notifications(client_id);
CREATE INDEX IF NOT EXISTS idx_client_notifications_type ON client_notifications(notification_type);
CREATE INDEX IF NOT EXISTS idx_client_notifications_status ON client_notifications(status);
CREATE INDEX IF NOT EXISTS idx_client_notifications_type_status ON client_notifications(notification_type, status);
CREATE INDEX IF NOT EXISTS idx_client_notifications_created_at ON client_notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_client_portal_access_email ON client_portal_access(client_email);

-- Display creation summary
DO $$
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Client Portal Notification System Created';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✓ client_notifications table';
  RAISE NOTICE '✓ client_portal_access table';
  RAISE NOTICE '✓ PDF notification functions';
  RAISE NOTICE '✓ RLS policies for security';
  RAISE NOTICE '✓ Performance indexes';
  RAISE NOTICE '';
  RAISE NOTICE 'Functions available:';
  RAISE NOTICE '• create_estimate_notification()';
  RAISE NOTICE '• create_invoice_notification()';
  RAISE NOTICE '• create_payment_notification()';
  RAISE NOTICE '• mark_notification_read()';
  RAISE NOTICE '• mark_notification_downloaded()';
  RAISE NOTICE '========================================';
END $$;
