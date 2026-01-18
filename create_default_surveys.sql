-- First, define the admin user ID as a CTE
WITH admin_id AS (SELECT 'f4e9b933-f486-4626-be46-3b517f6bf81e' AS id)

-- 1. Volunteer Pre-Survey Template
INSERT OR IGNORE INTO survey_templates (id, pilot_id, name, survey_type, survey_period, version, change_reason, created_by, created_at)
SELECT
  'volunteer_pre_template_001',
  '8172a27b-e81c-42ad-8dde-56a6020b9b22',
  'Evergreen Phase II Club Leader Pre-Survey',
  'volunteer',
  'pre_pilot',
  1,
  'Initial version - Default template',
  (SELECT id FROM admin_id),
  CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM survey_templates WHERE id = 'volunteer_pre_template_001');

-- 2. Volunteer Post-Survey Template
INSERT OR IGNORE INTO survey_templates (id, pilot_id, name, survey_type, survey_period, version, change_reason, created_by, created_at)
SELECT
  'volunteer_post_template_001',
  '8172a27b-e81c-42ad-8dde-56a6020b9b22',
  'Evergreen Phase II Club Leader Post-Survey',
  'volunteer',
  'post_pilot',
  1,
  'Initial version - Default template',
  (SELECT id FROM admin_id),
  CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM survey_templates WHERE id = 'volunteer_post_template_001');

-- 3. Student Pre-Survey Template
INSERT OR IGNORE INTO survey_templates (id, pilot_id, name, survey_type, survey_period, version, change_reason, created_by, created_at)
SELECT
  'student_pre_template_001',
  '8172a27b-e81c-42ad-8dde-56a6020b9b22',
  'Evergreen Phase II Student Pre-Survey',
  'student',
  'pre_pilot',
  1,
  'Initial version - Default template',
  (SELECT id FROM admin_id),
  CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM survey_templates WHERE id = 'student_pre_template_001');

-- 4. Student Post-Survey Template
INSERT OR IGNORE INTO survey_templates (id, pilot_id, name, survey_type, survey_period, version, change_reason, created_by, created_at)
SELECT
  'student_post_template_001',
  '8172a27b-e81c-42ad-8dde-56a6020b9b22',
  'Evergreen Phase II Student Post-Survey',
  'student',
  'post_pilot',
  1,
  'Initial version - Default template',
  (SELECT id FROM admin_id),
  CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM survey_templates WHERE id = 'student_post_template_001');

-- Now insert questions for each template...

-- Questions for Volunteer Pre-Survey (14 questions)
INSERT INTO survey_questions (id, survey_template_id, question_text, question_type, order_index, is_required, created_at)
VALUES 
-- Personal Info Questions (4)
(hex(randomblob(16)), 'volunteer_pre_template_001', 'Name (Izina):', 'text', 1, 1, CURRENT_TIMESTAMP),
(hex(randomblob(16)), 'volunteer_pre_template_001', 'Name of School (Izina ry''ishuri):', 'text', 2, 1, CURRENT_TIMESTAMP),
(hex(randomblob(16)), 'volunteer_pre_template_001', 'Date (Itariki):', 'text', 3, 1, CURRENT_TIMESTAMP),
(hex(randomblob(16)), 'volunteer_pre_template_001', 'Grade(s) (Amashuri bigamo):', 'text', 4, 1, CURRENT_TIMESTAMP),

