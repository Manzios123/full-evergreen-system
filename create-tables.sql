CREATE TABLE users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    is_active INTEGER DEFAULT 1,
    deleted_at TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE roles (
    id TEXT PRIMARY KEY,
    name TEXT UNIQUE NOT NULL, 
    description TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_roles (
    user_id TEXT NOT NULL,
    role_id TEXT NOT NULL,
    PRIMARY KEY (user_id, role_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
);

CREATE TABLE pilots (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('draft', 'active', 'closed')),
    created_by TEXT NOT NULL,
    deleted_at TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE user_pilots (
    user_id TEXT NOT NULL,
    pilot_id TEXT NOT NULL,
    PRIMARY KEY (user_id, pilot_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (pilot_id) REFERENCES pilots(id) ON DELETE CASCADE
);

CREATE TABLE schools (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    province TEXT,
    district TEXT,
    address TEXT,
    pilot_id TEXT,
    deleted_at TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pilot_id) REFERENCES pilots(id)
);

CREATE TABLE user_schools (
    user_id TEXT NOT NULL,
    school_id TEXT NOT NULL,
    PRIMARY KEY (user_id, school_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE
);

CREATE TABLE evergreen_components (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE activity_templates (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    purpose TEXT NOT NULL,
    duration_minutes INTEGER,
    materials_needed TEXT,
    facilitator_notes TEXT,
    deleted_at TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
, pilot_id TEXT);

CREATE TABLE activity_template_components (
    activity_template_id TEXT NOT NULL,
    component_id TEXT NOT NULL,
    PRIMARY KEY (activity_template_id, component_id),
    FOREIGN KEY (activity_template_id) REFERENCES activity_templates(id) ON DELETE CASCADE,
    FOREIGN KEY (component_id) REFERENCES evergreen_components(id) ON DELETE CASCADE
);

CREATE TABLE activities (
    id TEXT PRIMARY KEY,
    pilot_id TEXT NOT NULL,
    volunteer_id TEXT NOT NULL,
    school_id TEXT NOT NULL,
    activity_template_id TEXT NOT NULL,
    
    
    assigned_by TEXT,
    assigned_at TEXT,
    assignment_notes TEXT,
    
    
    title TEXT NOT NULL,
    description TEXT,
    
    
    scheduled_date TEXT NOT NULL,
    actual_date TEXT,
    
    
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN (
        'draft', 'pending', 'in_edit', 'approved', 'rejected'
    )),
    
    
    volunteer_notes TEXT,
    number_of_participants INTEGER,
    engagement_level TEXT CHECK (engagement_level IN ('low', 'medium', 'high')),
    
    
    coordinator_feedback TEXT,
    
    
    deleted_at TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    
    
    FOREIGN KEY (pilot_id) REFERENCES pilots(id),
    FOREIGN KEY (volunteer_id) REFERENCES users(id),
    FOREIGN KEY (school_id) REFERENCES schools(id),
    FOREIGN KEY (activity_template_id) REFERENCES activity_templates(id),
    FOREIGN KEY (assigned_by) REFERENCES users(id)
);

CREATE TABLE activity_approvals (
    id TEXT PRIMARY KEY,
    activity_id TEXT NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('submit', 'approve', 'request_edit', 'reject')),
    performed_by TEXT NOT NULL,
    performed_at TEXT DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE,
    FOREIGN KEY (performed_by) REFERENCES users(id)
);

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

CREATE TABLE comments (
    id TEXT PRIMARY KEY,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('activity', 'report', 'photo')),
    entity_id TEXT NOT NULL,
    author_id TEXT NOT NULL,
    content TEXT NOT NULL,
    deleted_at TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (author_id) REFERENCES users(id)
);

CREATE TABLE reports (
    id TEXT PRIMARY KEY,
    coordinator_id TEXT NOT NULL,
    period_start TEXT NOT NULL,
    period_end TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent')),
    deleted_at TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (coordinator_id) REFERENCES users(id)
);

CREATE TABLE audit_logs (
    id TEXT PRIMARY KEY,
    actor_id TEXT NOT NULL,
    action TEXT NOT NULL,
    entity_type TEXT,
    entity_id TEXT,
    details TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (actor_id) REFERENCES users(id)
);

CREATE TABLE school_pilots (school_id TEXT NOT NULL, pilot_id TEXT NOT NULL,assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY (school_id, pilot_id),FOREIGN KEY (school_id) REFERENCES schools(id),FOREIGN KEY (pilot_id) REFERENCES pilots(id) );

CREATE TABLE survey_templates_new (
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

