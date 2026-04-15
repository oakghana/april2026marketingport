-- Seed baseline chemicals if table is empty or specific names are missing
-- Safe to run multiple times; uses WHERE NOT EXISTS guards

-- Example chemicals. Adjust as needed.
WITH potential AS (
  SELECT 'Fipronil 2.5% SC'::text AS name, 'Insecticide'::text AS category, '500ml'::text AS pack_size UNION ALL
  SELECT 'Cypermethrin 10% EC', 'Insecticide', '1L' UNION ALL
  SELECT 'Brodifacoum 0.005% RB', 'Rodenticide', '25kg' UNION ALL
  SELECT 'Aluminium Phosphide 56%', 'Fumigant', '3g tablets' UNION ALL
  SELECT 'Sodium Hypochlorite 5%', 'Disinfectant', '5L'
)
-- Insert minimally required column(s) to avoid schema mismatch
INSERT INTO chemicals (name)
SELECT p.name
FROM potential p
WHERE NOT EXISTS (
  SELECT 1 FROM chemicals c WHERE c.name = p.name
);

-- Optional: verify
SELECT 'Seeded chemicals count' AS note, COUNT(*) AS total FROM chemicals;
