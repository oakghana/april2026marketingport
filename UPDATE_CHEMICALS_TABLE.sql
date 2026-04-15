-- Update chemicals table with complete dataset
-- Run this in Supabase SQL editor

-- First, let's truncate and insert fresh data
TRUNCATE TABLE chemicals CASCADE;

-- Insert all chemicals with correct schema (id, name, unit_of_measure, rate_per_unit, category, is_active)
INSERT INTO chemicals (name, unit_of_measure, rate_per_unit, category, is_active) VALUES
('FUMITE SMOKE GENERATOR(100G)', 'CANISTER', 999.9999, 'Insecticide', true),
('BARAKI', 'BAIT', 41.35, 'Rodenticide', true),
('DETIA GAS', 'BAG', 225.72, 'Fumigant', true),
('ULV 810 IC', 'm3', 0, 'Insecticide', true),
('ULV 900 IC', 'm3', 0, 'Insecticide', true),
('FASTRACK CONCENTRATE', 'LITRE', 101.2, 'Insecticide', true),
('FASTRACK SOLUTION', 'LITRE', 4.5, 'Insecticide', true),
('DELTAMOST', 'LITRE', 314.72, 'Insecticide', true),
('TERMIDOR 25 EC', 'LITRE', 0, 'Termiticide', true),
('SUPER AGRO BLASTER', 'LITRE', 126, 'Insecticide', true),
('ANTI SNAKE SOLUTION', 'LITRE', 0, 'Repellent', true),
('FENODONA', 'm2', 0, 'Rodenticide', true),
('SUPER GUARD', 'LITRE', 250.58, 'Insecticide', true),
('HERCULES', 'LITRE', 0, 'Insecticide', true),
('K OPTIMAL', 'LITRE', 1.32, 'Insecticide', true),
('DELTRUM ULV', 'LITRE', 194, 'Insecticide', true),
('SUPERGOLD ULV', 'LITRE', 0, 'Insecticide', true),
('MAXI C FUMER', 'CANISTER', 0, 'Fumigant', true),
('BIF fog', 'm3', 79.12, 'Insecticide', true),
('PYTHRINE', 'LITRE', 392, 'Insecticide', true),
('K. OPTIMAL CONCENTRATE', 'LITRE', 0, 'Insecticide', true),
('CYPEX/SYPER METRIN', 'LITRE', 111.6, 'Insecticide', true),
('DEL ALLETHRINE (FORMULATED)', 'LITRE', 0, 'Insecticide', true),
('SUPERGOLD ULV SOLUTION', 'LITRE', 15.97, 'Insecticide', true),
('DELTA PLAN(SOLUTION)', 'LITRE', 0, 'Insecticide', true),
('PYRE DELTA (SOLUTION)', 'LITRE', 0, 'Insecticide', true),
('SUPER CARE (CONCENTRATE)', 'LITRE', 0, 'Insecticide', true),
('SUPER CARE(SOLUTION)', 'LITRE', 0, 'Insecticide', true),
('VETAM ULV', 'LITRE', 0, 'Insecticide', true),
('NIMOZINE', 'LITRE', 40, 'Insecticide', true),
('DEGESEH PLATE', 'LITRE', 364.61, 'Rodenticide', true),
('DELTA PLAN(CONCENTRATE)', 'LITRE', 223.96, 'Insecticide', true),
('NWURA WURA', 'LITRE', 57.6045, 'Insecticide', true),
('CYPEX/SYPER METRIN/SMOKE GENERATOR', 'CANISTER', 111.6, 'Insecticide', true),
('FUMITE SMOKE GENERATOR(27G)', 'CANISTER', 526.69, 'Fumigant', true),
('CRUSHER', 'LITRE', 133.9, 'Insecticide', true),
('COCKROACH KILLING BAIT', 'LITRE', 76.35, 'Insecticide', true),
('FENITHROTHION 50EC', 'LITRE', 175.1, 'Insecticide', true),
('MI-FUMIGANT', 'KILOGRAM', 340.992, 'Fumigant', true),
('FUMITE m3', 'CUBIC M', 10.194, 'Fumigant', true),
('Agropower 1Ew (m2)', 'm', 0.088, 'Insecticide', true),
('Natural Pyrethrium Fogger Ulv (m3)', 'm', 0.18, 'Insecticide', true),
('Delta Ulv Fogger (Oil Base) (m3)', 'm', 0.086, 'Insecticide', true),
('Delta Power Strike (Water Base) (m2)', 'm', 0.143, 'Insecticide', true),
('Chlorine (Water Base) Nimozone (m2)', 'm', 0.252, 'Disinfectant', true),
('Defence Ulv (m3)', 'm', 0.18, 'Insecticide', true),
('Warrior (m2)', 'm', 0.167, 'Insecticide', true),
('Odimafo (m2)', 'm', 0.28, 'Insecticide', true),
('Kingfog Smoke Generator(100G) (m3)', 'm', 2.004, 'Fumigant', true),
('Kingfog Smoke Generator(27G) (m3)', 'm', 2.377, 'Fumigant', true),
('Kingfog Smoke Generator(200G) (m3)', 'm', 999.9999, 'Fumigant', true),
('Rodenticide (Brody Paste) (Bait Station)', 'Bait Station', 18.824, 'Rodenticide', true),
('Terminate Termiticide (Crusher) (m)', 'm', 17.746, 'Termiticide', true),
('Terminate Termiticide (Post Treatment) (m)', 'm', 19.817, 'Termiticide', true),
('Me Fumigant (ton)', 'ton', 7.268, 'Fumigant', true),
('Me Fumigant (m)', 'm', 4.63, 'Fumigant', true),
('Craw Buster (m2)', 'm', 304.5, 'Insecticide', true),
('Fumiphos (Kg) (Ton)', 'Ton', 11.104, 'Fumigant', true),
('Fumiphos (Kg) (m3)', 'm', 7.09, 'Fumigant', true),
('FUMIPHOS FUMIGANT', 'LITER', 0, 'Fumigant', true),
('NEEM OIL', 'LITER', 195.1045, 'Insecticide', true),
('ANTI SNAKE-WATER BASED (M2)', 'M2', 0.207, 'Repellent', true);

-- Verify the update
SELECT COUNT(*) as total_chemicals FROM chemicals;
SELECT category, COUNT(*) as count FROM chemicals GROUP BY category ORDER BY count DESC;

-- Show sample of updated data
SELECT id, name, unit_of_measure, rate_per_unit, category 
FROM chemicals 
ORDER BY name 
LIMIT 10;
