$resetScript = @"
-- Disable foreign key checks
PRAGMA foreign_keys = OFF;

-- Drop all survey-related tables in reverse dependency order
DROP TABLE IF EXISTS activity_survey_answers;
DROP TABLE IF EXISTS activity_survey_responses;
DROP TABLE IF EXISTS student_survey_answers;
DROP TABLE IF EXISTS student_survey_responses;
DROP TABLE IF EXISTS volunteer_survey_answers;
DROP TABLE IF EXISTS volunteer_survey_responses;
DROP TABLE IF EXISTS survey_questions;
DROP TABLE IF EXISTS survey_templates;

-- Recreate survey_templates with correct constraints
CREATE TABLE survey_templates (
    id TEXT PRIMARY KEY,
    pilot_id TEXT NOT NULL,
    name TEXT NOT NULL,
    survey_type TEXT NOT NULL CHECK (survey_type IN ('student', 'volunteer', 'activity_monitoring')),
    survey_period TEXT NOT NULL CHECK (survey_period IN ('pre_activity', 'post_activity', 'mid_pilot', 'end_pilot')),
    version INTEGER NOT NULL DEFAULT 1,
    change_reason TEXT NOT NULL,
    created_by TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT,
    FOREIGN KEY (pilot_id) REFERENCES pilots(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- Recreate survey_questions with correct constraints
CREATE TABLE survey_questions (
    id TEXT PRIMARY KEY,
    survey_template_id TEXT NOT NULL,
    component_id TEXT,
    question_text TEXT NOT NULL,
    question_type TEXT NOT NULL CHECK (question_type IN (
        'text', 'number', 'choice', 'rating', 'checkbox', 'radio', 'scale_1_5', 'scale_1_10', 'agree_disagree_unsure'
    )),
    order_index INTEGER NOT NULL,
    is_required INTEGER DEFAULT 1,
    options TEXT,
    validation_rules TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT,
    FOREIGN KEY (survey_template_id) REFERENCES survey_templates(id) ON DELETE CASCADE,
    FOREIGN KEY (component_id) REFERENCES evergreen_components(id)
);

-- Recreate the response tables
CREATE TABLE activity_survey_responses (
    id TEXT PRIMARY KEY,
    activity_id TEXT NOT NULL,
    survey_template_id TEXT NOT NULL,
    submitted_by TEXT NOT NULL,
    total_students INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE,
    FOREIGN KEY (survey_template_id) REFERENCES survey_templates(id),
    FOREIGN KEY (submitted_by) REFERENCES users(id)
);

CREATE TABLE activity_survey_answers (
    id TEXT PRIMARY KEY,
    survey_response_id TEXT NOT NULL,
    question_id TEXT NOT NULL,
    answer TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (survey_response_id) REFERENCES activity_survey_responses(id) ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES survey_questions(id)
);

CREATE TABLE student_survey_responses (
    id TEXT PRIMARY KEY,
    pilot_id TEXT NOT NULL,
    survey_template_id TEXT NOT NULL,
    submitted_by TEXT NOT NULL,
    total_students INTEGER NOT NULL DEFAULT 0,
    activity_id TEXT,
    submitted_at TEXT DEFAULT CURRENT_TIMESTAMP,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pilot_id) REFERENCES pilots(id),
    FOREIGN KEY (survey_template_id) REFERENCES survey_templates(id),
    FOREIGN KEY (submitted_by) REFERENCES users(id),
    FOREIGN KEY (activity_id) REFERENCES activities(id)
);

CREATE TABLE student_survey_answers (
    id TEXT PRIMARY KEY,
    survey_response_id TEXT NOT NULL,
    question_id TEXT NOT NULL,
    answer TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (survey_response_id) REFERENCES student_survey_responses(id) ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES survey_questions(id)
);

CREATE TABLE volunteer_survey_responses (
    id TEXT PRIMARY KEY,
    volunteer_id TEXT NOT NULL,
    pilot_id TEXT NOT NULL,
    survey_template_id TEXT NOT NULL,
    submitted_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (volunteer_id) REFERENCES users(id),
    FOREIGN KEY (pilot_id) REFERENCES pilots(id),
    FOREIGN KEY (survey_template_id) REFERENCES survey_templates(id)
);

CREATE TABLE volunteer_survey_answers (
    id TEXT PRIMARY KEY,
    survey_response_id TEXT NOT NULL,
    question_id TEXT NOT NULL,
    answer TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (survey_response_id) REFERENCES volunteer_survey_responses(id) ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES survey_questions(id)
);

-- Re-enable foreign keys
PRAGMA foreign_keys = ON;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_survey_templates_pilot ON survey_templates(pilot_id);
CREATE INDEX IF NOT EXISTS idx_survey_templates_type ON survey_templates(survey_type);
CREATE INDEX IF NOT EXISTS idx_survey_templates_period ON survey_templates(survey_period);
CREATE INDEX IF NOT EXISTS idx_survey_questions_template ON survey_questions(survey_template_id);
CREATE INDEX IF NOT EXISTS idx_survey_questions_order ON survey_questions(order_index);
CREATE INDEX IF NOT EXISTS idx_activity_surveys_activity ON activity_survey_responses(activity_id);
CREATE INDEX IF NOT EXISTS idx_student_surveys_pilot ON student_survey_responses(pilot_id);
CREATE INDEX IF NOT EXISTS idx_volunteer_surveys_volunteer ON volunteer_survey_responses(volunteer_id);
"@

wrangler d1 execute evergreen0-db --command="$resetScript"