-- =====================================================
-- QCC Marketing App - Request Tables
-- Script 03: Create pest requests, meetings, flights, cards, hotels
-- =====================================================

-- Create pest_requests table
CREATE TABLE IF NOT EXISTS pest_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_number VARCHAR(50) UNIQUE NOT NULL,
  client_id UUID REFERENCES clients(id),
  location_id UUID REFERENCES locations(id),
  requested_by UUID REFERENCES user_profiles(id),
  service_type VARCHAR(100),
  description TEXT,
  priority VARCHAR(20) CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status VARCHAR(50) DEFAULT 'pending',
  approved_by UUID REFERENCES user_profiles(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create meeting_requests table
CREATE TABLE IF NOT EXISTS meeting_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_number VARCHAR(50) UNIQUE NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  meeting_date TIMESTAMP WITH TIME ZONE,
  location VARCHAR(255),
  requested_by UUID REFERENCES user_profiles(id),
  attendees TEXT[],
  status VARCHAR(50) DEFAULT 'pending',
  approved_by UUID REFERENCES user_profiles(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create flight_requests table
CREATE TABLE IF NOT EXISTS flight_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_number VARCHAR(50) UNIQUE NOT NULL,
  requested_by UUID REFERENCES user_profiles(id),
  departure_city VARCHAR(255),
  arrival_city VARCHAR(255),
  departure_date DATE,
  return_date DATE,
  purpose TEXT,
  estimated_cost DECIMAL(10, 2),
  status VARCHAR(50) DEFAULT 'pending',
  approved_by UUID REFERENCES user_profiles(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create card_requests table
CREATE TABLE IF NOT EXISTS card_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_number VARCHAR(50) UNIQUE NOT NULL,
  requested_by UUID REFERENCES user_profiles(id),
  card_type VARCHAR(50),
  purpose TEXT,
  amount DECIMAL(10, 2),
  status VARCHAR(50) DEFAULT 'pending',
  approved_by UUID REFERENCES user_profiles(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create hotel_requests table
CREATE TABLE IF NOT EXISTS hotel_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_number VARCHAR(50) UNIQUE NOT NULL,
  requested_by UUID REFERENCES user_profiles(id),
  hotel_name VARCHAR(255),
  location VARCHAR(255),
  check_in_date DATE,
  check_out_date DATE,
  purpose TEXT,
  estimated_cost DECIMAL(10, 2),
  status VARCHAR(50) DEFAULT 'pending',
  approved_by UUID REFERENCES user_profiles(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Drop indexes if they exist before creating them to avoid duplicate errors
DROP INDEX IF EXISTS idx_pest_requests_status;
DROP INDEX IF EXISTS idx_pest_requests_client;
DROP INDEX IF EXISTS idx_pest_requests_location;
DROP INDEX IF EXISTS idx_pest_requests_requested_by;
DROP INDEX IF EXISTS idx_meeting_requests_status;
DROP INDEX IF EXISTS idx_flight_requests_status;
DROP INDEX IF EXISTS idx_card_requests_status;
DROP INDEX IF EXISTS idx_hotel_requests_status;

-- Create indexes
CREATE INDEX idx_pest_requests_status ON pest_requests(status);
CREATE INDEX idx_pest_requests_client ON pest_requests(client_id);
CREATE INDEX idx_pest_requests_location ON pest_requests(location_id);
CREATE INDEX idx_pest_requests_requested_by ON pest_requests(requested_by);
CREATE INDEX idx_meeting_requests_status ON meeting_requests(status);
CREATE INDEX idx_flight_requests_status ON flight_requests(status);
CREATE INDEX idx_card_requests_status ON card_requests(status);
CREATE INDEX idx_hotel_requests_status ON hotel_requests(status);

-- Drop triggers if they exist before creating them
DROP TRIGGER IF EXISTS update_pest_requests_updated_at ON pest_requests;
DROP TRIGGER IF EXISTS update_meeting_requests_updated_at ON meeting_requests;
DROP TRIGGER IF EXISTS update_flight_requests_updated_at ON flight_requests;
DROP TRIGGER IF EXISTS update_card_requests_updated_at ON card_requests;
DROP TRIGGER IF EXISTS update_hotel_requests_updated_at ON hotel_requests;

-- Add updated_at triggers
CREATE TRIGGER update_pest_requests_updated_at BEFORE UPDATE ON pest_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_meeting_requests_updated_at BEFORE UPDATE ON meeting_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_flight_requests_updated_at BEFORE UPDATE ON flight_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_card_requests_updated_at BEFORE UPDATE ON card_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_hotel_requests_updated_at BEFORE UPDATE ON hotel_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
