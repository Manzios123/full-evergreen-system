-- =========================
-- PHASE 6 EXTENSIONS - CLOUDFLARE D1 (SQLite)
-- =========================

-- Enable foreign keys (SQLite specific)
PRAGMA foreign_keys = ON;

-- =========================
-- 1. PILOTS (Organization-wide time windows)
-- =========================

CREATE TABLE IF NOT EXISTS pilots (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    start_date TEXT NOT NULL,  -- ISO8601 date string
    end_date TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('draft', 'active', 'closed')),
    created_by TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT,
    FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS pilot_schools (
    pilot_id TEXT NOT NULL,
    school_id TEXT NOT NULL,
    enrolled_at TEXT DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (pilot_id, school_id),
    FOREIGN KEY (pilot_id) REFERENCES pilots(id),
    FOREIGN KEY (school_id) REFERENCES schools(id)
);

CREATE TABLE IF NOT EXISTS pilot_volunteers (
    pilot_id TEXT NOT NULL,
    volunteer_id TEXT NOT NULL,
    enrolled_at TEXT DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (pilot_id, volunteer_id),
    FOREIGN KEY (pilot_id) REFERENCES pilots(id),
    FOREIGN KEY (volunteer_id) REFERENCES users(id)
);

-- =========================
-- 2. EVERGREEN COMPONENTS (9 fixed components)
-- =========================

