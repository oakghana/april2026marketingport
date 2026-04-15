-- Insert a test pest request for location_id 23 if OHEMENG APPIAH's location exists
-- This will help verify if the regional marketing system is working

-- First, let's see if location_id 23 exists and what it is
DO $$
DECLARE
    location_name TEXT;
    location_type TEXT;
    user_exists BOOLEAN;
BEGIN
    -- Check if location 23 exists
    SELECT name, type INTO location_name, location_type 
    FROM locations 
    WHERE id = 23;
    
    IF FOUND THEN
        RAISE NOTICE 'Location 23 exists: % (type: %)', location_name, location_type;
        
        -- Check if OHEMENG APPIAH exists
        SELECT EXISTS(
            SELECT 1 FROM user_profiles 
            WHERE id = '84289128-9479-4229-be07-9425486bf6a9'
        ) INTO user_exists;
        
        IF user_exists THEN
            RAISE NOTICE 'User OHEMENG APPIAH exists';
            
            -- Check if there are any pest requests for location 23
            IF NOT EXISTS(SELECT 1 FROM pest_requests WHERE location_id = 23) THEN
                RAISE NOTICE 'No pest requests found for location 23, creating a test request...';
                
                -- Insert a test pest request for location 23
                INSERT INTO pest_requests (
                    id,
                    location_id,
                    custom_location_name,
                    client_name,
                    client_contact,
                    client_address,
                    problem_description,
                    requested_by,
                    status,
                    request_level,
                    approval_required,
                    created_at,
                    updated_at
                ) VALUES (
                    nextval('pest_requests_id_seq'),
                    23,
                    location_name || ' - Test Request',
                    'Test Regional Client',
                    '+233123456789',
                    location_name || ' Office Building',
                    'Test pest control request for regional marketing validation',
                    '84289128-9479-4229-be07-9425486bf6a9',
                    'pending',
                    'urgent',
                    false,
                    NOW(),
                    NOW()
                );
                
                RAISE NOTICE 'Test pest request created for location 23';
            ELSE
                RAISE NOTICE 'Pest requests already exist for location 23';
            END IF;
        ELSE
            RAISE NOTICE 'User OHEMENG APPIAH does not exist';
        END IF;
    ELSE
        RAISE NOTICE 'Location 23 does not exist';
    END IF;
END $$;
