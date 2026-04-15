-- =====================================================
-- QCC Marketing App - Populate Ranks Table with COCOBOD Positions
-- Script 33: Insert all COCOBOD ranks/positions
-- =====================================================

-- Clear existing ranks (optional - comment out if you want to keep existing data)
-- TRUNCATE TABLE ranks CASCADE;

-- Insert all COCOBOD ranks/positions
INSERT INTO ranks (name, level) VALUES
('Director', 1),
('Deputy Director', 2),
('Managing Director', 3),
('Deputy Managing Director', 4),
('Executive Director', 5),
('Assistant Officer', 6),
('Officer', 7),
('Senior Officer', 8),
('Principal Officer', 9),
('Audit Manager', 10),
('Deputy Audit Manager', 11),
('Deputy Accounts Manager', 12),
('Accounts Officer', 13),
('Estate Manager', 14),
('Deputy Estate Manager', 15),
('Principal Works Superintendent', 16),
('Works Superintendent', 17),
('Civil Works Manager', 18),
('Deputy Civil Works Manager', 19),
('Human Resources Manager', 20),
('Deputy HR Manager', 21),
('HR Secretary', 22),
('Legal Manager', 23),
('Marketing/Public Relations Officer', 24),
('Deputy Marketing/Public Relations Manager', 25),
('Research Manager', 26),
('Deputy Research Manager', 27),
('Senior Administration Officer', 28),
('Principal Administration Officer', 29),
('Senior Estate Officer', 30),
('Senior Medical Manager', 31),
('Quality Control Manager', 32),
('Deputy Quality Control Manager', 33),
('Training School Head', 34),
('Headmaster', 35),
('Security Officer', 36),
('Senior Caretaker', 37),
('Labourer', 38),
('Financial Secretary', 39),
('Board Chairman', 40),
('Board Member', 41),
('Board Secretary', 42),
('Chief Executive Officer', 43),
('Management Representative', 44),
('Secretary', 45)
ON CONFLICT (name) DO NOTHING;

-- Display success message
DO $$
DECLARE
  rank_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO rank_count FROM ranks;
  
  RAISE NOTICE '==============================================';
  RAISE NOTICE 'Ranks Population Complete!';
  RAISE NOTICE '==============================================';
  RAISE NOTICE 'Total ranks in table: %', rank_count;
  RAISE NOTICE '';
  RAISE NOTICE 'Ranks inserted (45 positions):';
  RAISE NOTICE '  - Director, Deputy Director, Managing Director';
  RAISE NOTICE '  - Executive Director, Deputy Managing Director';
  RAISE NOTICE '  - Various Officers (Assistant, Senior, Principal)';
  RAISE NOTICE '  - Managers (Audit, HR, Estate, Civil Works, etc.)';
  RAISE NOTICE '  - Quality Control positions';
  RAISE NOTICE '  - Board positions (Chairman, Member, Secretary)';
  RAISE NOTICE '  - Executive positions (CEO, CFO, etc.)';
  RAISE NOTICE '  - Support staff (Security, Caretaker, Labourer)';
  RAISE NOTICE '';
  RAISE NOTICE 'Next Steps:';
  RAISE NOTICE '1. Verify: SELECT * FROM ranks ORDER BY level;';
  RAISE NOTICE '2. Test API: http://localhost:3000/api/lookup/ranks';
  RAISE NOTICE '3. Test dropdown in pest control form';
  RAISE NOTICE '==============================================';
END $$;
