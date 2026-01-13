-- ============================================
-- CORRECTED SEED SCRIPT WITH PROPER ORDER
-- ============================================

-- First, let's make sure all required tables exist
-- (Some might have been created by phase6.sql, but let's ensure)

-- 1. Create evergreen_components table if it doesn't exist
CREATE TABLE IF NOT EXISTS evergreen_components (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 2. Create activity_templates table if it doesn't exist
CREATE TABLE IF NOT EXISTS activity_templates (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    purpose TEXT NOT NULL,
    duration_minutes INTEGER,
    materials_needed TEXT,
    facilitator_notes TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT
);

-- 3. Create activity_template_components table if it doesn't exist
CREATE TABLE IF NOT EXISTS activity_template_components (
    activity_template_id TEXT NOT NULL,
    component_id TEXT NOT NULL,
    PRIMARY KEY (activity_template_id, component_id),
    FOREIGN KEY (activity_template_id) REFERENCES activity_templates(id),
    FOREIGN KEY (component_id) REFERENCES evergreen_components(id)
);

-- 4. Create pilots table if it doesn't exist
CREATE TABLE IF NOT EXISTS pilots (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('draft', 'active', 'closed')),
    created_by TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT
);

-- 5. Create user_pilots table if it doesn't exist
CREATE TABLE IF NOT EXISTS user_pilots (
    user_id TEXT NOT NULL,
    pilot_id TEXT NOT NULL,
    PRIMARY KEY (user_id, pilot_id)
);

-- 6. Create user_schools table if it doesn't exist
CREATE TABLE IF NOT EXISTS user_schools (
    user_id TEXT NOT NULL,
    school_id TEXT NOT NULL,
    PRIMARY KEY (user_id, school_id)
);

-- Now let's insert data in the correct order:

-- ============================
-- PHASE 1: CORE REFERENCE DATA
-- ============================

-- 1. Insert evergreen components
INSERT OR IGNORE INTO evergreen_components (id, name, description) VALUES
('comp_001', 'Self-Awareness', 'Understanding one''s emotions, goals, and values.'),
('comp_002', 'Self-Management', 'The ability to regulate one''s emotions and behaviors.'),
('comp_003', 'Social Awareness', 'Taking on the perspective of others from different backgrounds and using compassion to empathize with them.'),
('comp_004', 'Relationship Skills', 'Establishing and maintaining healthy relationships.'),
('comp_005', 'Responsible Decision-Making', 'Making constructive choices about how to behave across a variety of contexts.'),
('comp_006', 'Interbeing', 'The interconnectedness of all things, particularly between humans and the natural world.'),
('comp_007', 'Ethology', 'The study of animal behavior.'),
('comp_008', 'Depression prevention', 'Activities designed to address symptoms of depression through concrete skills.'),
('comp_009', 'Anxiety prevention', 'Activities designed to address symptoms of anxiety through concrete skills.'),
('comp_010', 'Awe', 'The feeling we get when we are in the presence of something rare which challenges our assumptions about the world.');

-- Check what we inserted
SELECT 'Evergreen components inserted: ' || COUNT(*) as message FROM evergreen_components;

-- ============================
-- PHASE 2: USERS AND ROLES
-- ============================

-- Check existing users
SELECT 'Existing users: ' || COUNT(*) as message FROM users;

-- Insert additional users
INSERT OR IGNORE INTO users (id, email, full_name, password_hash, is_active) VALUES
('admin-456', 'admin2@evergreen.test', 'Secondary Admin', '937e8d5fbb48bd4949536cd65b8d35c426b80d2f830c5c308e2cdec422ae2244', 1),
('coord-456', 'coordinator2@evergreen.test', 'Secondary Coordinator', '937e8d5fbb48bd4949536cd65b8d35c426b80d2f830c5c308e2cdec422ae2244', 1),
('vol-456', 'volunteer2@evergreen.test', 'Secondary Volunteer', '937e8d5fbb48bd4949536cd65b8d35c426b80d2f830c5c308e2cdec422ae2244', 1),
('vol-789', 'volunteer3@evergreen.test', 'Third Volunteer', '937e8d5fbb48bd4949536cd65b8d35c426b80d2f830c5c308e2cdec422ae2244', 1);

-- Assign roles to new users
INSERT OR IGNORE INTO user_roles (user_id, role) VALUES
('admin-456', 'admin'),
('coord-456', 'coordinator'),
('vol-456', 'volunteer'),
('vol-789', 'volunteer');

SELECT 'Total users after insert: ' || COUNT(*) as message FROM users;

-- ============================
-- PHASE 3: PILOTS
-- ============================

-- Check if pilot-001 exists, if not create it
INSERT OR IGNORE INTO pilots (id, name, description, start_date, end_date, status, created_by) VALUES
('pilot-001', 'Spring 2024 Pilot', 'First official pilot program', '2024-03-01', '2024-06-30', 'active', 'admin-123');

-- Create second pilot
INSERT OR IGNORE INTO pilots (id, name, description, start_date, end_date, status, created_by) VALUES
('pilot-002', 'Fall 2024 Pilot', 'Second pilot program for autumn semester', '2024-09-01', '2024-12-15', 'active', 'admin-123');

SELECT 'Pilots inserted: ' || COUNT(*) as message FROM pilots;

-- ============================
-- PHASE 4: ASSIGN USERS TO PILOTS
-- ============================

-- Assign existing users to pilots
INSERT OR IGNORE INTO user_pilots (user_id, pilot_id) VALUES
('admin-123', 'pilot-001'),
('coord-123', 'pilot-001'),
('vol-123', 'pilot-001'),
('admin-456', 'pilot-002'),
('coord-456', 'pilot-002'),
('vol-456', 'pilot-002'),
('vol-789', 'pilot-001');

SELECT 'User-pilot assignments: ' || COUNT(*) as message FROM user_pilots;

-- ============================
-- PHASE 5: SCHOOLS
-- ============================

-- Create additional schools
INSERT OR IGNORE INTO schools (id, name, province, district) VALUES
('school-002', 'Springfield High School', 'Province B', 'District Y'),
('school-003', 'Riverdale Middle School', 'Province A', 'District Z'),
('school-004', 'Maple Elementary School', 'Province C', 'District X');

-- Assign volunteers to schools
INSERT OR IGNORE INTO user_schools (user_id, school_id) VALUES
('vol-123', 'school-001'),
('vol-123', 'school-002'),
('vol-456', 'school-003'),
('vol-789', 'school-004');

SELECT 'Total schools: ' || COUNT(*) as message FROM schools;

-- ============================
-- PHASE 6: LINK TEMPLATES TO COMPONENTS
-- ============================

-- First, make sure we have activity templates (they should exist from phase6.sql)
SELECT 'Activity templates count: ' || COUNT(*) as message FROM activity_templates;

-- Now link templates to components
INSERT OR IGNORE INTO activity_template_components (activity_template_id, component_id) VALUES
-- Meditation activities
('act_001', 'comp_001'), ('act_001', 'comp_002'),
-- Gratitude Journal
('act_002', 'comp_001'), ('act_002', 'comp_003'),
-- Pass the Cup
('act_003', 'comp_004'), ('act_003', 'comp_003'),
-- Hide & Seek
('act_004', 'comp_002'), ('act_004', 'comp_009'),
-- Mindful Bottle
('act_005', 'comp_002'), ('act_005', 'comp_009'),
-- Animal-related activities
('act_010', 'comp_007'), ('act_010', 'comp_010'),
('act_016', 'comp_007'), ('act_016', 'comp_004'),
('act_017', 'comp_007'), ('act_017', 'comp_002'),
('act_018', 'comp_007'), ('act_018', 'comp_003'),
('act_020', 'comp_007'), ('act_020', 'comp_001'),
('act_025', 'comp_007'), ('act_025', 'comp_010'),
('act_026', 'comp_007'), ('act_026', 'comp_006');

SELECT 'Template-component links: ' || COUNT(*) as message FROM activity_template_components;

-- ============================
-- PHASE 7: CREATE ACTIVITIES
-- ============================

-- First, make sure activities table has the correct structure
-- Check if pilot_id column exists
PRAGMA table_info(activities);

-- Insert activities (all scheduled dates are Wednesdays)
INSERT OR IGNORE INTO activities (
    id, pilot_id, volunteer_id, school_id, title, description, 
    scheduled_date, status, created_at
) VALUES
-- Activity 1: Draft activity
('activity-001', 'pilot-001', 'vol-123', 'school-001', 
 'Mindfulness Introduction', 'First session introducing mindfulness to students',
 '2024-01-17', 'draft', CURRENT_TIMESTAMP),

-- Activity 2: Pending approval
('activity-002', 'pilot-001', 'vol-123', 'school-001',
 'Gratitude Practice Session', 'Students practice expressing gratitude',
 '2024-01-10', 'pending', CURRENT_TIMESTAMP),

-- Activity 3: Approved activity  
('activity-003', 'pilot-001', 'vol-123', 'school-002',
 'Trust Building Workshop', 'Building trust among students through cup passing activity',
 '2023-12-27', 'approved', CURRENT_TIMESTAMP),

-- Activity 4: Needs edit
('activity-004', 'pilot-001', 'vol-789', 'school-004',
 'Gorilla Conservation Talk', 'Learning about mountain gorillas and conservation efforts',
 '2024-01-24', 'in_edit', CURRENT_TIMESTAMP),

-- Activity 5: Rejected activity
('activity-005', 'pilot-001', 'vol-456', 'school-003',
 'Emotional Settling Demo', 'Demonstrating how emotions settle like glitter in a bottle',
 '2023-12-20', 'rejected', CURRENT_TIMESTAMP),

-- Activity 6: For second pilot
('activity-006', 'pilot-002', 'vol-456', 'school-003',
 'Emotional Hills Exercise', 'Mapping emotional states through hills visualization',
 '2024-09-11', 'draft', CURRENT_TIMESTAMP);

-- Update activities with additional fields if they exist
-- Check if activity_template_id column exists
UPDATE activities SET activity_template_id = 'act_001' WHERE id = 'activity-001';
UPDATE activities SET activity_template_id = 'act_002' WHERE id = 'activity-002';
UPDATE activities SET activity_template_id = 'act_003' WHERE id = 'activity-003';
UPDATE activities SET activity_template_id = 'act_010' WHERE id = 'activity-004';
UPDATE activities SET activity_template_id = 'act_005' WHERE id = 'activity-005';
UPDATE activities SET activity_template_id = 'act_006' WHERE id = 'activity-006';

-- Add volunteer notes and other details
UPDATE activities SET 
    volunteer_notes = 'Preparing materials',
    updated_at = CURRENT_TIMESTAMP 
WHERE id = 'activity-001';

UPDATE activities SET 
    volunteer_notes = 'Students were engaged and shared personal stories',
    number_of_participants = 25,
    engagement_level = 'high',
    actual_date = '2024-01-10',
    updated_at = CURRENT_TIMESTAMP 
WHERE id = 'activity-002';

UPDATE activities SET 
    volunteer_notes = 'Excellent participation, students learned about trust',
    number_of_participants = 30,
    engagement_level = 'high',
    actual_date = '2023-12-27',
    coordinator_feedback = 'Well executed. Students showed improved teamwork.',
    updated_at = CURRENT_TIMESTAMP 
WHERE id = 'activity-003';

UPDATE activities SET 
    volunteer_notes = 'Need more visual aids for next time',
    number_of_participants = 20,
    engagement_level = 'medium',
    actual_date = '2024-01-24',
    coordinator_feedback = 'Please add more details about student engagement metrics.',
    updated_at = CURRENT_TIMESTAMP 
WHERE id = 'activity-004';

UPDATE activities SET 
    volunteer_notes = 'Technical issues with materials',
    number_of_participants = 15,
    engagement_level = 'low',
    actual_date = '2023-12-20',
    coordinator_feedback = 'Activity did not meet learning objectives. Please revise approach.',
    updated_at = CURRENT_TIMESTAMP 
WHERE id = 'activity-005';

UPDATE activities SET 
    volunteer_notes = 'Preparing emotion cards',
    updated_at = CURRENT_TIMESTAMP 
WHERE id = 'activity-006';

SELECT 'Activities created: ' || COUNT(*) as message FROM activities;

-- ============================
-- PHASE 8: SURVEY SYSTEM
-- ============================

-- First create survey-related tables if they don't exist
CREATE TABLE IF NOT EXISTS survey_templates (
    id TEXT PRIMARY KEY,
    pilot_id TEXT NOT NULL,
    name TEXT NOT NULL,
    survey_period TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1,
    change_reason TEXT NOT NULL,
    created_by TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS survey_questions (
    id TEXT PRIMARY KEY,
    survey_template_id TEXT NOT NULL,
    component_id TEXT,
    question_text TEXT NOT NULL,
    question_type TEXT NOT NULL,
    order_index INTEGER NOT NULL,
    is_required INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS activity_survey_responses (
    id TEXT PRIMARY KEY,
    activity_id TEXT NOT NULL,
    survey_template_id TEXT NOT NULL,
    submitted_by TEXT NOT NULL,
    total_students INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS activity_survey_answers (
    id TEXT PRIMARY KEY,
    survey_response_id TEXT NOT NULL,
    question_id TEXT NOT NULL,
    answer TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Insert survey templates
INSERT OR IGNORE INTO survey_templates (id, pilot_id, name, survey_period, version, change_reason, created_by) VALUES
('survey-template-001', 'pilot-001', 'Post-Activity Volunteer Survey', 'post', 1, 'Initial version for pilot 1', 'admin-123'),
('survey-template-002', 'pilot-001', 'Student Pre-Assessment', 'pre', 1, 'Baseline assessment', 'admin-123'),
('survey-template-003', 'pilot-001', 'Student Post-Assessment', 'post', 1, 'Post-intervention assessment', 'admin-123'),
('survey-template-004', 'pilot-002', 'Volunteer Feedback Form', 'post', 1, 'Initial version for pilot 2', 'admin-123');

-- Insert survey questions
INSERT OR IGNORE INTO survey_questions (id, survey_template_id, component_id, question_text, question_type, order_index, is_required) VALUES
-- Questions for Post-Activity Volunteer Survey
('q-001', 'survey-template-001', 'comp_001', 'How well did students demonstrate self-awareness during the activity?', 'scale_1_5', 1, 1),
('q-002', 'survey-template-001', 'comp_002', 'To what extent were students able to manage their emotions?', 'scale_1_5', 2, 1),
('q-003', 'survey-template-001', NULL, 'What was the overall engagement level of students?', 'scale_1_10', 3, 1),
('q-004', 'survey-template-001', NULL, 'Additional comments or observations:', 'text', 4, 0);

-- Insert survey responses
INSERT OR IGNORE INTO activity_survey_responses (id, activity_id, survey_template_id, submitted_by, total_students) VALUES
('survey-resp-001', 'activity-003', 'survey-template-001', 'vol-123', 30);

-- Insert survey answers
INSERT OR IGNORE INTO activity_survey_answers (id, survey_response_id, question_id, answer) VALUES
('ans-001', 'survey-resp-001', 'q-001', '4'),
('ans-002', 'survey-resp-001', 'q-002', '5'),
('ans-003', 'survey-resp-001', 'q-003', '8'),
('ans-004', 'survey-resp-001', 'q-004', '"Students were very engaged and participated actively. The trust exercise was particularly effective."');

SELECT 'Survey templates: ' || COUNT(*) as message FROM survey_templates;
SELECT 'Survey questions: ' || COUNT(*) as message FROM survey_questions;
SELECT 'Survey responses: ' || COUNT(*) as message FROM activity_survey_responses;

-- ============================
-- PHASE 9: ACTIVITY PHOTOS
-- ============================

CREATE TABLE IF NOT EXISTS activity_photos (
    id TEXT PRIMARY KEY,
    activity_id TEXT NOT NULL,
    volunteer_id TEXT NOT NULL,
    r2_key TEXT NOT NULL UNIQUE,
    caption TEXT,
    display_order INTEGER DEFAULT 0,
    uploaded_at TEXT DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT
);

INSERT OR IGNORE INTO activity_photos (id, activity_id, volunteer_id, r2_key, caption, display_order) VALUES
('photo-001', 'activity-003', 'vol-123', 'activity-003-photo1.jpg', 'Students participating in trust exercise', 1),
('photo-002', 'activity-003', 'vol-123', 'activity-003-photo2.jpg', 'Group discussion after activity', 2),
('photo-003', 'activity-002', 'vol-123', 'activity-002-photo1.jpg', 'Gratitude journal sharing', 1);

SELECT 'Activity photos: ' || COUNT(*) as message FROM activity_photos;

-- ============================
-- FINAL SUMMARY
-- ============================

SELECT '=== DATABASE SEEDING COMPLETE ===' as message;
SELECT 'Total users: ' || COUNT(*) as summary FROM users;
SELECT 'Total activities: ' || COUNT(*) as summary FROM activities;
SELECT 'Total pilots: ' || COUNT(*) as summary FROM pilots;
SELECT 'Total schools: ' || COUNT(*) as summary FROM schools;
SELECT 'Total activity templates: ' || COUNT(*) as summary FROM activity_templates;
SELECT 'Total survey responses: ' || COUNT(*) as summary FROM activity_survey_responses;
SELECT 'Total photos: ' || COUNT(*) as summary FROM activity_photos;