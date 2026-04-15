-- Populate pest_service_types table with QCC pest control services
-- This script adds all pest control service types offered by QCC

-- Clear existing data (optional - remove if you want to keep existing records)
TRUNCATE TABLE pest_service_types RESTART IDENTITY CASCADE;

-- Insert pest control services
INSERT INTO pest_service_types (service_name, description, is_active, created_at, updated_at) VALUES
-- Specific Pest Types
('Bees', 'Control and removal of bee colonies and hives', true, NOW(), NOW()),
('Bed Bugs', 'Treatment and elimination of bed bug infestations', true, NOW(), NOW()),
('Bats', 'Safe removal and exclusion of bats from premises', true, NOW(), NOW()),
('Birds', 'Bird control and deterrent solutions', true, NOW(), NOW()),
('Cockroach Control', 'Comprehensive cockroach elimination and prevention', true, NOW(), NOW()),
('Houseflies', 'Control and elimination of housefly infestations', true, NOW(), NOW()),
('Mosquitoes', 'Mosquito control and prevention services', true, NOW(), NOW()),
('Rodent Control', 'Control and elimination of mice and rats', true, NOW(), NOW()),
('Rodent', 'General rodent management services', true, NOW(), NOW()),
('Termite Control', 'Termite inspection, treatment and prevention', true, NOW(), NOW()),
('Termites Control', 'Comprehensive termite management solutions', true, NOW(), NOW()),
('Ticks and Fleas', 'Treatment for tick and flea infestations', true, NOW(), NOW()),

-- General Categories
('Crawling Insects', 'Control of all crawling insect pests', true, NOW(), NOW()),
('Insects', 'General insect pest control services', true, NOW(), NOW()),
('Insect Control', 'Comprehensive insect management including mosquitoes, cockroaches, termites, ants, flies, ticks, fleas', true, NOW(), NOW()),
('Pests Control', 'General pest control and management services', true, NOW(), NOW()),
('Reptile Control', 'Control and removal of snakes, wall geckos, and lizards', true, NOW(), NOW()),

-- Treatment Methods
('Compound Spraying', 'Outdoor perimeter and compound treatment', true, NOW(), NOW()),
('Fogging', 'Thermal and cold fogging for pest control', true, NOW(), NOW()),
('Fumigation', 'Complete fumigation services for enclosed spaces', true, NOW(), NOW()),
('General Fumigation', 'Standard fumigation treatment services', true, NOW(), NOW()),
('Spraying', 'General spraying treatment for pest control', true, NOW(), NOW()),

-- Specialized Services
('General Disinfestation', 'Complete disinfestation and sanitization services', true, NOW(), NOW()),
('COVID-19', 'COVID-19 disinfection and sanitization services', true, NOW(), NOW()),
('Infection (Bacteria and Virus)', 'Treatment for bacterial and viral contamination', true, NOW(), NOW());

-- Verify the inserted records
SELECT 
    id,
    service_name,
    description,
    is_active,
    created_at
FROM pest_service_types
ORDER BY service_name;

-- Display count of services
SELECT COUNT(*) as total_services FROM pest_service_types WHERE is_active = true;
