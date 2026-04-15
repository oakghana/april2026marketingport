-- =====================================================
-- Create Communications System Tables
-- =====================================================
-- This script creates the tables needed for the marketing communications system
-- to track emails, campaigns, and client communications

-- =====================================================
-- 1. Communications Table
-- =====================================================
-- Stores individual email/SMS communications sent to clients
CREATE TABLE IF NOT EXISTS public.communications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type VARCHAR(50) NOT NULL, -- 'email', 'sms', 'notification'
    subject TEXT,
    recipient_email VARCHAR(255),
    recipient_name VARCHAR(255),
    recipient_phone VARCHAR(50),
    message_body TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'sent', 'failed', 'opened'
    sent_at TIMESTAMPTZ,
    opened_at TIMESTAMPTZ,
    failed_at TIMESTAMPTZ,
    error_message TEXT,
    
    -- Reference to related entities
    reference_type VARCHAR(50), -- 'estimate', 'invoice', 'payment', 'pest_request', etc.
    reference_id UUID,
    
    -- Tracking
    sent_by UUID REFERENCES auth.users(id),
    smtp_message_id TEXT, -- Email message ID from SMTP server
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Indexes for performance
    CONSTRAINT communications_type_check CHECK (type IN ('email', 'sms', 'notification')),
    CONSTRAINT communications_status_check CHECK (status IN ('pending', 'sent', 'failed', 'opened', 'bounced'))
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_communications_recipient_email ON public.communications(recipient_email);
CREATE INDEX IF NOT EXISTS idx_communications_status ON public.communications(status);
CREATE INDEX IF NOT EXISTS idx_communications_sent_at ON public.communications(sent_at);
CREATE INDEX IF NOT EXISTS idx_communications_reference ON public.communications(reference_type, reference_id);
CREATE INDEX IF NOT EXISTS idx_communications_sent_by ON public.communications(sent_by);
CREATE INDEX IF NOT EXISTS idx_communications_created_at ON public.communications(created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.communications ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Allow authenticated users to view communications" ON public.communications;
CREATE POLICY "Allow authenticated users to view communications"
    ON public.communications FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Allow authenticated users to insert communications" ON public.communications;
CREATE POLICY "Allow authenticated users to insert communications"
    ON public.communications FOR INSERT
    TO authenticated
    WITH CHECK (true);

DROP POLICY IF EXISTS "Allow users to update their own communications" ON public.communications;
CREATE POLICY "Allow users to update their own communications"
    ON public.communications FOR UPDATE
    TO authenticated
    USING (sent_by = auth.uid())
    WITH CHECK (sent_by = auth.uid());

-- =====================================================
-- 2. Marketing Campaigns Table
-- =====================================================
-- Stores bulk email/SMS campaigns sent to multiple recipients
CREATE TABLE IF NOT EXISTS public.marketing_campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    type VARCHAR(50) NOT NULL, -- 'email', 'sms', 'both'
    status VARCHAR(50) DEFAULT 'draft', -- 'draft', 'scheduled', 'sending', 'sent', 'failed'
    
    -- Campaign content
    subject TEXT, -- For email campaigns
    message_body TEXT NOT NULL,
    html_body TEXT, -- For HTML email campaigns
    
    -- Targeting
    target_audience VARCHAR(100), -- 'all_clients', 'active_clients', 'custom'
    target_criteria JSONB, -- Custom criteria for targeting
    
    -- Statistics
    recipient_count INTEGER DEFAULT 0,
    sent_count INTEGER DEFAULT 0,
    delivered_count INTEGER DEFAULT 0,
    opened_count INTEGER DEFAULT 0,
    clicked_count INTEGER DEFAULT 0,
    failed_count INTEGER DEFAULT 0,
    
    -- Scheduling
    scheduled_for TIMESTAMPTZ,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    
    -- Tracking
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT marketing_campaigns_type_check CHECK (type IN ('email', 'sms', 'both')),
    CONSTRAINT marketing_campaigns_status_check CHECK (status IN ('draft', 'scheduled', 'sending', 'sent', 'failed', 'cancelled'))
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON public.marketing_campaigns(status);
CREATE INDEX IF NOT EXISTS idx_campaigns_created_by ON public.marketing_campaigns(created_by);
CREATE INDEX IF NOT EXISTS idx_campaigns_scheduled_for ON public.marketing_campaigns(scheduled_for);
CREATE INDEX IF NOT EXISTS idx_campaigns_created_at ON public.marketing_campaigns(created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.marketing_campaigns ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Allow authenticated users to view campaigns" ON public.marketing_campaigns;
CREATE POLICY "Allow authenticated users to view campaigns"
    ON public.marketing_campaigns FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Allow authenticated users to create campaigns" ON public.marketing_campaigns;
CREATE POLICY "Allow authenticated users to create campaigns"
    ON public.marketing_campaigns FOR INSERT
    TO authenticated
    WITH CHECK (true);

DROP POLICY IF EXISTS "Allow users to update their own campaigns" ON public.marketing_campaigns;
CREATE POLICY "Allow users to update their own campaigns"
    ON public.marketing_campaigns FOR UPDATE
    TO authenticated
    USING (created_by = auth.uid())
    WITH CHECK (created_by = auth.uid());

DROP POLICY IF EXISTS "Allow users to delete their own campaigns" ON public.marketing_campaigns;
CREATE POLICY "Allow users to delete their own campaigns"
    ON public.marketing_campaigns FOR DELETE
    TO authenticated
    USING (created_by = auth.uid());

-- =====================================================
-- 3. Campaign Recipients Table (Junction Table)
-- =====================================================
-- Links campaigns to individual recipients and tracks delivery status
CREATE TABLE IF NOT EXISTS public.campaign_recipients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES public.marketing_campaigns(id) ON DELETE CASCADE,
    communication_id UUID REFERENCES public.communications(id),
    
    -- Recipient info
    recipient_email VARCHAR(255),
    recipient_phone VARCHAR(50),
    recipient_name VARCHAR(255),
    client_id INTEGER, -- Reference to clients table
    
    -- Delivery status
    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'sent', 'delivered', 'opened', 'clicked', 'failed'
    sent_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    opened_at TIMESTAMPTZ,
    clicked_at TIMESTAMPTZ,
    failed_at TIMESTAMPTZ,
    error_message TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT campaign_recipients_status_check CHECK (status IN ('pending', 'sent', 'delivered', 'opened', 'clicked', 'failed', 'bounced'))
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_campaign_recipients_campaign ON public.campaign_recipients(campaign_id);
CREATE INDEX IF NOT EXISTS idx_campaign_recipients_status ON public.campaign_recipients(status);
CREATE INDEX IF NOT EXISTS idx_campaign_recipients_email ON public.campaign_recipients(recipient_email);
CREATE INDEX IF NOT EXISTS idx_campaign_recipients_client ON public.campaign_recipients(client_id);

-- Enable Row Level Security
ALTER TABLE public.campaign_recipients ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Allow authenticated users to view campaign recipients" ON public.campaign_recipients;
CREATE POLICY "Allow authenticated users to view campaign recipients"
    ON public.campaign_recipients FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Allow authenticated users to manage campaign recipients" ON public.campaign_recipients;
CREATE POLICY "Allow authenticated users to manage campaign recipients"
    ON public.campaign_recipients FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- =====================================================
-- 4. Create updated_at trigger function
-- =====================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to communications table
DROP TRIGGER IF EXISTS update_communications_updated_at ON public.communications;
CREATE TRIGGER update_communications_updated_at
    BEFORE UPDATE ON public.communications
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Apply trigger to marketing_campaigns table
DROP TRIGGER IF EXISTS update_campaigns_updated_at ON public.marketing_campaigns;
CREATE TRIGGER update_campaigns_updated_at
    BEFORE UPDATE ON public.marketing_campaigns
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- 5. Grant permissions
-- =====================================================
GRANT ALL ON public.communications TO authenticated;
GRANT ALL ON public.marketing_campaigns TO authenticated;
GRANT ALL ON public.campaign_recipients TO authenticated;

GRANT ALL ON public.communications TO service_role;
GRANT ALL ON public.marketing_campaigns TO service_role;
GRANT ALL ON public.campaign_recipients TO service_role;

-- =====================================================
-- Success Message
-- =====================================================
DO $$
BEGIN
    RAISE NOTICE '✅ Communications system tables created successfully!';
    RAISE NOTICE '';
    RAISE NOTICE '📊 Tables created:';
    RAISE NOTICE '   1. communications - Individual messages/emails';
    RAISE NOTICE '   2. marketing_campaigns - Bulk campaigns';
    RAISE NOTICE '   3. campaign_recipients - Campaign delivery tracking';
    RAISE NOTICE '';
    RAISE NOTICE '🔒 Row Level Security enabled on all tables';
    RAISE NOTICE '✨ Ready to send marketing communications!';
END $$;
