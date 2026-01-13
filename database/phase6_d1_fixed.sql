-- ============================================
-- COMPLETE DATABASE RESET & RECREATION SCRIPT
-- ============================================

-- Disable foreign keys temporarily
PRAGMA foreign_keys = OFF;

-- ============================================
-- 1. DROP ALL TABLES (in reverse dependency order)
-- ============================================

DROP TABLE IF EXISTS activity_photos;
DROP TABLE IF EXISTS activity_survey_answers;
DROP TABLE IF EXISTS activity_survey_responses;
DROP TABLE IF EXISTS volunteer_survey_answers;
DROP TABLE IF EXISTS volunteer_survey_responses;
DROP TABLE IF EXISTS student_survey_answers;
DROP TABLE IF EXISTS student_survey_responses;
DROP TABLE IF EXISTS survey_questions;
DROP TABLE IF EXISTS survey_templates;
DROP TABLE IF EXISTS activity_template_components;
DROP TABLE IF EXISTS activity_templates;
DROP TABLE IF EXISTS evergreen_components;
DROP TABLE IF EXISTS activity_approvals;
DROP TABLE IF EXISTS comments;
DROP TABLE IF EXISTS reports;
DROP TABLE IF EXISTS activities;
DROP TABLE IF EXISTS user_schools;
DROP TABLE IF EXISTS user_pilots;
DROP TABLE IF EXISTS pilot_schools;
DROP TABLE IF EXISTS pilot_volunteers;
DROP TABLE IF EXISTS pilots;
DROP TABLE IF EXISTS user_roles;
DROP TABLE IF EXISTS roles;
DROP TABLE IF EXISTS schools;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS audit_logs;

-- ============================================
-- 2. RECREATE ALL TABLES (in correct dependency order)
-- ============================================

-- Re-enable foreign keys
PRAGMA foreign_keys = ON;

-- 2.1 ROLES TABLE (independent, referenced by many)
CREATE TABLE roles (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
);

-- 2.2 USERS TABLE (needs to exist before user_roles and other user-related tables)
CREATE TABLE users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT
);

