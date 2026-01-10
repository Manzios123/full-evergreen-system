-- =========================
-- USERS & ROLES
-- =========================

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_roles (
  user_id TEXT NOT NULL,
  role TEXT NOT NULL, -- admin | coordinator | volunteer
  PRIMARY KEY (user_id, role),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- =========================
-- SCHOOLS
-- =========================

CREATE TABLE schools (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  province TEXT,
  district TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- =========================
-- ACTIVITIES (VOLUNTEER SUBMISSIONS)
-- =========================

CREATE TABLE activities (
  id TEXT PRIMARY KEY,
  volunteer_id TEXT NOT NULL,
  school_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  activity_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', 
  -- pending | approved | rejected
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (volunteer_id) REFERENCES users(id),
  FOREIGN KEY (school_id) REFERENCES schools(id)
);

-- =========================
-- APPROVALS (COORDINATOR)
-- =========================

CREATE TABLE activity_approvals (
  id TEXT PRIMARY KEY,
  activity_id TEXT NOT NULL,
  coordinator_id TEXT NOT NULL,
  decision TEXT NOT NULL, 
  -- approved | rejected
  comment TEXT,
  decided_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (activity_id) REFERENCES activities(id),
  FOREIGN KEY (coordinator_id) REFERENCES users(id)
);

-- =========================
-- COMMENTS (FEEDBACK LOOP)
-- =========================

CREATE TABLE comments (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL, 
  -- activity | report
  entity_id TEXT NOT NULL,
  author_id TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (author_id) REFERENCES users(id)
);

-- =========================
-- REPORTS (COMPILED BY COORDINATOR)
-- =========================

CREATE TABLE reports (
  id TEXT PRIMARY KEY,
  coordinator_id TEXT NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  -- draft | sent
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (coordinator_id) REFERENCES users(id)
);

-- =========================
-- AUDIT LOGS (TRACEABILITY)
-- =========================

CREATE TABLE audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (actor_id) REFERENCES users(id)
);
