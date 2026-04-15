-- Populate ranks table with QCC/COCOBOD organizational hierarchy
-- Higher level numbers indicate higher ranks in the organization

-- Clear existing ranks (optional - remove if you want to keep existing data)
DELETE FROM ranks;

-- Reset the sequence
ALTER SEQUENCE ranks_id_seq RESTART WITH 1;

-- Insert ranks with hierarchical levels
INSERT INTO ranks (name, level, created_at) VALUES
-- Top Management (Level 100-95)
('Managing Director', 100, NOW()),
('Former Managing Director', 100, NOW()),
('Acting Managing Director', 100, NOW()),
('Deputy Managing Director', 95, NOW()),
('Former Deputy Managing Director, QCC', 95, NOW()),

-- Executive Leadership (Level 90-85)
('Chief Executive Officer – Ghana Cocoa Board', 90, NOW()),
('Executive Director', 90, NOW()),
('Board Chairman', 88, NOW()),
('Board Member', 87, NOW()),
('Board Secretary', 86, NOW()),

-- Directors (Level 80-75)
('Director', 80, NOW()),
('Ex Director of Scholarship', 80, NOW()),
('Ex. Director, Research (COCOBOD)', 80, NOW()),
('DHR Director', 80, NOW()),
('Deputy Director', 75, NOW()),
('Deputy Director, Research', 75, NOW()),
('Deputy Director, Estates', 75, NOW()),
('Deputy Director, Finance (COCOBOD)', 75, NOW()),
('Deputy Director, Human Resources', 75, NOW()),
('DDHR', 75, NOW()),
('Ex Dep. C.E Operations', 75, NOW()),

-- Senior Management (Level 70-65)
('Senior Manager', 70, NOW()),
('Regional Manager – Ashanti Region', 70, NOW()),
('Regional Manager, Kaase Port', 70, NOW()),
('Audit Manager', 68, NOW()),
('Civil Works Manager', 68, NOW()),
('Estate Manager', 68, NOW()),
('Human Resources Manager', 68, NOW()),
('Legal Manager', 68, NOW()),
('Quality Control Manager', 68, NOW()),
('Quality Assurance Manager', 68, NOW()),
('Research Manager', 68, NOW()),
('Former Manager', 68, NOW()),
('FMR. Human Resource Manage', 68, NOW()),

-- Deputy Management (Level 60-55)
('Deputy Civil Works Manager (COCOBOD)', 60, NOW()),
('Deputy Accounts Manager', 60, NOW()),
('Deputy Audit Manager', 60, NOW()),
('Deputy Audit Manager 2', 60, NOW()),
('Deputy Manager', 60, NOW()),
('Deputy Manager, Human Resources', 60, NOW()),
('Deputy Marketing/Public Relations Manager', 60, NOW()),
('Deputy Procurement Manager', 60, NOW()),
('Deputy Quality Control Manager', 60, NOW()),
('Deputy Quality Control Manager (Training School)', 60, NOW()),
('Deputy Research Manager', 60, NOW()),
('DHRM', 60, NOW()),

-- Senior Officers (Level 55-50)
('Senior Officer', 55, NOW()),
('Senior Administration Officer', 55, NOW()),
('Senior Estate Officer', 55, NOW()),
('Senior I.S. Officer', 55, NOW()),
('Senior Medical Manager', 55, NOW()),

-- Principal Officers (Level 50-45)
('Principal Officer', 50, NOW()),
('Principal Administration Officer', 50, NOW()),
('Principal I.S. Officer', 50, NOW()),
('Principal Works Superintendent', 50, NOW()),

-- Officers and Specialists (Level 45-40)
('Officer', 45, NOW()),
('Marketing/Public Relations Officer', 45, NOW()),
('Public Affairs Officer', 45, NOW()),
('Ex Officer', 45, NOW()),
('Assistant Officer', 40, NOW()),

-- Administrative and Support (Level 35-30)
('Administrator', 35, NOW()),
('Secretary', 35, NOW()),
('HR Secretary', 35, NOW()),
('PF Secretary', 35, NOW()),
('Financial Secretary (QUACOSSA)', 35, NOW()),
('Headmaster', 32, NOW()),
('Works Superintendent', 30, NOW()),

-- Operational Staff (Level 25-20)
('Management Representative', 25, NOW()),
('Security Department', 25, NOW()),
('Labourer', 20, NOW()),

-- Special Positions and Committees (Level 15-10)
('Christmas Committee', 15, NOW()),
('Richjoy Lodge', 15, NOW()),
('Kasoa Polyclinic', 15, NOW()),
('CHED', 15, NOW()),
('QCC', 15, NOW()),
('QOP', 15, NOW())

ON CONFLICT (name) DO NOTHING;

-- Verify the insertion
SELECT COUNT(*) as total_ranks FROM ranks;
SELECT name, level FROM ranks ORDER BY level DESC, name;