-- 2.3 USER_ROLES (links users to roles)
CREATE TABLE user_roles (
    user_id TEXT NOT NULL,
    role_id TEXT NOT NULL,
    PRIMARY KEY (user_id, role_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
);

-- 2.4 PILOTS TABLE (referenced by many tables)
CREATE TABLE pilots (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('draft', 'active', 'closed')),
    created_by TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT,
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- 2.5 SCHOOLS TABLE (referenced by activities, user_schools, etc.)
CREATE TABLE schools (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    address TEXT,
    province TEXT,
    district TEXT,
    pilot_id TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT,
    FOREIGN KEY (pilot_id) REFERENCES pilots(id)
);

-- 2.6 USER_PILOTS (junction table for users to pilots)
CREATE TABLE user_pilots (
    user_id TEXT NOT NULL,
    pilot_id TEXT NOT NULL,
    PRIMARY KEY (user_id, pilot_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (pilot_id) REFERENCES pilots(id) ON DELETE CASCADE
);

-- 2.7 USER_SCHOOLS (junction table for volunteers to schools)
CREATE TABLE user_schools (
    user_id TEXT NOT NULL,
    school_id TEXT NOT NULL,
    PRIMARY KEY (user_id, school_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE
);

-- 2.8 EVERGREEN COMPONENTS (9 fixed components)
CREATE TABLE evergreen_components (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 2.9 ACTIVITY TEMPLATES (26 predefined activities)
CREATE TABLE activity_templates (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    purpose TEXT NOT NULL,
    duration_minutes INTEGER,
    materials_needed TEXT,
    facilitator_notes TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT
);

-- 2.10 ACTIVITY TEMPLATE COMPONENTS (junction table)
CREATE TABLE activity_template_components (
    activity_template_id TEXT NOT NULL,
    component_id TEXT NOT NULL,
    PRIMARY KEY (activity_template_id, component_id),
    FOREIGN KEY (activity_template_id) REFERENCES activity_templates(id) ON DELETE CASCADE,
    FOREIGN KEY (component_id) REFERENCES evergreen_components(id) ON DELETE CASCADE
);

-- 2.11 ACTIVITIES TABLE (main activities table - Phase 6 version)
CREATE TABLE activities (
    id TEXT PRIMARY KEY,
    pilot_id TEXT NOT NULL,
    volunteer_id TEXT NOT NULL,
    school_id TEXT NOT NULL,
    activity_template_id TEXT,
    
    -- Coordinator assignment info
    assigned_by TEXT,
    assigned_at TEXT,
    assignment_notes TEXT,
    
    -- Activity details
    title TEXT NOT NULL,
    description TEXT,
    
    -- Scheduling
    scheduled_date TEXT NOT NULL,
    actual_date TEXT,
    
    -- Status flow: draft -> pending -> in_edit/approved/rejected
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN (
        'draft', 'pending', 'in_edit', 'approved', 'rejected'
    )),
    
    -- Volunteer submission details
    volunteer_notes TEXT,
    number_of_participants INTEGER,
    engagement_level TEXT,
    
    -- Coordinator feedback
    coordinator_feedback TEXT,
    
    -- Timestamps
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT,
    
    -- Foreign keys
    FOREIGN KEY (pilot_id) REFERENCES pilots(id),
    FOREIGN KEY (volunteer_id) REFERENCES users(id),
    FOREIGN KEY (school_id) REFERENCES schools(id),
    FOREIGN KEY (activity_template_id) REFERENCES activity_templates(id),
    FOREIGN KEY (assigned_by) REFERENCES users(id)
);

-- 2.12 ACTIVITY APPROVALS
CREATE TABLE activity_approvals (
    id TEXT PRIMARY KEY,
    activity_id TEXT NOT NULL,
    coordinator_id TEXT NOT NULL,
    decision TEXT NOT NULL CHECK (decision IN ('approved', 'rejected', 'edit_requested')),
    comment TEXT,
    decided_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE,
    FOREIGN KEY (coordinator_id) REFERENCES users(id)
);

-- 2.13 COMMENTS TABLE
CREATE TABLE comments (
    id TEXT PRIMARY KEY,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('activity', 'report')),
    entity_id TEXT NOT NULL,
    author_id TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT,
    FOREIGN KEY (author_id) REFERENCES users(id)
);

-- 2.14 REPORTS TABLE
CREATE TABLE reports (
    id TEXT PRIMARY KEY,
    coordinator_id TEXT NOT NULL,
    pilot_id TEXT NOT NULL,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent')),
    content TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (coordinator_id) REFERENCES users(id),
    FOREIGN KEY (pilot_id) REFERENCES pilots(id)
);

-- 2.15 SURVEY TEMPLATES
CREATE TABLE survey_templates (
    id TEXT PRIMARY KEY,
    pilot_id TEXT NOT NULL,
    name TEXT NOT NULL,
    survey_period TEXT NOT NULL CHECK (survey_period IN ('pre', 'post', 'weekly')),
    version INTEGER NOT NULL DEFAULT 1,
    change_reason TEXT NOT NULL,
    created_by TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT,
    FOREIGN KEY (pilot_id) REFERENCES pilots(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- 2.16 SURVEY QUESTIONS
CREATE TABLE survey_questions (
    id TEXT PRIMARY KEY,
    survey_template_id TEXT NOT NULL,
    component_id TEXT,
    question_text TEXT NOT NULL,
    question_type TEXT NOT NULL CHECK (question_type IN (
        'agree_disagree_unsure',
        'scale_1_5',
        'scale_1_10',
        'text',
        'number'
    )),
    order_index INTEGER NOT NULL,
    is_required INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT,
    FOREIGN KEY (survey_template_id) REFERENCES survey_templates(id) ON DELETE CASCADE,
    FOREIGN KEY (component_id) REFERENCES evergreen_components(id)
);

-- 2.17 ACTIVITY SURVEY RESPONSES
CREATE TABLE activity_survey_responses (
    id TEXT PRIMARY KEY,
    activity_id TEXT NOT NULL,
    survey_template_id TEXT NOT NULL,
    submitted_by TEXT NOT NULL,
    submitted_at TEXT DEFAULT CURRENT_TIMESTAMP,
    total_students INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(activity_id, survey_template_id),
    FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE,
    FOREIGN KEY (survey_template_id) REFERENCES survey_templates(id),
    FOREIGN KEY (submitted_by) REFERENCES users(id)
);

-- 2.18 ACTIVITY SURVEY ANSWERS
CREATE TABLE activity_survey_answers (
    id TEXT PRIMARY KEY,
    survey_response_id TEXT NOT NULL,
    question_id TEXT NOT NULL,
    answer TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (survey_response_id) REFERENCES activity_survey_responses(id) ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES survey_questions(id)
);

-- 2.19 STUDENT SURVEY RESPONSES
CREATE TABLE student_survey_responses (
    id TEXT PRIMARY KEY,
    pilot_id TEXT NOT NULL,
    survey_template_id TEXT NOT NULL,
    school_id TEXT NOT NULL,
    submitted_by TEXT NOT NULL,
    submitted_at TEXT DEFAULT CURRENT_TIMESTAMP,
    total_students INTEGER NOT NULL DEFAULT 0,
    grade_level TEXT,
    activity_id TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(pilot_id, survey_template_id, school_id, grade_level),
    FOREIGN KEY (pilot_id) REFERENCES pilots(id),
    FOREIGN KEY (survey_template_id) REFERENCES survey_templates(id),
    FOREIGN KEY (school_id) REFERENCES schools(id),
    FOREIGN KEY (submitted_by) REFERENCES users(id),
    FOREIGN KEY (activity_id) REFERENCES activities(id)
);

-- 2.20 STUDENT SURVEY ANSWERS
CREATE TABLE student_survey_answers (
    id TEXT PRIMARY KEY,
    survey_response_id TEXT NOT NULL,
    question_id TEXT NOT NULL,
    answer TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (survey_response_id) REFERENCES student_survey_responses(id) ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES survey_questions(id)
);

-- 2.21 VOLUNTEER SURVEY RESPONSES
CREATE TABLE volunteer_survey_responses (
    id TEXT PRIMARY KEY,
    volunteer_id TEXT NOT NULL,
    pilot_id TEXT NOT NULL,
    survey_template_id TEXT NOT NULL,
    submitted_at TEXT DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(volunteer_id, pilot_id, survey_template_id),
    FOREIGN KEY (volunteer_id) REFERENCES users(id),
    FOREIGN KEY (pilot_id) REFERENCES pilots(id),
    FOREIGN KEY (survey_template_id) REFERENCES survey_templates(id)
);

-- 2.22 VOLUNTEER SURVEY ANSWERS
CREATE TABLE volunteer_survey_answers (
    id TEXT PRIMARY KEY,
    survey_response_id TEXT NOT NULL,
    question_id TEXT NOT NULL,
    answer TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(survey_response_id, question_id),
    FOREIGN KEY (survey_response_id) REFERENCES volunteer_survey_responses(id) ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES survey_questions(id)
);

-- 2.23 ACTIVITY PHOTOS
CREATE TABLE activity_photos (
    id TEXT PRIMARY KEY,
    activity_id TEXT NOT NULL,
    volunteer_id TEXT NOT NULL,
    r2_key TEXT NOT NULL UNIQUE,
    caption TEXT,
    display_order INTEGER DEFAULT 0,
    uploaded_at TEXT DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT,
    FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE,
    FOREIGN KEY (volunteer_id) REFERENCES users(id)
);

-- 2.24 AUDIT LOGS
CREATE TABLE audit_logs (
    id TEXT PRIMARY KEY,
    actor_id TEXT NOT NULL,
    action TEXT NOT NULL,
    entity_type TEXT,
    entity_id TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (actor_id) REFERENCES users(id)
);

-- 2.25 PILOT SCHOOLS (junction table for pilots to schools)
CREATE TABLE pilot_schools (
    pilot_id TEXT NOT NULL,
    school_id TEXT NOT NULL,
    enrolled_at TEXT DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (pilot_id, school_id),
    FOREIGN KEY (pilot_id) REFERENCES pilots(id) ON DELETE CASCADE,
    FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE
);

-- 2.26 PILOT VOLUNTEERS (junction table for pilots to volunteers)
CREATE TABLE pilot_volunteers (
    pilot_id TEXT NOT NULL,
    volunteer_id TEXT NOT NULL,
    enrolled_at TEXT DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (pilot_id, volunteer_id),
    FOREIGN KEY (pilot_id) REFERENCES pilots(id) ON DELETE CASCADE,
    FOREIGN KEY (volunteer_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================
-- 3. CREATE INDEXES FOR PERFORMANCE
-- ============================================

-- Users indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_deleted ON users(deleted_at);
CREATE INDEX idx_users_created ON users(created_at);

-- Roles indexes
CREATE INDEX idx_roles_name ON roles(name);

-- Pilots indexes
CREATE INDEX idx_pilots_status ON pilots(status);
CREATE INDEX idx_pilots_dates ON pilots(start_date, end_date);
CREATE INDEX idx_pilots_deleted ON pilots(deleted_at);

-- Schools indexes
CREATE INDEX idx_schools_name ON schools(name);
CREATE INDEX idx_schools_pilot ON schools(pilot_id);
CREATE INDEX idx_schools_deleted ON schools(deleted_at);

-- Activities indexes
CREATE INDEX idx_activities_pilot ON activities(pilot_id);
CREATE INDEX idx_activities_volunteer ON activities(volunteer_id);
CREATE INDEX idx_activities_school ON activities(school_id);
CREATE INDEX idx_activities_status ON activities(status);
CREATE INDEX idx_activities_dates ON activities(scheduled_date, actual_date);
CREATE INDEX idx_activities_template ON activities(activity_template_id);
CREATE INDEX idx_activities_assigned ON activities(assigned_by);
CREATE INDEX idx_activities_deleted ON activities(deleted_at);

-- Survey indexes
CREATE INDEX idx_survey_templates_pilot ON survey_templates(pilot_id);
CREATE INDEX idx_survey_templates_period ON survey_templates(survey_period);
CREATE INDEX idx_survey_questions_template ON survey_questions(survey_template_id);
CREATE INDEX idx_survey_questions_order ON survey_questions(order_index);

-- Survey responses indexes
CREATE INDEX idx_activity_surveys_activity ON activity_survey_responses(activity_id);
CREATE INDEX idx_activity_surveys_template ON activity_survey_responses(survey_template_id);
CREATE INDEX idx_student_surveys_pilot ON student_survey_responses(pilot_id);
CREATE INDEX idx_student_surveys_school ON student_survey_responses(school_id);
CREATE INDEX idx_volunteer_surveys_volunteer ON volunteer_survey_responses(volunteer_id);
CREATE INDEX idx_volunteer_surveys_pilot ON volunteer_survey_responses(pilot_id);

-- Activity photos indexes
CREATE INDEX idx_activity_photos_activity ON activity_photos(activity_id);
CREATE INDEX idx_activity_photos_volunteer ON activity_photos(volunteer_id);
CREATE INDEX idx_activity_photos_r2_key ON activity_photos(r2_key);
CREATE INDEX idx_activity_photos_deleted ON activity_photos(deleted_at);

-- Comments indexes
CREATE INDEX idx_comments_entity ON comments(entity_type, entity_id);
CREATE INDEX idx_comments_author ON comments(author_id);
CREATE INDEX idx_comments_deleted ON comments(deleted_at);

-- Reports indexes
CREATE INDEX idx_reports_coordinator ON reports(coordinator_id);
CREATE INDEX idx_reports_pilot ON reports(pilot_id);
CREATE INDEX idx_reports_period ON reports(period_start, period_end);

-- Approval indexes
CREATE INDEX idx_approvals_activity ON activity_approvals(activity_id);
CREATE INDEX idx_approvals_coordinator ON activity_approvals(coordinator_id);

-- Audit logs indexes
CREATE INDEX idx_audit_logs_actor ON audit_logs(actor_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at);

-- Junction table indexes
CREATE INDEX idx_user_pilots_user ON user_pilots(user_id);
CREATE INDEX idx_user_pilots_pilot ON user_pilots(pilot_id);
CREATE INDEX idx_user_schools_user ON user_schools(user_id);
CREATE INDEX idx_user_schools_school ON user_schools(school_id);
CREATE INDEX idx_pilot_schools_pilot ON pilot_schools(pilot_id);
CREATE INDEX idx_pilot_schools_school ON pilot_schools(school_id);
CREATE INDEX idx_pilot_volunteers_pilot ON pilot_volunteers(pilot_id);
CREATE INDEX idx_pilot_volunteers_volunteer ON pilot_volunteers(volunteer_id);

-- ============================================
-- 4. CREATE TRIGGERS FOR AUTO-UPDATES
-- ============================================

-- Trigger for activities updated_at
CREATE TRIGGER IF NOT EXISTS update_activities_timestamp 
AFTER UPDATE ON activities
BEGIN
    UPDATE activities SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- Trigger for users updated_at
CREATE TRIGGER IF NOT EXISTS update_users_timestamp 
AFTER UPDATE ON users
BEGIN
    UPDATE users SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- Trigger for schools updated_at
CREATE TRIGGER IF NOT EXISTS update_schools_timestamp 
AFTER UPDATE ON schools
BEGIN
    UPDATE schools SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- Trigger for comments updated_at
CREATE TRIGGER IF NOT EXISTS update_comments_timestamp 
AFTER UPDATE ON comments
BEGIN
    UPDATE comments SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- Trigger for reports updated_at
CREATE TRIGGER IF NOT EXISTS update_reports_timestamp 
AFTER UPDATE ON reports
BEGIN
    UPDATE reports SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;
PRAGMA foreign_keys = ON;