-- Survey Questions (8 agree/disagree/unsure)
(hex(randomblob(16)), 'volunteer_pre_template_001', 'Evergreen will affect students'' attendance at and engagement with Roots&Shoots club meetings (Ibikorwa bya evergreen bizafasha abanyeshuri kwitabira no kuba cyane mu bikorwa bya Roots&Shoots clubs).', 'agree_disagree_unsure', 5, 1, CURRENT_TIMESTAMP),
(hex(randomblob(16)), 'volunteer_pre_template_001', 'The Evergreen activities will help students feel more comfortable with challenging emotions (Ibikorwa bya Evergreen bizafasha abanyeshuri kwiyumva neza no kwibaza ku marangamutima yabo.', 'agree_disagree_unsure', 6, 1, CURRENT_TIMESTAMP),
(hex(randomblob(16)), 'volunteer_pre_template_001', 'The Evergreen activities will help students feel more comfortable talking about their mental health. (Ibikorwa bya Evergreen bizafasha abanyeshuri kwiyumva neza no kuvuga ku birebana n''ubuzima bwo mu utwe)', 'agree_disagree_unsure', 7, 1, CURRENT_TIMESTAMP),
(hex(randomblob(16)), 'volunteer_pre_template_001', 'Participating in Evergreen activities will affect students'' relationships with each other (Kuba mu bikorwa bya Evergreen bizafasha abanyeshuri kugira imibanire myiza hagati yabo).', 'agree_disagree_unsure', 8, 1, CURRENT_TIMESTAMP),
(hex(randomblob(16)), 'volunteer_pre_template_001', 'The Evergreen activities will help students feel closer to their peers (Ibikorwa bya Evergreen bizafsha abanyeshuri kumva begeranye n''inshuti zabo).', 'agree_disagree_unsure', 9, 1, CURRENT_TIMESTAMP),
(hex(randomblob(16)), 'volunteer_pre_template_001', 'The activities in the Evergreen project will help students gain a deeper appreciation for their connection with the natural world (Ibikorwa bya Evergreen bizafasha abanyeshuri na none kwiyumva neza bishimira kumva begeranye n''sisi karemano).', 'agree_disagree_unsure', 10, 1, CURRENT_TIMESTAMP),
(hex(randomblob(16)), 'volunteer_pre_template_001', 'Students will be able to use skills they learn from the Evergreen activities with their friends and family (Abanyeshuri bazakoresha ubumenyi bazakura mu bikorwa bya Evergreen mu gufasha inshuti zabo n''imiryango yabo).', 'agree_disagree_unsure', 11, 1, CURRENT_TIMESTAMP),
(hex(randomblob(16)), 'volunteer_pre_template_001', 'Participating in Evergreen will affect your relationship with or knowledge about your students (Kuba mu bikorwa bya Evergreen bizafasha mu mibanire no mu bumenyi ku banyeshuri bacu).', 'agree_disagree_unsure', 12, 1, CURRENT_TIMESTAMP),

-- Scale Question (1)
(hex(randomblob(16)), 'volunteer_pre_template_001', 'On a scale of 1-10, with 1 being ''extremely'' and 10 being ''not at all'', how much do you think students will enjoy Evergreen activities? (Ku rugero rwa 1-10 hamwe "1" yerekana ko ari byiza cyane naho "10" yerekana ko ntacyo bimaze, Ni gute utekereza ko abanyeshuri bazaishimira ibikorwa bya Evergreen?)', 'scale_1_10', 13, 1, CURRENT_TIMESTAMP),

-- Open Feedback (1)
(hex(randomblob(16)), 'volunteer_pre_template_001', 'Please share any other feedback you foresee on strengths and challenges within the Evergreen project and whether you expect the program to be fun, engaging, and/or educational for students Niba hari ikindi gitekerezo watanga, kijyanye n''imbaraga cyangwa n''imbogamizi mu bikorwa by''umushina wa Evegreen and niba wumva hari ibindi byakongerwamo bigatuma ibikorwa birushaho kuryoha, gutuma abanyeshuri babizamo ari benshi ndetse kubigisha kurushaho, gisangiza abantu hano.', 'text', 14, 0, CURRENT_TIMESTAMP);

-- Copy questions to Volunteer Post-Survey (same questions, different template)
INSERT INTO survey_questions (id, survey_template_id, question_text, question_type, order_index, is_required, created_at)
SELECT hex(randomblob(16)), 'volunteer_post_template_001', question_text, question_type, order_index, is_required, CURRENT_TIMESTAMP
FROM survey_questions WHERE survey_template_id = 'volunteer_pre_template_001';