CREATE TABLE IF NOT EXISTS evergreen_components (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- =========================
-- 3. ACTIVITY TEMPLATES (26 predefined activities)
-- =========================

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

CREATE TABLE IF NOT EXISTS activity_template_components (
    activity_template_id TEXT NOT NULL,
    component_id TEXT NOT NULL,
    PRIMARY KEY (activity_template_id, component_id),
    FOREIGN KEY (activity_template_id) REFERENCES activity_templates(id),
    FOREIGN KEY (component_id) REFERENCES evergreen_components(id)
);

-- =========================
-- 4. MODIFY EXISTING ACTIVITIES TABLE
-- =========================

-- First, let's check and rename activity_date to scheduled_date if needed
-- Note: In D1/SQLite, we need to create a new table and copy data
-- Let's create a new activities table with the updated schema

-- Create a temporary backup of the old activities if it exists
CREATE TABLE IF NOT EXISTS activities_old AS SELECT * FROM activities;

-- Drop the old activities table
DROP TABLE IF EXISTS activities;

-- Create new activities table with Phase 6 schema
CREATE TABLE activities (
    id TEXT PRIMARY KEY,
    pilot_id TEXT NOT NULL,
    volunteer_id TEXT NOT NULL,
    school_id TEXT NOT NULL,
    activity_template_id TEXT NOT NULL,
    
    -- Coordinator assignment info
    assigned_by TEXT,
    assigned_at TEXT,
    assignment_notes TEXT,
    
    -- Activity details
    title TEXT NOT NULL,
    description TEXT,
    
    -- Scheduling (renamed from activity_date)
    scheduled_date TEXT NOT NULL,
    actual_date TEXT,
    
    -- Updated status flow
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

-- Copy data from old table if it exists (with mapping)
INSERT OR IGNORE INTO activities (
    id, volunteer_id, school_id, title, description, 
    scheduled_date, status, created_at, updated_at
)
SELECT 
    id, volunteer_id, school_id, title, description,
    activity_date, status, created_at, updated_at
FROM activities_old;

-- Drop the temporary backup
DROP TABLE IF EXISTS activities_old;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_activities_pilot ON activities(pilot_id);
CREATE INDEX IF NOT EXISTS idx_activities_volunteer ON activities(volunteer_id);
CREATE INDEX IF NOT EXISTS idx_activities_status ON activities(status);
CREATE INDEX IF NOT EXISTS idx_activities_scheduled_date ON activities(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_activities_assigned_by ON activities(assigned_by);

-- =========================
-- 5. SURVEY SYSTEM (Pilot-specific, with pre/post periods)
-- =========================

CREATE TABLE IF NOT EXISTS survey_templates (
    id TEXT PRIMARY KEY,
    pilot_id TEXT NOT NULL,
    name TEXT NOT NULL,
    survey_period TEXT NOT NULL CHECK (survey_period IN ('pre', 'post', 'weekly')),
    version INTEGER NOT NULL DEFAULT 1,
    change_reason TEXT NOT NULL,
    created_by TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT,
    UNIQUE(pilot_id, name, survey_period, version),
    FOREIGN KEY (pilot_id) REFERENCES pilots(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS survey_questions (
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
    FOREIGN KEY (survey_template_id) REFERENCES survey_templates(id),
    FOREIGN KEY (component_id) REFERENCES evergreen_components(id)
);

-- =========================
-- 6. SURVEY RESPONSES
-- =========================

CREATE TABLE IF NOT EXISTS activity_survey_responses (
    id TEXT PRIMARY KEY,
    activity_id TEXT NOT NULL,
    survey_template_id TEXT NOT NULL,
    submitted_by TEXT NOT NULL,
    submitted_at TEXT DEFAULT CURRENT_TIMESTAMP,
    total_students INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(activity_id, survey_template_id),
    FOREIGN KEY (activity_id) REFERENCES activities(id),
    FOREIGN KEY (survey_template_id) REFERENCES survey_templates(id),
    FOREIGN KEY (submitted_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS student_survey_responses (
    id TEXT PRIMARY KEY,
    pilot_id TEXT NOT NULL,
    survey_template_id TEXT NOT NULL,
    school_id TEXT NOT NULL,
    submitted_by TEXT NOT NULL,
    submitted_at TEXT DEFAULT CURRENT_TIMESTAMP,
    total_students INTEGER NOT NULL DEFAULT 0,
    grade_level TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(pilot_id, survey_template_id, school_id, grade_level),
    FOREIGN KEY (pilot_id) REFERENCES pilots(id),
    FOREIGN KEY (survey_template_id) REFERENCES survey_templates(id),
    FOREIGN KEY (school_id) REFERENCES schools(id),
    FOREIGN KEY (submitted_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS student_response_aggregations (
    id TEXT PRIMARY KEY,
    student_survey_response_id TEXT NOT NULL,
    question_id TEXT NOT NULL,
    agree_count INTEGER DEFAULT 0,
    disagree_count INTEGER DEFAULT 0,
    unsure_count INTEGER DEFAULT 0,
    scale_1_count INTEGER DEFAULT 0,
    scale_2_count INTEGER DEFAULT 0,
    scale_3_count INTEGER DEFAULT 0,
    scale_4_count INTEGER DEFAULT 0,
    scale_5_count INTEGER DEFAULT 0,
    scale_1_10_values TEXT,
    text_snippets TEXT,
    total_responses INTEGER NOT NULL DEFAULT 0,
    UNIQUE(student_survey_response_id, question_id),
    FOREIGN KEY (student_survey_response_id) REFERENCES student_survey_responses(id),
    FOREIGN KEY (question_id) REFERENCES survey_questions(id)
);

CREATE TABLE IF NOT EXISTS volunteer_survey_responses (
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

CREATE TABLE IF NOT EXISTS volunteer_survey_answers (
    id TEXT PRIMARY KEY,
    response_id TEXT NOT NULL,
    question_id TEXT NOT NULL,
    agree_disagree_answer TEXT CHECK (agree_disagree_answer IN ('agree', 'disagree', 'unsure')),
    scale_answer INTEGER,
    text_answer TEXT,
    number_answer INTEGER,
    UNIQUE(response_id, question_id),
    FOREIGN KEY (response_id) REFERENCES volunteer_survey_responses(id),
    FOREIGN KEY (question_id) REFERENCES survey_questions(id)
);

-- =========================
-- 7. PHOTOS (R2 references)
-- =========================

CREATE TABLE IF NOT EXISTS activity_photos (
    id TEXT PRIMARY KEY,
    activity_id TEXT NOT NULL,
    volunteer_id TEXT NOT NULL,
    r2_key TEXT NOT NULL UNIQUE,
    caption TEXT,
    display_order INTEGER DEFAULT 0,
    uploaded_at TEXT DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT,
    FOREIGN KEY (activity_id) REFERENCES activities(id),
    FOREIGN KEY (volunteer_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_activity_photos_activity ON activity_photos(activity_id);
CREATE INDEX IF NOT EXISTS idx_activity_photos_r2_key ON activity_photos(r2_key);

-- =========================
-- 8. SEED DATA
-- =========================

-- Insert the 9 Evergreen Components
INSERT OR IGNORE INTO evergreen_components (id, name, description) VALUES
('comp_001', 'Self-Awareness', 'Understanding one''s emotions, goals, and values.'),
('comp_002', 'Self-Management', 'The ability to regulate one''s emotions and behaviors.'),
('comp_003', 'Social Awareness', 'Taking on the perspective of others from different backgrounds and using compassion to empathize with them.'),
('comp_004', 'Relationship Skills', 'Establishing and maintaining healthy relationships.'),
('comp_005', 'Responsible Decision-Making', 'Making constructive choices about how to behave across a variety of contexts.'),
('comp_006', 'Interbeing', 'A term coined by the Buddhist monk Thich Nhat Hanh which refers to the interconnectedness of all things, particularly the interconnectedness between humans and the natural world.'),
('comp_007', 'Ethology', 'The study of animal behavior.'),
('comp_008', 'Depression prevention', 'Activities designed to address the symptoms of depression such as sadness and loss of interest in things one usually enjoys through concrete skills.'),
('comp_009', 'Anxiety prevention', 'Activities designed to address the symptoms of anxiety such as worry and fears about future events through concrete skills.'),
('comp_010', 'Awe', 'The feeling we get when we are in the presence of something rare which challenges our assumptions about the world.');

-- Insert 26 Activity Templates
INSERT OR IGNORE INTO activity_templates (id, name, purpose, duration_minutes, materials_needed) VALUES
('act_001', 'Lights Inside Meditation', 'Promote self-awareness through meditation', 15, 'Quiet space'),
('act_002', 'Gratitude Journal', 'Develop gratitude and positive reflection', 20, 'Journals, pens'),
('act_003', 'Pass the Cup', 'Build trust and communication', 30, 'Cup, open space'),
('act_004', 'Hide & Seek', 'Teach emotional regulation through play', 25, 'Open space'),
('act_005', 'Mindful Bottle', 'Demonstrate emotional settling', 20, 'Clear bottle, glitter, water'),
('act_006', 'Hills of Emotions', 'Identify and navigate emotional states', 30, 'Paper, markers'),
('act_007', 'Figure vs. Ground', 'Develop perspective-taking skills', 25, 'Optical illusion images'),
('act_008', 'Worthy People to Admire', 'Identify positive role models', 30, 'Paper, pens'),
('act_009', 'Telephone', 'Practice active listening', 20, 'None'),
('act_010', 'Mountain Gorilla', 'Learn about empathy and conservation', 40, 'Pictures of gorillas'),
('act_011', 'Compliment Corner', 'Build positive peer relationships', 25, 'Paper, tape'),
('act_012', 'Shine for you', 'Celebrate individual strengths', 30, 'Paper, markers'),
('act_013', 'Counting to 10', 'Develop impulse control', 15, 'None'),
('act_014', 'R&S Group Contract', 'Establish group norms and accountability', 45, 'Large paper, markers'),
('act_015', 'Break the Whole', 'Understand systems thinking', 35, 'Various objects'),
('act_016', 'Chimpanzee: Reconciliation', 'Learn conflict resolution from chimpanzees', 30, 'Chimpanzee video/images'),
('act_017', 'Octopus: Mindfulness', 'Learn mindfulness from octopus behavior', 25, 'Octopus facts/images'),
('act_018', 'Dog: Empathy', 'Understand empathy through dog behavior', 30, 'Dog stories/images'),
('act_019', 'Importance of Play', 'Learn about play for mental health', 35, 'Play materials'),
('act_020', 'The savanna Elephant', 'Understand emotional intelligence in elephants', 40, 'Elephant facts/images'),
('act_021', 'Patterns in Nature', 'Find comfort in natural patterns', 30, 'Nature items'),
('act_022', 'Worry Box', 'Externalize and manage worries', 25, 'Box, paper, pens'),
('act_023', 'Calming Spot', 'Create personal calming space', 30, 'Various calming items'),
('act_024', 'A Breath of Fresh air', 'Practice breathing techniques', 20, 'None'),
('act_025', 'Dr. Jane & Wounda', 'Learn about conservation and connection', 45, 'Video/story of Dr. Jane Goodall'),
('act_026', 'The African Forest Elephant', 'Understand ecosystem interconnectedness', 40, 'Elephant facts/images');

-- =========================
-- 9. VIEWS (SQLite doesn't support CHECK constraints in views)
-- =========================

-- Note: D1 has limited view support. We'll create these as utility queries instead
-- We'll handle these in the application code

-- =========================
-- 10. TRIGGER FOR UPDATED_AT (Optional but recommended)
-- =========================

CREATE TRIGGER IF NOT EXISTS update_activities_timestamp 
AFTER UPDATE ON activities
BEGIN
    UPDATE activities SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- =========================
-- END OF PHASE 6 EXTENSIONS
-- =========================