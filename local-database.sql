PRAGMA defer_foreign_keys=TRUE;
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
INSERT INTO "users" VALUES('user_admin_001','admin@evergreen.test','User Admin','937e8d5fbb48bd4949536cd65b8d35c426b80d2f830c5c308e2cdec422ae2244',1,NULL,'2026-01-04 00:26:46','2026-01-04 09:15:23');
INSERT INTO "users" VALUES('b936648f-e084-414d-a281-c9e94f187e19','test.coordinator.1526952942@example.com','Test Coordinator 032633','ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f',1,'2026-01-04 01:26:39','2026-01-04 01:26:35','2026-01-04 01:26:39');
INSERT INTO "users" VALUES('a62c09c4-0dce-4993-b3a2-485abc44363a','test.volunteer.312976557@example.com','Test Volunteer 032635','ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f',1,'2026-01-04 01:26:41','2026-01-04 01:26:37','2026-01-04 01:26:41');
INSERT INTO "users" VALUES('85b8a93e-ba11-4aa8-bcbb-622bbce95c78','manzisamuel876@gmail.com','ISHIMWE Manzi Samuel','11920c61fe468b0709886d3a461a40a80d4cf75bae9bdd8f37a0d82b0edfcae7',1,NULL,'2026-01-04 01:33:36','2026-01-04 01:33:36');
INSERT INTO "users" VALUES('2ab90032-532c-4276-8186-b73cdf38a8bc','manziwork876@gmail.com','MUNYEMANO Obed','7a750f41abe81284da56b6c7838d3c10a0e81b2f653098027e08ab2a1c8fb442',1,NULL,'2026-01-04 01:35:57','2026-01-04 01:35:57');
INSERT INTO "users" VALUES('f242ab99-f9a2-422c-bb6b-d449794a01a5','activity.volunteer.1362824798@example.com','Activity Test Volunteer 035104','ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f',1,'2026-01-04 01:51:16','2026-01-04 01:51:06','2026-01-04 01:51:16');
INSERT INTO "users" VALUES('1a9a65c3-4fb7-4e33-b315-a10b331d34ef','test.user@example.com','Test User','c1b8b58c3e7ac442b525e87709d5c1aef49a5d5acb70551be645887a978e238a',1,NULL,'2026-01-04 02:21:50','2026-01-04 02:21:50');
INSERT INTO "users" VALUES('6ed53e55-e561-4252-9f3d-389c5e2b2099','coordinator@evergreen.test','User Coordinator','937e8d5fbb48bd4949536cd65b8d35c426b80d2f830c5c308e2cdec422ae2244',1,NULL,'2026-01-04 02:28:07','2026-01-04 02:28:07');
INSERT INTO "users" VALUES('0ef93c63-4c75-44ea-ad37-30d5c44b8e03','manzi@evergreen.test','Manzi samuel','7a750f41abe81284da56b6c7838d3c10a0e81b2f653098027e08ab2a1c8fb442',1,NULL,'2026-01-04 02:30:00','2026-01-05 11:19:42');
INSERT INTO "users" VALUES('53bff6c8-0700-4005-92a6-9559d7542218','gihozo@evergreen.test','GIHOZO Sheira','937e8d5fbb48bd4949536cd65b8d35c426b80d2f830c5c308e2cdec422ae2244',1,NULL,'2026-01-04 09:08:33','2026-01-04 09:08:33');
INSERT INTO "users" VALUES('13a51481-0bec-4b71-972f-e0527205d157','obed@evergreen.test','MANZI Obed','937e8d5fbb48bd4949536cd65b8d35c426b80d2f830c5c308e2cdec422ae2244',1,NULL,'2026-01-04 09:09:55','2026-01-04 09:09:55');
INSERT INTO "users" VALUES('52ac8c49-2f3a-4335-85a0-f495f066619a','testuser_1576516733@example.com','Updated Test User','c1b8b58c3e7ac442b525e87709d5c1aef49a5d5acb70551be645887a978e238a',1,'2026-01-05 13:38:37','2026-01-05 13:38:03','2026-01-05 13:38:37');
INSERT INTO "users" VALUES('6078b127-d420-44cb-8d50-bae6ad7fc1f9','volunteer@evergreen.com','Mugisha Elnest','937e8d5fbb48bd4949536cd65b8d35c426b80d2f830c5c308e2cdec422ae2244',1,NULL,'2026-01-05 14:09:53','2026-01-05 14:09:53');
INSERT INTO "users" VALUES('f57f9eb8-7d12-4303-b533-619d2e5305b0','angelo@evergreen.test','Habumuremyi Angelo','937e8d5fbb48bd4949536cd65b8d35c426b80d2f830c5c308e2cdec422ae2244',1,NULL,'2026-01-05 15:06:19','2026-01-05 15:06:19');
INSERT INTO "users" VALUES('77283560-a694-406e-ad4f-f48cf78d67fd','prince@evergreen.test','Niyomungeri Prince','937e8d5fbb48bd4949536cd65b8d35c426b80d2f830c5c308e2cdec422ae2244',1,NULL,'2026-01-05 18:11:58','2026-01-05 18:11:58');
INSERT INTO "users" VALUES('4b2ca756-31af-4249-9a11-9128569f9d31','ismael@evergreen.test','ismael Nyamirambo','937e8d5fbb48bd4949536cd65b8d35c426b80d2f830c5c308e2cdec422ae2244',1,NULL,'2026-01-06 11:47:16','2026-01-06 11:47:16');
INSERT INTO "users" VALUES('871dfcc8-93cb-45bf-b35a-1695ee8fd1b0','emeline@evergreen.test','test1234','937e8d5fbb48bd4949536cd65b8d35c426b80d2f830c5c308e2cdec422ae2244',1,NULL,'2026-01-06 12:46:24','2026-01-06 12:46:24');
CREATE TABLE roles (
    id TEXT PRIMARY KEY,
    name TEXT UNIQUE NOT NULL, 
    description TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "roles" VALUES('role_admin','admin','System administrator with full access','2026-01-04 00:05:27');
INSERT INTO "roles" VALUES('role_coordinator','coordinator','Pilot coordinator managing volunteers and activities','2026-01-04 00:05:27');
INSERT INTO "roles" VALUES('role_volunteer','volunteer','Volunteer conducting activities in schools','2026-01-04 00:05:27');
CREATE TABLE user_roles (
    user_id TEXT NOT NULL,
    role_id TEXT NOT NULL,
    PRIMARY KEY (user_id, role_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
);
INSERT INTO "user_roles" VALUES('user_admin_001','role_admin');
INSERT INTO "user_roles" VALUES('b936648f-e084-414d-a281-c9e94f187e19','role_coordinator');
INSERT INTO "user_roles" VALUES('a62c09c4-0dce-4993-b3a2-485abc44363a','role_volunteer');
INSERT INTO "user_roles" VALUES('85b8a93e-ba11-4aa8-bcbb-622bbce95c78','role_coordinator');
INSERT INTO "user_roles" VALUES('2ab90032-532c-4276-8186-b73cdf38a8bc','role_volunteer');
INSERT INTO "user_roles" VALUES('f242ab99-f9a2-422c-bb6b-d449794a01a5','role_volunteer');
INSERT INTO "user_roles" VALUES('1a9a65c3-4fb7-4e33-b315-a10b331d34ef','role_volunteer');
INSERT INTO "user_roles" VALUES('6ed53e55-e561-4252-9f3d-389c5e2b2099','role_coordinator');
INSERT INTO "user_roles" VALUES('0ef93c63-4c75-44ea-ad37-30d5c44b8e03','role_volunteer');
INSERT INTO "user_roles" VALUES('53bff6c8-0700-4005-92a6-9559d7542218','role_coordinator');
INSERT INTO "user_roles" VALUES('13a51481-0bec-4b71-972f-e0527205d157','role_volunteer');
INSERT INTO "user_roles" VALUES('52ac8c49-2f3a-4335-85a0-f495f066619a','role_volunteer');
INSERT INTO "user_roles" VALUES('6078b127-d420-44cb-8d50-bae6ad7fc1f9','role_volunteer');
INSERT INTO "user_roles" VALUES('f57f9eb8-7d12-4303-b533-619d2e5305b0','role_coordinator');
INSERT INTO "user_roles" VALUES('77283560-a694-406e-ad4f-f48cf78d67fd','role_volunteer');
INSERT INTO "user_roles" VALUES('4b2ca756-31af-4249-9a11-9128569f9d31','role_volunteer');
INSERT INTO "user_roles" VALUES('871dfcc8-93cb-45bf-b35a-1695ee8fd1b0','role_volunteer');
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
INSERT INTO "pilots" VALUES('pilot_test_001','Spring 2024 Test Pilot','Test pilot for development and testing','2026-01-05','2026-03-05','active','user_admin_001',NULL,'2026-01-04 00:26:46','2026-01-04 00:26:46');
INSERT INTO "pilots" VALUES('d9a6a9a7-c43e-412f-86dc-352c93c4dd64','Updated Test Pilot','Updated description','2026-01-05','2026-03-05','active','user_admin_001','2026-01-04 01:26:16','2026-01-04 01:26:07','2026-01-04 01:26:16');
INSERT INTO "pilots" VALUES('d44dabbb-66f0-4a5e-8da1-1e8b7cea79db','Photo Test Pilot 032811','Test pilot for photo endpoint testing','2026-01-05','2026-03-05','active','user_admin_001','2026-01-04 01:28:18','2026-01-04 01:28:13','2026-01-04 01:28:18');
INSERT INTO "pilots" VALUES('c31212fd-2430-4929-a87e-e0c315960fa6','Activity Test Pilot 035102','Test pilot for activity testing','2026-01-05','2026-03-05','active','user_admin_001','2026-01-04 01:51:18','2026-01-04 01:51:04','2026-01-04 01:51:18');
INSERT INTO "pilots" VALUES('ac880d70-3a4a-4fdd-9825-c885db91cf12','test_2','we are re updating','2026-01-15','2026-07-12','closed','user_admin_001','2026-01-04 09:19:22','2026-01-04 09:17:57','2026-01-04 09:19:22');
INSERT INTO "pilots" VALUES('d650f1c7-4f6f-4b01-a26e-9eb6f73bb58d','munana','leave me alone','2027-03-21','2027-07-21','active','user_admin_001','2026-01-07 06:33:27','2026-01-07 06:31:36','2026-01-07 06:33:27');
CREATE TABLE user_pilots (
    user_id TEXT NOT NULL,
    pilot_id TEXT NOT NULL,
    PRIMARY KEY (user_id, pilot_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (pilot_id) REFERENCES pilots(id) ON DELETE CASCADE
);
INSERT INTO "user_pilots" VALUES('85b8a93e-ba11-4aa8-bcbb-622bbce95c78','pilot_test_001');
INSERT INTO "user_pilots" VALUES('2ab90032-532c-4276-8186-b73cdf38a8bc','pilot_test_001');
INSERT INTO "user_pilots" VALUES('f242ab99-f9a2-422c-bb6b-d449794a01a5','c31212fd-2430-4929-a87e-e0c315960fa6');
INSERT INTO "user_pilots" VALUES('53bff6c8-0700-4005-92a6-9559d7542218','pilot_test_001');
INSERT INTO "user_pilots" VALUES('13a51481-0bec-4b71-972f-e0527205d157','pilot_test_001');
INSERT INTO "user_pilots" VALUES('6078b127-d420-44cb-8d50-bae6ad7fc1f9','pilot_test_001');
INSERT INTO "user_pilots" VALUES('f57f9eb8-7d12-4303-b533-619d2e5305b0','pilot_test_001');
INSERT INTO "user_pilots" VALUES('77283560-a694-406e-ad4f-f48cf78d67fd','pilot_test_001');
INSERT INTO "user_pilots" VALUES('4b2ca756-31af-4249-9a11-9128569f9d31','pilot_test_001');
INSERT INTO "user_pilots" VALUES('871dfcc8-93cb-45bf-b35a-1695ee8fd1b0','pilot_test_001');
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
INSERT INTO "schools" VALUES('school_001','Central Elementary School','Province A','District 1','123 Main St','pilot_test_001',NULL,'2026-01-04 00:18:31','2026-01-04 00:18:31');
INSERT INTO "schools" VALUES('school_002','Westside High School','Province A','District 2','456 Oak Ave','pilot_test_001',NULL,'2026-01-04 00:18:31','2026-01-04 00:18:31');
INSERT INTO "schools" VALUES('school_003','East Valley Middle School','Province B','District 3','789 Pine Rd','pilot_test_001',NULL,'2026-01-04 00:18:31','2026-01-04 00:18:31');
INSERT INTO "schools" VALUES('school_test_001','Central Elementary School','Province A','District 1','123 Main St','pilot_test_001',NULL,'2026-01-04 00:26:46','2026-01-04 00:26:46');
INSERT INTO "schools" VALUES('school_test_002','Westside High School','Province A','District 2','456 Oak Ave','pilot_test_001',NULL,'2026-01-04 00:26:46','2026-01-04 00:26:46');
INSERT INTO "schools" VALUES('3f6a6d1a-009d-4106-a719-c6dc258d3f4b','GS.MUHORO','KIGALI CITY','Nyarugenge','KN.234.ST','pilot_test_001',NULL,'2026-01-04 09:22:57','2026-01-04 09:22:57');
CREATE TABLE user_schools (
    user_id TEXT NOT NULL,
    school_id TEXT NOT NULL,
    PRIMARY KEY (user_id, school_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (school_id) REFERENCES schools(id) ON DELETE CASCADE
);
INSERT INTO "user_schools" VALUES('f242ab99-f9a2-422c-bb6b-d449794a01a5','school_test_001');
INSERT INTO "user_schools" VALUES('13a51481-0bec-4b71-972f-e0527205d157','school_001');
INSERT INTO "user_schools" VALUES('6078b127-d420-44cb-8d50-bae6ad7fc1f9','school_002');
INSERT INTO "user_schools" VALUES('77283560-a694-406e-ad4f-f48cf78d67fd','school_001');
INSERT INTO "user_schools" VALUES('4b2ca756-31af-4249-9a11-9128569f9d31','school_001');
INSERT INTO "user_schools" VALUES('871dfcc8-93cb-45bf-b35a-1695ee8fd1b0','school_001');
CREATE TABLE evergreen_components (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "evergreen_components" VALUES('comp_001','Self-Awareness','Understanding one''s emotions, goals, and values.','2026-01-04 00:05:27');
INSERT INTO "evergreen_components" VALUES('comp_002','Self-Management','The ability to regulate one''s emotions and behaviors.','2026-01-04 00:05:27');
INSERT INTO "evergreen_components" VALUES('comp_003','Social Awareness','Taking on the perspective of others from different backgrounds and using compassion to empathize with them.','2026-01-04 00:05:27');
INSERT INTO "evergreen_components" VALUES('comp_004','Relationship Skills','Establishing and maintaining healthy relationships.','2026-01-04 00:05:27');
INSERT INTO "evergreen_components" VALUES('comp_005','Responsible Decision-Making','Making constructive choices about how to behave across a variety of contexts.','2026-01-04 00:05:27');
INSERT INTO "evergreen_components" VALUES('comp_006','Interbeing','The interconnectedness of all things, particularly between humans and the natural world.','2026-01-04 00:05:27');
INSERT INTO "evergreen_components" VALUES('comp_007','Ethology','The study of animal behavior.','2026-01-04 00:05:27');
INSERT INTO "evergreen_components" VALUES('comp_008','Depression prevention','Activities designed to address symptoms of depression through concrete skills.','2026-01-04 00:05:27');
INSERT INTO "evergreen_components" VALUES('comp_009','Anxiety prevention','Activities designed to address symptoms of anxiety through concrete skills.','2026-01-04 00:05:27');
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
INSERT INTO "activity_templates" VALUES('act_001','Lights Inside Meditation','Promote self-awareness through meditation',15,'Quiet space',NULL,NULL,'2026-01-04 00:05:27','pilot_test_001');
INSERT INTO "activity_templates" VALUES('act_002','Gratitude Journal','Develop gratitude and positive reflection',20,'Journals, pens',NULL,NULL,'2026-01-04 00:05:27','pilot_test_001');
INSERT INTO "activity_templates" VALUES('act_003','Pass the Cup','Build trust and communication',30,'Cup, open space',NULL,NULL,'2026-01-04 00:05:27','pilot_test_001');
INSERT INTO "activity_templates" VALUES('act_004','Hide & Seek','Teach emotional regulation through play',25,'Open space',NULL,NULL,'2026-01-04 00:05:27','pilot_test_001');
INSERT INTO "activity_templates" VALUES('act_005','Mindful Bottle','Demonstrate emotional settling',20,'Clear bottle, glitter, water',NULL,NULL,'2026-01-04 00:05:27','pilot_test_001');
INSERT INTO "activity_templates" VALUES('act_006','Hills of Emotions','Identify and navigate emotional states',30,'Paper, markers',NULL,NULL,'2026-01-04 00:05:27','pilot_test_001');
INSERT INTO "activity_templates" VALUES('act_007','Figure vs. Ground','Develop perspective-taking skills',25,'Optical illusion images',NULL,NULL,'2026-01-04 00:05:27','pilot_test_001');
INSERT INTO "activity_templates" VALUES('act_008','Worthy People to Admire','Identify positive role models',30,'Paper, pens',NULL,NULL,'2026-01-04 00:05:27','pilot_test_001');
INSERT INTO "activity_templates" VALUES('act_009','Telephone','Practice active listening',20,'None',NULL,NULL,'2026-01-04 00:05:27','pilot_test_001');
INSERT INTO "activity_templates" VALUES('act_010','Mountain Gorilla','Learn about empathy and conservation',40,'Pictures of gorillas',NULL,NULL,'2026-01-04 00:05:27','pilot_test_001');
CREATE TABLE activity_template_components (
    activity_template_id TEXT NOT NULL,
    component_id TEXT NOT NULL,
    PRIMARY KEY (activity_template_id, component_id),
    FOREIGN KEY (activity_template_id) REFERENCES activity_templates(id) ON DELETE CASCADE,
    FOREIGN KEY (component_id) REFERENCES evergreen_components(id) ON DELETE CASCADE
);
INSERT INTO "activity_template_components" VALUES('act_001','comp_001');
INSERT INTO "activity_template_components" VALUES('act_001','comp_008');
INSERT INTO "activity_template_components" VALUES('act_002','comp_001');
INSERT INTO "activity_template_components" VALUES('act_002','comp_008');
INSERT INTO "activity_template_components" VALUES('act_003','comp_004');
INSERT INTO "activity_template_components" VALUES('act_004','comp_002');
INSERT INTO "activity_template_components" VALUES('act_005','comp_002');
INSERT INTO "activity_template_components" VALUES('act_005','comp_009');
INSERT INTO "activity_template_components" VALUES('act_006','comp_001');
INSERT INTO "activity_template_components" VALUES('act_007','comp_003');
INSERT INTO "activity_template_components" VALUES('act_008','comp_003');
INSERT INTO "activity_template_components" VALUES('act_009','comp_004');
INSERT INTO "activity_template_components" VALUES('act_010','comp_003');
INSERT INTO "activity_template_components" VALUES('act_010','comp_006');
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
INSERT INTO "activities" VALUES('46bbdb30-2809-485a-bcd8-28e84d09d050','pilot_test_001','77283560-a694-406e-ad4f-f48cf78d67fd','school_001','act_004','user_admin_001','2026-01-05T20:55:34.107Z','','Hide & Seek','test time with manzi God please help me so that it can work perfectly','2026-01-07','2026-01-08','approved','here we are',24,'low','correct',NULL,'2026-01-05T20:55:34.107Z','2026-01-06 06:36:45');
INSERT INTO "activities" VALUES('e73bfb6f-0a57-420b-8d2b-cb6b68f9bfb8','pilot_test_001','6078b127-d420-44cb-8d50-bae6ad7fc1f9','school_001','act_004','6ed53e55-e561-4252-9f3d-389c5e2b2099','2026-01-06T05:50:27.938Z','','Hide & Seek','can you please do this before the date mentioned above','2026-01-06',NULL,'draft',NULL,NULL,NULL,NULL,NULL,'2026-01-06T05:50:27.938Z','2026-01-06T05:50:27.938Z');
INSERT INTO "activities" VALUES('c12df62c-a929-410b-a6a3-d654c3f8d85c','pilot_test_001','4b2ca756-31af-4249-9a11-9128569f9d31','school_001','act_009','f57f9eb8-7d12-4303-b533-619d2e5305b0','2026-01-06T11:49:07.079Z','','Telephone','here we test','2026-01-08','2026-01-07','approved','ok this is the best check we belive it will work',56,'high','nice one',NULL,'2026-01-06T11:49:07.079Z','2026-01-06 12:40:46');
INSERT INTO "activities" VALUES('8a890ea2-fb1d-41e7-bf8b-298ab68f8fd3','pilot_test_001','871dfcc8-93cb-45bf-b35a-1695ee8fd1b0','school_001','act_004','f57f9eb8-7d12-4303-b533-619d2e5305b0','2026-01-06T12:49:28.463Z','','Hide & Seek','testing the last option of reject','2026-01-09','2026-01-09','rejected','delete',23,'high','this is not good',NULL,'2026-01-06T12:49:28.463Z','2026-01-06 12:57:31');
INSERT INTO "activities" VALUES('598816a4-b76e-4077-878c-66670b7eb47b','pilot_test_001','f57f9eb8-7d12-4303-b533-619d2e5305b0','school_001','act_002','f57f9eb8-7d12-4303-b533-619d2e5305b0','2026-01-06T13:11:55.789Z','','Gratitude Journal','testing assigning activity one volunteer many and deferent activities','2026-01-09',NULL,'draft',NULL,NULL,NULL,NULL,NULL,'2026-01-06T13:11:55.789Z','2026-01-06T13:11:55.789Z');
INSERT INTO "activities" VALUES('9f25543f-2fbf-4792-ac5e-d6cd38c42fe2','pilot_test_001','871dfcc8-93cb-45bf-b35a-1695ee8fd1b0','school_001','act_004','f57f9eb8-7d12-4303-b533-619d2e5305b0','2026-01-06T19:00:34.285Z','','Hide & Seek','trying assigning two activities','2026-01-14',NULL,'draft',NULL,NULL,NULL,NULL,NULL,'2026-01-06T19:00:34.285Z','2026-01-06T19:00:34.285Z');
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
INSERT INTO "activity_approvals" VALUES('f9c5a780-7694-49fb-9243-60e53858b949','46bbdb30-2809-485a-bcd8-28e84d09d050','submit','77283560-a694-406e-ad4f-f48cf78d67fd','2026-01-06 06:31:51','Volunteer submitted activity for approval');
INSERT INTO "activity_approvals" VALUES('9fad105b-6f53-45ba-8494-3f6bdf9fce3b','46bbdb30-2809-485a-bcd8-28e84d09d050','approve','f57f9eb8-7d12-4303-b533-619d2e5305b0','2026-01-06 06:36:45','correct');
INSERT INTO "activity_approvals" VALUES('89e46f76-6191-40cc-a2bb-aee1adfdc62c','c12df62c-a929-410b-a6a3-d654c3f8d85c','submit','4b2ca756-31af-4249-9a11-9128569f9d31','2026-01-06 12:31:26','Volunteer submitted activity for approval');
INSERT INTO "activity_approvals" VALUES('e7b73007-cd64-49cf-9486-ef77b2b3bd79','c12df62c-a929-410b-a6a3-d654c3f8d85c','request_edit','f57f9eb8-7d12-4303-b533-619d2e5305b0','2026-01-06 12:32:19','can you please edit the whole thing');
INSERT INTO "activity_approvals" VALUES('f45511c1-d88a-42b4-9196-c75b98e46707','c12df62c-a929-410b-a6a3-d654c3f8d85c','approve','f57f9eb8-7d12-4303-b533-619d2e5305b0','2026-01-06 12:40:46','nice one');
INSERT INTO "activity_approvals" VALUES('c03b938a-2add-40fd-9485-ab8b1b768461','8a890ea2-fb1d-41e7-bf8b-298ab68f8fd3','submit','871dfcc8-93cb-45bf-b35a-1695ee8fd1b0','2026-01-06 12:55:49','Volunteer submitted activity for approval');
INSERT INTO "activity_approvals" VALUES('9068e0e5-4692-4a7e-9b48-7f2e4dafb6d3','8a890ea2-fb1d-41e7-bf8b-298ab68f8fd3','reject','f57f9eb8-7d12-4303-b533-619d2e5305b0','2026-01-06 12:57:31','this is not good');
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
INSERT INTO "school_pilots" VALUES('school_001','pilot_test_001','2026-01-05 20:45:52');
INSERT INTO "school_pilots" VALUES('school_002','pilot_test_001','2026-01-05 20:56:51');
INSERT INTO "school_pilots" VALUES('school_003','pilot_test_001','2026-01-05 20:59:09');
INSERT INTO "school_pilots" VALUES('school_test_001','pilot_test_001','2026-01-05 20:59:09');
INSERT INTO "school_pilots" VALUES('school_test_002','pilot_test_001','2026-01-05 20:59:09');
INSERT INTO "school_pilots" VALUES('3f6a6d1a-009d-4106-a719-c6dc258d3f4b','pilot_test_001','2026-01-05 20:59:09');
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
INSERT INTO "survey_templates_new" VALUES('survey_pre_001','pilot_test_001','Pre-Activity Student Survey','student','pre_activity',1,'Initial version','user_admin_001','2026-01-04 00:18:31',NULL);
INSERT INTO "survey_templates_new" VALUES('survey_post_001','pilot_test_001','Post-Activity Student Survey','student','post_activity',1,'Initial version','user_admin_001','2026-01-04 00:18:31',NULL);
INSERT INTO "survey_templates_new" VALUES('survey_mid_001','pilot_test_001','Mid-Pilot Volunteer Survey','student','mid_pilot',1,'Initial version','user_admin_001','2026-01-04 00:18:31',NULL);
INSERT INTO "survey_templates_new" VALUES('3ce0060d-d68d-49cd-a776-3c2a3bc0e185','pilot_test_001','test ','student','pre_activity',1,'Initial version','user_admin_001','2026-01-04 08:06:41',NULL);
INSERT INTO "survey_templates_new" VALUES('1989c2a0-c8bb-487b-b6d2-3137d86d8da7','pilot_test_001','test1','student','post_activity',1,'Initial version','user_admin_001','2026-01-04 08:09:26',NULL);
INSERT INTO "survey_templates_new" VALUES('c8e4ddf0-0740-42d6-b73a-53fab1c2d077','pilot_test_001','test12','student','pre_activity',1,'Initial version','user_admin_001','2026-01-04 08:14:50',NULL);
INSERT INTO "survey_templates_new" VALUES('884df9fd-c243-453f-b721-fd6a08ef4d55','pilot_test_001','how evergreen change student','student','pre_activity',1,'initial version','user_admin_001','2026-01-06 13:24:02',NULL);
INSERT INTO "survey_templates_new" VALUES('4cefa15d-5071-4d7d-9533-16b3e9328d5a','pilot_test_001','Evergreen Phase II Club Leader Pre-Survey','student','mid_pilot',1,'initial version','user_admin_001','2026-01-06 13:56:11',NULL);
INSERT INTO "survey_templates_new" VALUES('a48afb75-f00e-405d-9649-43ea363ace55','pilot_test_001','Evergreen Phase II Student Pre-Survey','student','mid_pilot',1,'test version','user_admin_001','2026-01-06 21:00:24',NULL);
INSERT INTO "survey_templates_new" VALUES('1b07ba4f-f8e0-4fcb-80de-37953b501a66','pilot_test_001','Evergreen Phase II Student Pre-Survey','student','mid_pilot',11,'Initial version','user_admin_001','2026-01-07 05:41:30',NULL);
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
INSERT INTO "survey_templates" VALUES('34276021-5942-494b-a4d7-f4741b7b832f','pilot_test_001','Test Survey','student','mid_pilot',1,'Test creation','user_admin_001','2026-01-07 06:06:22',NULL);
INSERT INTO "survey_templates" VALUES('b2762166-30f0-42a1-b4ed-2f7fe45cd93b','pilot_test_001','Evergreen Phase II Club Leader Pre-Survey','volunteer','mid_pilot',1,'Initial version','user_admin_001','2026-01-07 06:20:12',NULL);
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
INSERT INTO "survey_questions" VALUES('6ee8139b-1e99-4dd0-932d-a5fa5470497c','34276021-5942-494b-a4d7-f4741b7b832f',NULL,'Test question 1','text',1,1,NULL,NULL,'2026-01-07 06:06:22',NULL);
INSERT INTO "survey_questions" VALUES('63c822d6-3439-4b71-825a-2dff9c4c5af2','b2762166-30f0-42a1-b4ed-2f7fe45cd93b',NULL,'Name (Izina):','text',0,1,NULL,NULL,'2026-01-07 06:20:12',NULL);
INSERT INTO "survey_questions" VALUES('6e5559f6-7e38-4a9d-975d-41d83cef4fbd','b2762166-30f0-42a1-b4ed-2f7fe45cd93b',NULL,'Name of School (Izina ry’ishuri):','text',0,1,NULL,NULL,'2026-01-07 06:20:12',NULL);
INSERT INTO "survey_questions" VALUES('57b4b766-a982-461f-a0d4-d8da90186f33','b2762166-30f0-42a1-b4ed-2f7fe45cd93b',NULL,'Name of School (Izina ry’ishuri):','text',0,1,NULL,NULL,'2026-01-07 06:20:12',NULL);
INSERT INTO "survey_questions" VALUES('47a7efdc-b1b0-4903-bafe-fc1a54b983e2','b2762166-30f0-42a1-b4ed-2f7fe45cd93b',NULL,'Name of School (Izina ry’ishuri):','text',0,1,NULL,NULL,'2026-01-07 06:20:12',NULL);
INSERT INTO "survey_questions" VALUES('cd9b5e07-c98c-4a6e-952d-b1211972114b','b2762166-30f0-42a1-b4ed-2f7fe45cd93b',NULL,'Date (Itariki):','text',0,1,NULL,NULL,'2026-01-07 06:20:12',NULL);
INSERT INTO "survey_questions" VALUES('0a9fbe75-50af-4768-92f5-eab0738d19df','b2762166-30f0-42a1-b4ed-2f7fe45cd93b',NULL,'Grade(s) (Amashuri bigamo):','text',0,1,NULL,NULL,'2026-01-07 06:20:12',NULL);
INSERT INTO "survey_questions" VALUES('919e0d11-68dd-4f3b-8659-8b36e2a209a1','b2762166-30f0-42a1-b4ed-2f7fe45cd93b',NULL,'Evergreen will affect students’ attendance at and engagement with Roots&Shoots club meetings (Ibikorwa bya evergreen bizafasha abanyeshuri kwitabira no kuba cyane mu bikorwa bya Roots&Shoots clubs).','agree_disagree_unsure',1,1,NULL,NULL,'2026-01-07 06:20:12',NULL);
INSERT INTO "survey_questions" VALUES('1786aac9-752c-49d2-9d1d-02e680d7f3ca','b2762166-30f0-42a1-b4ed-2f7fe45cd93b',NULL,'The Evergreen activities will help students feel more comfortable with challenging emotions (Ibikorwa bya Evergreen bizafasha abanyeshuri kwiyumva neza no kwibaza ku marangamutima yabo.)','agree_disagree_unsure',2,1,NULL,NULL,'2026-01-07 06:20:12',NULL);
INSERT INTO "survey_questions" VALUES('4b21e956-f941-4995-96fe-cd0d16ab97d7','b2762166-30f0-42a1-b4ed-2f7fe45cd93b',NULL,'The Evergreen activities will help students feel more comfortable talking about their mental health. (Ibikorwa bya Evergreen bizafasha abanyeshuri kwiyumva neza no kuvuga ku birebana n’ubuzima bwo mu utwe)','agree_disagree_unsure',3,1,NULL,NULL,'2026-01-07 06:20:12',NULL);
INSERT INTO "survey_questions" VALUES('06a2371a-07b8-4264-8ca7-05b50839f430','b2762166-30f0-42a1-b4ed-2f7fe45cd93b',NULL,'Participating in Evergreen activities will affect students’ relationships with each other (Kuba mu bikorwa bya Evergreen bizafasha abanyeshuri kugira imibanire myiza hagati yabo).','agree_disagree_unsure',4,1,NULL,NULL,'2026-01-07 06:20:12',NULL);
INSERT INTO "survey_questions" VALUES('c60a710e-3ec7-489b-afa3-f451cff668ca','b2762166-30f0-42a1-b4ed-2f7fe45cd93b',NULL,'The Evergreen activities will help students feel closer to their peers (Ibikorwa bya Evergreen bizafsha abanyeshuri kumva begeranye n’inshuti zabo).','agree_disagree_unsure',5,1,NULL,NULL,'2026-01-07 06:20:12',NULL);
INSERT INTO "survey_questions" VALUES('e9792408-38bd-44a4-b9c5-06a59fa8343f','b2762166-30f0-42a1-b4ed-2f7fe45cd93b',NULL,'The activities in the Evergreen project will help students gain a deeper appreciation for their connection with the natural world (Ibikorwa bya Evergreen bizafasha abanyeshuri na none kwiyumva neza bishimira kumva begeranye n’sisi karemano).','agree_disagree_unsure',6,1,NULL,NULL,'2026-01-07 06:20:12',NULL);
INSERT INTO "survey_questions" VALUES('d1b9cd6e-f9e8-4dba-84c4-5e36b32029f4','b2762166-30f0-42a1-b4ed-2f7fe45cd93b',NULL,'Students will be able to use skills they learn from the Evergreen activities with their friends and family (Abanyeshuri bazakoresha ubumenyi bazakura mu bikorwa bya Evergreen mu gufasha inshuti zabo n’imiryango yabo).','agree_disagree_unsure',7,1,NULL,NULL,'2026-01-07 06:20:12',NULL);
INSERT INTO "survey_questions" VALUES('c57d883e-dd73-48a6-b5d1-aa5f758973f1','b2762166-30f0-42a1-b4ed-2f7fe45cd93b',NULL,'Participating in Evergreen will affect your relationship with or knowledge about your students (Kuba mu bikorwa bya Evergreen bizafasha mu mibanire no mu bumenyi ku banyeshuri bacu).','agree_disagree_unsure',8,1,NULL,NULL,'2026-01-07 06:20:12',NULL);
INSERT INTO "survey_questions" VALUES('add9ea7d-9c21-406b-81f9-22e78b55f289','b2762166-30f0-42a1-b4ed-2f7fe45cd93b',NULL,'On a scale of 1-10, with 1 being ‘extremely’ and 10 being ‘not at all’, how much do you think students will enjoy Evergreen activities? (Ku rugero rwa 1-10 hamwe “1” yerekana ko ari byiza cyane naho “10” yerekana ko ntacyo bimaze, Ni gute utekereza ko abanyeshuri bazaishimira ibikorwa bya Evergreen?)','scale_1_10',9,1,NULL,NULL,'2026-01-07 06:20:12',NULL);
INSERT INTO "survey_questions" VALUES('7ff3890a-1264-4257-b200-61f38848680a','b2762166-30f0-42a1-b4ed-2f7fe45cd93b',NULL,'Please share any other feedback you foresee on strengths and challenges within the Evergreen project and whether you expect the program to be fun, engaging, and/or educational for students Niba hari ikindi gitekerezo watanga, kijyanye n’imbaraga cyangwa n’imbogamizi mu bikorwa by’umushina wa Evegreen and niba wumva hari ibindi byakongerwamo bigatuma ibikorwa birushaho kuryoha, gutuma abanyeshuri babizamo ari benshi ndetse kubigisha kurushaho, gisangiza abantu hano.','text',10,1,NULL,NULL,'2026-01-07 06:20:12',NULL);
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
INSERT INTO "student_survey_responses" VALUES('d16454b7-b9d2-43d9-87e3-b94051c8f1e0','pilot_test_001','34276021-5942-494b-a4d7-f4741b7b832f','user_admin_001',20,NULL,'2026-01-07 06:28:27','2026-01-07 06:28:27');
CREATE TABLE student_survey_answers (
    id TEXT PRIMARY KEY,
    survey_response_id TEXT NOT NULL,
    question_id TEXT NOT NULL,
    answer TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (survey_response_id) REFERENCES student_survey_responses(id) ON DELETE CASCADE,
    FOREIGN KEY (question_id) REFERENCES survey_questions(id)
);
INSERT INTO "student_survey_answers" VALUES('05fbf996-bd35-45a7-bd2f-90ab3e1f44a7','d16454b7-b9d2-43d9-87e3-b94051c8f1e0','6ee8139b-1e99-4dd0-932d-a5fa5470497c','"we are trying but God is with us."','2026-01-07 06:28:27');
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
DELETE FROM sqlite_sequence;
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_active ON users(is_active) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_deleted ON users(deleted_at);
CREATE INDEX idx_user_roles_user ON user_roles(user_id);
CREATE INDEX idx_user_roles_role ON user_roles(role_id);
CREATE INDEX idx_pilots_status ON pilots(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_pilots_dates ON pilots(start_date, end_date);
CREATE INDEX idx_user_pilots_user ON user_pilots(user_id);
CREATE INDEX idx_user_pilots_pilot ON user_pilots(pilot_id);
CREATE INDEX idx_schools_pilot ON schools(pilot_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_schools_name ON schools(name);
CREATE INDEX idx_user_schools_user ON user_schools(user_id);
CREATE INDEX idx_user_schools_school ON user_schools(school_id);
CREATE INDEX idx_activities_pilot ON activities(pilot_id);
CREATE INDEX idx_activities_volunteer ON activities(volunteer_id);
CREATE INDEX idx_activities_school ON activities(school_id);
CREATE INDEX idx_activities_status ON activities(status);
CREATE INDEX idx_activities_scheduled_date ON activities(scheduled_date);
CREATE INDEX idx_activities_template ON activities(activity_template_id);
CREATE INDEX idx_activities_assigned_by ON activities(assigned_by);
CREATE INDEX idx_activities_updated ON activities(updated_at DESC);
CREATE INDEX idx_activity_approvals_activity ON activity_approvals(activity_id);
CREATE INDEX idx_activity_approvals_performed_by ON activity_approvals(performed_by);
CREATE INDEX idx_activity_approvals_performed_at ON activity_approvals(performed_at DESC);
CREATE INDEX idx_activity_photos_activity ON activity_photos(activity_id);
CREATE INDEX idx_activity_photos_volunteer ON activity_photos(volunteer_id);
CREATE INDEX idx_activity_photos_display_order ON activity_photos(display_order);
CREATE INDEX idx_comments_entity ON comments(entity_type, entity_id);
CREATE INDEX idx_comments_author ON comments(author_id);
CREATE INDEX idx_reports_coordinator ON reports(coordinator_id);
CREATE INDEX idx_reports_period ON reports(period_start, period_end);
CREATE INDEX idx_survey_templates_pilot ON survey_templates(pilot_id);
CREATE INDEX idx_survey_templates_type ON survey_templates(survey_type);
CREATE INDEX idx_survey_templates_period ON survey_templates(survey_period);
CREATE INDEX idx_survey_questions_template ON survey_questions(survey_template_id);
CREATE INDEX idx_survey_questions_order ON survey_questions(order_index);
CREATE INDEX idx_activity_surveys_activity ON activity_survey_responses(activity_id);
CREATE INDEX idx_student_surveys_pilot ON student_survey_responses(pilot_id);
CREATE INDEX idx_volunteer_surveys_volunteer ON volunteer_survey_responses(volunteer_id);
CREATE TRIGGER update_users_timestamp 
AFTER UPDATE ON users
BEGIN
    UPDATE users SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;
CREATE TRIGGER update_pilots_timestamp 
AFTER UPDATE ON pilots
BEGIN
    UPDATE pilots SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;
CREATE TRIGGER update_schools_timestamp 
AFTER UPDATE ON schools
BEGIN
    UPDATE schools SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;
CREATE TRIGGER update_activities_timestamp 
AFTER UPDATE ON activities
BEGIN
    UPDATE activities SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;
CREATE TRIGGER update_comments_timestamp 
AFTER UPDATE ON comments
BEGIN
    UPDATE comments SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;
CREATE TRIGGER update_reports_timestamp 
AFTER UPDATE ON reports
BEGIN
    UPDATE reports SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;