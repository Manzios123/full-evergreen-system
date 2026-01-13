-- 1. Create user_pilots if empty
CREATE TABLE IF NOT EXISTS user_pilots (
  user_id TEXT NOT NULL,
  pilot_id TEXT NOT NULL,
  PRIMARY KEY (user_id, pilot_id)
);

-- 2. Create user_schools if empty  
CREATE TABLE IF NOT EXISTS user_schools (
  user_id TEXT NOT NULL,
  school_id TEXT NOT NULL,
  PRIMARY KEY (user_id, school_id)
);

-- 3. Assign existing users to pilot
INSERT INTO user_pilots (user_id, pilot_id) VALUES
('admin-123', 'pilot-001'),
('coord-123', 'pilot-001'),
('vol-123', 'pilot-001');

-- 4. Create at least one school
INSERT INTO schools (id, name, province, district) VALUES
('school-001', 'Test Elementary School', 'Province A', 'District X');

-- 5. Assign volunteer to school
INSERT INTO user_schools (user_id, school_id) VALUES
('vol-123', 'school-001');