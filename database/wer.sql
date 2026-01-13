-- disable foreign keys for SQLite
PRAGMA foreign_keys = OFF;

-- Drop all tables
DROP TABLE IF EXISTS pilot_volunteers;
DROP TABLE IF EXISTS pilot_schools;
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS activity_photos;
DROP TABLE IF EXISTS volunteer_survey_answers;
DROP TABLE IF EXISTS volunteer_survey_responses;
DROP TABLE IF EXISTS student_survey_answers;
DROP TABLE IF EXISTS student_survey_responses;
DROP TABLE IF EXISTS activity_survey_answers;
DROP TABLE IF EXISTS activity_survey_responses;
DROP TABLE IF EXISTS survey_questions;
DROP TABLE IF EXISTS survey_templates;
DROP TABLE IF EXISTS reports;
DROP TABLE IF EXISTS comments;
DROP TABLE IF EXISTS activity_approvals;
DROP TABLE IF EXISTS activities;
DROP TABLE IF EXISTS activity_template_components;
DROP TABLE IF EXISTS activity_templates;
DROP TABLE IF EXISTS evergreen_components;
DROP TABLE IF EXISTS user_schools;
DROP TABLE IF EXISTS user_pilots;
DROP TABLE IF EXISTS schools;
DROP TABLE IF EXISTS pilots;
DROP TABLE IF EXISTS user_roles;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS roles;
DROP TABLE IF EXISTS activities_backup;


-- re-enable foreign keys
PRAGMA foreign_keys = ON;