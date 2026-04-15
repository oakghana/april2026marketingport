-- Create test pest requests for Tema Port (location_id 23) so regional marketing can see requests

INSERT INTO pest_requests (
    location_id,
    custom_location_name,
    custom_client_name,
    contact_person,
    description,
    requested_by,
    status,
    priority,
    is_from_non_staff,
    created_at,
    updated_at
) VALUES 
(
    23, -- Tema Port location
    'Tema Port Container Terminal',
    'Tema Port Authority',
    'Port Operations Manager (+233302202631)',
    'Cockroach and rodent infestation in warehouse storage areas. Urgent pest control needed to maintain sanitary standards for port operations.',
    '84289128-9479-4229-be07-9425486bf6a9', -- OHEMENG APPIAH (regional marketing)
    'pending',
    'urgent',
    false,
    NOW(),
    NOW()
),
(
    23, -- Tema Port location  
    'Tema Port Administration Block',
    'Ghana Ports and Harbours Authority',
    'Admin Manager (+233302202500)',
    'Termite infestation detected in wooden office furniture and documents storage. Immediate treatment required to prevent structural damage.',
    '0e0be246-40b4-421b-981d-e82286174a37', -- OHEMENG APPIAH KWAKU (regional manager)
    'pending',
    'high',
    false,
    NOW() - INTERVAL '2 days',
    NOW() - INTERVAL '1 day'
),
(
    23, -- Tema Port location
    'Tema Port Customs House',
    'Ghana Revenue Authority - Customs',
    'Customs Officer (+233302202400)',
    'Ant infestation in break room and filing areas affecting staff comfort and document storage.',
    '84289128-9479-4229-be07-9425486bf6a9', -- OHEMENG APPIAH (regional marketing) 
    'pending',
    'medium',
    false,
    NOW() - INTERVAL '1 day',
    NOW()
);

-- Verify the inserts
SELECT 
    'Created pest requests for Tema Port:' as info,
    pr.id,
    pr.location_id,
    pr.custom_location_name,
    pr.custom_client_name,
    pr.description,
    pr.status,
    pr.priority,
    up.full_name as requested_by_name
FROM pest_requests pr
LEFT JOIN user_profiles up ON pr.requested_by = up.id
WHERE pr.location_id = 23
ORDER BY pr.created_at DESC;
