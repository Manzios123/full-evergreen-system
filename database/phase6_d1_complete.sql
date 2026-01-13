-- ============================
-- INITIAL DATA FOR TESTING
-- ============================
-- Run this before testing APIs
-- Make sure to run well.sql first!

-- Enable foreign keys
PRAGMA foreign_keys = ON;

-- 1. Clear any existing test data (optional)
-- DELETE FROM users WHERE email LIKE '%test%' OR email = 'admin@example.com';

-- 2. Create an admin user with known password
INSERT OR REPLACE INTO users (id, email, full_name, password_hash, is_active, created_at, updated_at)
VALUES (
    'user_admin_001',
    'admin@example.com',
    'System Administrator',
    'ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f', -- password123 hashed with SHA256
    1,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);

-- 3. Assign admin role
DELETE FROM user_roles WHERE user_id = 'user_admin_001';
INSERT OR REPLACE INTO user_roles (user_id, role_id)
VALUES ('user_admin_001', (SELECT id FROM roles WHERE name = 'admin'));

-- 4. Create a test pilot
INSERT OR REPLACE INTO pilots (id, name, description, start_date, end_date, status, created_by, created_at, updated_at)
VALUES (
    'pilot_test_001',
    'Spring 2024 Test Pilot',
    'Test pilot for development and testing',
    DATE('now', '+1 day'),
    DATE('now', '+60 days'),
    'active',
    'user_admin_001',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);

-- 5. Create test schools
INSERT OR REPLACE INTO schools (id, name, province, district, address, pilot_id, created_at, updated_at)
VALUES 
('school_test_001', 'Central Elementary School', 'Province A', 'District 1', '123 Main St', 'pilot_test_001', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('school_test_002', 'Westside High School', 'Province A', 'District 2', '456 Oak Ave', 'pilot_test_001', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- 6. Verify the data
SELECT '=== DATABASE STATUS ===' as Status;

SELECT 'Users:' as TableName, COUNT(*) as Count FROM users WHERE deleted_at IS NULL
UNION ALL
SELECT 'Pilots:', COUNT(*) FROM pilots WHERE deleted_at IS NULL
UNION ALL
SELECT 'Schools:', COUNT(*) FROM schools WHERE deleted_at IS NULL
UNION ALL
SELECT 'Activity Templates:', COUNT(*) FROM activity_templates WHERE deleted_at IS NULL
UNION ALL
SELECT 'Evergreen Components:', COUNT(*) FROM evergreen_components;

SELECT '--- Admin User ---' as Info;
SELECT u.id, u.email, u.full_name, r.name as role, u.is_active
FROM users u
JOIN user_roles ur ON u.id = ur.user_id
JOIN roles r ON ur.role_id = r.id
WHERE u.email = 'admin@example.com' AND u.deleted_at IS NULL;

SELECT '--- Test Pilot ---' as Info;
SELECT id, name, status, start_date, end_date FROM pilots WHERE id = 'pilot_test_001';

SELECT '--- Activity Templates ---' as Info;
SELECT id, name, duration_minutes FROM activity_templates LIMIT 5;