-- Questions for Student Pre-Survey (12 questions)
INSERT INTO survey_questions (id, survey_template_id, question_text, question_type, order_index, is_required, created_at)
VALUES 
-- Personal Info Questions (4)
(hex(randomblob(16)), 'student_pre_template_001', 'Name (Izina_):', 'text', 1, 1, CURRENT_TIMESTAMP),
(hex(randomblob(16)), 'student_pre_template_001', 'School Name (Izina ry"ishuri):', 'text', 2, 1, CURRENT_TIMESTAMP),
(hex(randomblob(16)), 'student_pre_template_001', 'Date (itariki):', 'text', 3, 1, CURRENT_TIMESTAMP),
(hex(randomblob(16)), 'student_pre_template_001', 'Grade(s) (Umwaka bigamo):', 'text', 4, 1, CURRENT_TIMESTAMP),

-- Survey Questions (7 agree/disagree/unsure)
(hex(randomblob(16)), 'student_pre_template_001', 'The Evergreen activities will be fun and exciting (Ibikorwa byo mu mushinga wa Evergreen bizaba bishimishije kandi binejeje).', 'agree_disagree_unsure', 5, 1, CURRENT_TIMESTAMP),
(hex(randomblob(16)), 'student_pre_template_001', 'The Evergreen activities will help me feel more comfortable with challenging emotions. (Ibikorwa byo mu mushinga wa Evergreen bizamfasha kwiyumva neza hamwe no kwibaza byinshi)', 'agree_disagree_unsure', 6, 1, CURRENT_TIMESTAMP),
(hex(randomblob(16)), 'student_pre_template_001', 'The Evergreen activities will help me feel more comfortable talking about my mental health.(Ibikorwa byo mu mushinga wa Evergreen bizamfasha kuvuga neza ku bijyanyen''ubuzima bwo mu mutwe)', 'agree_disagree_unsure', 7, 1, CURRENT_TIMESTAMP),
(hex(randomblob(16)), 'student_pre_template_001', 'Participating in Evergreen activities will affect my relationships with other students.(Ibikorwa byo mu mushinga wa Evergreen bizagira ingaruka ku mibanire myiza n''abanyeshuri bagenzi banjye)', 'agree_disagree_unsure', 8, 1, CURRENT_TIMESTAMP),
(hex(randomblob(16)), 'student_pre_template_001', 'The Evergreen activities will help me feel closer to my club leaders.(Ibikorwa byo mu mushinga wa Evergreen bizamfasha kumva negeranye n''abayobozi ba club yanje)', 'agree_disagree_unsure', 9, 1, CURRENT_TIMESTAMP),
(hex(randomblob(16)), 'student_pre_template_001', 'The activities in the Evergreen project will help me gain a deeper appreciation for my connection with the natural world. (Ibikorwa byo mu mushinga wa Evergreen bizamfasha neza gushimira byimbitse no kwegerana n''isi karemano)', 'agree_disagree_unsure', 10, 1, CURRENT_TIMESTAMP),
(hex(randomblob(16)), 'student_pre_template_001', 'I will be able to use skills from the Evergreen activities with my friends and family.(Nzakoresha neza ubumenyi nzakura mu bikorwa byo mu mushinga wa Evergreen hamwe n''inshuti zanjye n''umuryango wanjye)', 'agree_disagree_unsure', 11, 1, CURRENT_TIMESTAMP),

-- Open Feedback (1)
(hex(randomblob(16)), 'student_pre_template_001', 'Please add any other feedback you''d like to share (Ongerraho ikindi gitekerezo wakwifuza gusangiza abandi):', 'text', 12, 0, CURRENT_TIMESTAMP);

-- Copy questions to Student Post-Survey (same questions, different template)
INSERT INTO survey_questions (id, survey_template_id, question_text, question_type, order_index, is_required, created_at)
SELECT hex(randomblob(16)), 'student_post_template_001', question_text, question_type, order_index, is_required, CURRENT_TIMESTAMP
FROM survey_questions WHERE survey_template_id = 'student_pre_template_001';

-- Verify the templates were created
SELECT st.name, st.survey_type, st.survey_period, COUNT(sq.id) as question_count
FROM survey_templates st
LEFT JOIN survey_questions sq ON st.id = sq.survey_template_id
WHERE st.pilot_id = '8172a27b-e81c-42ad-8dde-56a6020b9b22'
GROUP BY st.id;