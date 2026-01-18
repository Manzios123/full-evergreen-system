// backend/src/routes/phase6/survey-assignment.routes.ts
import { authenticateAndAuthorize } from '../../utils/auth-helper';

export async function handleSurveyAssignmentRoutes(req: Request, env: any): Promise<Response | null> {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;

  console.log(`Survey Assignment Route: ${method} ${path}`);

  // GET /api/survey-assignments/volunteer - Get ALL assignments for current volunteer
  if (path === '/api/survey-assignments/volunteer' && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['volunteer']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      
      // Get volunteer's pilot
      const userPilot = await env["evergreen0-db"].prepare(`
        SELECT pilot_id FROM user_pilots WHERE user_id = ?
      `).bind(user.id).first();
      
      if (!userPilot) {
        return new Response(JSON.stringify({ 
          message: 'Volunteer not assigned to any pilot',
          assignments: []
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      
      // Get ALL assignments for volunteer
      const assignments = await env["evergreen0-db"].prepare(`
        SELECT 
          sa.id,
          sa.survey_template_id,
          sa.due_date,
          sa.status,
          sa.created_at,
          sa.assigned_to_user_id,
          sa.assigned_to_pilot_id,
          sa.completed_at,
          st.name as survey_name,
          st.description as survey_description,
          st.survey_type,
          st.survey_period,
          st.pilot_id,
          p.name as pilot_name,
          u.full_name as assigned_by_name,
          CASE 
            WHEN sa.assigned_to_user_id = ? THEN 'volunteer_personal'
            WHEN sa.assigned_to_pilot_id = ? THEN 'student_survey'
          END as assignment_type
        FROM survey_assignments sa
        LEFT JOIN survey_templates st ON sa.survey_template_id = st.id
        LEFT JOIN pilots p ON st.pilot_id = p.id
        LEFT JOIN users u ON sa.assigned_by_user_id = u.id
        WHERE (
          (sa.assigned_to_user_id = ?)  -- Volunteer's personal surveys
          OR 
          (sa.assigned_to_pilot_id = ? AND st.survey_type = 'student')  -- Student surveys for their pilot
        )
        AND sa.status IN ('assigned', 'in_progress', 'completed')
        AND st.deleted_at IS NULL
        ORDER BY 
          CASE 
            WHEN sa.status = 'in_progress' THEN 1
            WHEN sa.status = 'assigned' THEN 2
            WHEN sa.status = 'completed' THEN 3
            ELSE 4
          END,
          sa.due_date ASC
      `).bind(user.id, userPilot.pilot_id, user.id, userPilot.pilot_id).all();
      
      return new Response(JSON.stringify(assignments.results), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      console.error('Error in /api/survey-assignments/volunteer:', error);
      return new Response(JSON.stringify({ 
        error: 'Failed to fetch assignments',
        details: error.message 
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // GET /api/survey-assignments/:id - Get specific assignment with template and questions
  if (path.startsWith('/api/survey-assignments/') && method === 'GET') {
    const pathParts = path.split('/');
    const assignmentId = pathParts[pathParts.length - 1];
    
    // Skip special routes
    const specialRoutes = ['volunteer', 'coordinator', 'student', 'admin', 'overview', 'start', 'submit-response', 'student-responses', 'bulk-activate', 'bulk-assign-pre', 'auto-assign-pre', 'auto-assign-on-join', 'assign-student', 'manual-assign-post'];
    if (specialRoutes.includes(assignmentId) || assignmentId.includes('?')) {
      return null;
    }
    
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      
      console.log(`Fetching assignment ${assignmentId} for user ${user.id}`);
      
      // Get assignment with template info
      const assignment = await env["evergreen0-db"].prepare(`
        SELECT 
          sa.*,
          st.name as survey_name,
          st.description as survey_description,
          st.survey_type,
          st.survey_period,
          st.pilot_id,
          p.name as pilot_name,
          u.full_name as assigned_by_name,
          uv.full_name as volunteer_name
        FROM survey_assignments sa
        LEFT JOIN survey_templates st ON sa.survey_template_id = st.id
        LEFT JOIN pilots p ON st.pilot_id = p.id
        LEFT JOIN users u ON sa.assigned_by_user_id = u.id
        LEFT JOIN users uv ON sa.assigned_to_user_id = uv.id
        WHERE sa.id = ?
          AND st.deleted_at IS NULL
      `).bind(assignmentId).first();
      
      if (!assignment) {
        console.log(`Assignment ${assignmentId} not found`);
        return new Response(JSON.stringify({ error: 'Assignment not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      const assgn = assignment as any;
      const surveyType = assgn.survey_type;
      
      // Authorization check
      const isAssignedToUser = assgn.assigned_to_user_id === user.id;
      const userRoles = Array.isArray(user.roles) ? user.roles : [user.role];
      const isAdmin = userRoles.includes('admin');
      const isCoordinator = userRoles.includes('coordinator');
      const isVolunteer = userRoles.includes('volunteer');
      
      let hasAccess = false;
      
      // Personal volunteer surveys
      if (surveyType === 'volunteer' && isAssignedToUser) {
        hasAccess = true;
      }
      // Student surveys for volunteers in the same pilot
      else if (surveyType === 'student' && isVolunteer) {
        const volunteerPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first();
        
        hasAccess = volunteerPilot && (volunteerPilot as any).pilot_id === assgn.pilot_id;
      }
      // Admin access
      else if (isAdmin) {
        hasAccess = true;
      }
      // Coordinator access to their pilot
      else if (isCoordinator && surveyType === 'student') {
        const userPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first();
        
        hasAccess = userPilot && (userPilot as any).pilot_id === assgn.pilot_id;
      }
      
      if (!hasAccess) {
        return new Response(JSON.stringify({ 
          error: 'Not authorized to view this assignment' 
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Get template questions
      const questions = await env["evergreen0-db"].prepare(`
        SELECT 
          id,
          survey_template_id,
          question_text,
          question_type,
          order_index,
          is_required,
          options,
          validation_rules
        FROM survey_questions 
        WHERE survey_template_id = ? 
          AND deleted_at IS NULL
        ORDER BY order_index
      `).bind(assgn.survey_template_id).all();
      
      // Check if already responded
      let completed_at = null;
      let completed = false;
      let response_id = null;
      
      if (surveyType === 'volunteer' && assgn.assigned_to_user_id) {
        const volunteerResponse = await env["evergreen0-db"].prepare(`
          SELECT id, submitted_at FROM volunteer_survey_responses 
          WHERE volunteer_id = ? 
            AND survey_template_id = ?
            AND pilot_id = ?
        `).bind(user.id, assgn.survey_template_id, assgn.pilot_id).first();
        
        if (volunteerResponse) {
          completed = true;
          completed_at = (volunteerResponse as any).submitted_at;
          response_id = (volunteerResponse as any).id;
        }
      } else if (surveyType === 'student') {
        const studentResponse = await env["evergreen0-db"].prepare(`
          SELECT id, submitted_at FROM student_survey_responses 
          WHERE submitted_by = ? 
            AND survey_template_id = ?
            AND pilot_id = ?
        `).bind(user.id, assgn.survey_template_id, assgn.pilot_id).first();
        
        if (studentResponse) {
          completed = true;
          completed_at = (studentResponse as any).submitted_at;
          response_id = (studentResponse as any).id;
        }
      }
      
      const assignmentWithCompleted = {
        ...assgn,
        completed: completed
      };
      
      return new Response(JSON.stringify({
        assignment: assignmentWithCompleted,
        questions: questions.results,
        completed: completed,
        completed_at: completed_at,
        response_id: response_id,
        can_edit: !completed
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      console.error(`Error in GET /api/survey-assignments/${assignmentId}:`, error);
      console.error('Error stack:', error.stack);
      return new Response(JSON.stringify({ 
        error: 'Failed to fetch assignment',
        message: error.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // POST /api/survey-assignments/submit-response - Submit survey response
  if (path === '/api/survey-assignments/submit-response' && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['volunteer']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      const body = await req.json();
      
      const { assignment_id, responses } = body;
      
      if (!assignment_id || !responses) {
        return new Response(JSON.stringify({ 
          error: 'assignment_id and responses are required' 
        }), { status: 400, headers: { 'Content-Type': 'application/json' } });
      }
      
      // Get assignment details
      const assignment = await env["evergreen0-db"].prepare(`
        SELECT sa.*, st.survey_type, st.pilot_id 
        FROM survey_assignments sa
        JOIN survey_templates st ON sa.survey_template_id = st.id
        WHERE sa.id = ?
      `).bind(assignment_id).first();
      
      if (!assignment) {
        return new Response(JSON.stringify({ error: 'Assignment not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      const assgn = assignment as any;
      const surveyType = assgn.survey_type;
      
      // Check authorization
      if (assgn.assigned_to_user_id === user.id) {
        // Volunteer's personal survey
      } else if (assgn.assigned_to_pilot_id) {
        // Student survey - check if volunteer is in the same pilot
        const volunteerPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first();
        
        if (!volunteerPilot || (volunteerPilot as any).pilot_id !== assgn.pilot_id) {
          return new Response(JSON.stringify({ 
            error: 'Not authorized to submit this survey' 
          }), { status: 403, headers: { 'Content-Type': 'application/json' } });
        }
      } else {
        return new Response(JSON.stringify({ 
          error: 'Not authorized to submit this survey' 
        }), { status: 403, headers: { 'Content-Type': 'application/json' } });
      }
      
      // Check if already submitted
      const pilotId = assgn.assigned_to_pilot_id || assgn.pilot_id;
      
      if (surveyType === 'volunteer' && assgn.assigned_to_user_id) {
        const existingResponse = await env["evergreen0-db"].prepare(`
          SELECT id FROM volunteer_survey_responses 
          WHERE volunteer_id = ? 
            AND survey_template_id = ?
            AND pilot_id = ?
        `).bind(user.id, assgn.survey_template_id, pilotId).first();
        
        if (existingResponse) {
          return new Response(JSON.stringify({ 
            error: 'Survey already submitted. Cannot edit after submission.' 
          }), { status: 400, headers: { 'Content-Type': 'application/json' } });
        }
      } else if (surveyType === 'student') {
        const existingResponse = await env["evergreen0-db"].prepare(`
          SELECT id FROM student_survey_responses 
          WHERE submitted_by = ? 
            AND survey_template_id = ?
            AND pilot_id = ?
        `).bind(user.id, assgn.survey_template_id, pilotId).first();
        
        if (existingResponse) {
          return new Response(JSON.stringify({ 
            error: 'Student survey already submitted. Cannot edit after submission.' 
          }), { status: 400, headers: { 'Content-Type': 'application/json' } });
        }
      }
      
      // Start transaction-like batch processing
      const responseId = crypto.randomUUID();
      const submittedAt = new Date().toISOString();
      
      if (surveyType === 'volunteer' && assgn.assigned_to_user_id) {
        // Create volunteer survey response (basic record)
        await env["evergreen0-db"].prepare(`
          INSERT INTO volunteer_survey_responses (
            id, volunteer_id, pilot_id, survey_template_id, submitted_at
          ) VALUES (?, ?, ?, ?, ?)
        `).bind(
          responseId,
          user.id,
          pilotId,
          assgn.survey_template_id,
          submittedAt
        ).run();
        
        // Save individual answers to volunteer_survey_answers
        const answerStatements: any[] = [];
        for (const [questionId, answer] of Object.entries(responses)) {
          if (questionId !== 'total_students') { // Skip metadata fields
            const answerId = crypto.randomUUID();
            // Try with survey_response_id (common column name)
            answerStatements.push(
              env["evergreen0-db"].prepare(`
                INSERT INTO volunteer_survey_answers (id, survey_response_id, question_id, answer)
                VALUES (?, ?, ?, ?)
              `).bind(answerId, responseId, questionId, JSON.stringify(answer))
            );
          }
        }
        
        if (answerStatements.length > 0) {
          await env["evergreen0-db"].batch(answerStatements);
        }
        
        // Update assignment status
        await env["evergreen0-db"].prepare(`
          UPDATE survey_assignments 
          SET status = 'completed', 
              completed_at = ?,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).bind(submittedAt, assignment_id).run();
        
      } else if (surveyType === 'student') {
        // Create student survey response
        const totalStudents = responses.total_students || 0;
        
        await env["evergreen0-db"].prepare(`
          INSERT INTO student_survey_responses (
            id, pilot_id, survey_template_id, submitted_by, total_students, submitted_at
          ) VALUES (?, ?, ?, ?, ?, ?)
        `).bind(
          responseId,
          pilotId,
          assgn.survey_template_id,
          user.id, // submitted_by
          totalStudents,
          submittedAt
        ).run();
        
        // Save individual answers to student_survey_answers
        const answerStatements: any[] = [];
        for (const [questionId, answer] of Object.entries(responses)) {
          if (questionId !== 'total_students') { // Skip metadata fields
            const answerId = crypto.randomUUID();
            // Try with survey_response_id (common column name)
            answerStatements.push(
              env["evergreen0-db"].prepare(`
                INSERT INTO student_survey_answers (id, survey_response_id, question_id, answer)
                VALUES (?, ?, ?, ?)
              `).bind(answerId, responseId, questionId, JSON.stringify(answer))
            );
          }
        }
        
        if (answerStatements.length > 0) {
          await env["evergreen0-db"].batch(answerStatements);
        }
        
        // For student surveys, update assignment only if it's assigned to this user
        // (student surveys can have multiple submissions from different volunteers)
        if (assgn.assigned_to_user_id === user.id) {
          await env["evergreen0-db"].prepare(`
            UPDATE survey_assignments 
            SET status = 'completed', 
                completed_at = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `).bind(submittedAt, assignment_id).run();
        }
      }
      
      return new Response(JSON.stringify({ 
        message: 'Survey submitted successfully',
        response_id: responseId,
        submitted_at: submittedAt,
        assignment_id: assignment_id
      }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      console.error('Error in /api/survey-assignments/submit-response:', error);
      return new Response(JSON.stringify({ 
        error: 'Failed to submit survey',
        message: error.message 
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // GET /api/survey-assignments/coordinator/student - Get student survey assignments for coordinator
  if (path === '/api/survey-assignments/coordinator/student' && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['coordinator', 'admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      
      // Get coordinator's pilot
      const userPilot = await env["evergreen0-db"].prepare(`
        SELECT pilot_id FROM user_pilots WHERE user_id = ?
      `).bind(user.id).first();
      
      if (!userPilot) {
        return new Response(JSON.stringify({ 
          error: 'Coordinator not assigned to any pilot' 
        }), { status: 400, headers: { 'Content-Type': 'application/json' } });
      }
      
      // Get student survey assignments for this pilot
      const assignments = await env["evergreen0-db"].prepare(`
        SELECT 
          sa.id,
          sa.survey_template_id,
          sa.assigned_to_pilot_id,
          sa.due_date,
          sa.status,
          sa.created_at,
          sa.completed_at,
          st.name as survey_name,
          st.description as survey_description,
          st.survey_type,
          st.survey_period,
          p.name as pilot_name,
          u.full_name as assigned_by_name,
          COUNT(DISTINCT sr.id) as response_count
        FROM survey_assignments sa
        LEFT JOIN survey_templates st ON sa.survey_template_id = st.id
        LEFT JOIN pilots p ON st.pilot_id = p.id
        LEFT JOIN users u ON sa.assigned_by_user_id = u.id
        LEFT JOIN student_survey_responses sr ON sa.id = sr.assignment_id
        WHERE sa.assigned_to_pilot_id = ?
          AND st.survey_type = 'student'
          AND st.deleted_at IS NULL
        GROUP BY sa.id, sa.survey_template_id, sa.assigned_to_pilot_id, sa.due_date, 
                 sa.status, sa.created_at, sa.completed_at, st.name, st.description, 
                 st.survey_type, st.survey_period, p.name, u.full_name
        ORDER BY sa.due_date ASC
      `).bind(userPilot.pilot_id).all();
      
      return new Response(JSON.stringify(assignments.results), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      console.error('Error in /api/survey-assignments/coordinator/student:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // POST /api/survey-assignments/auto-assign-pre - Auto-assign pre-survey to new volunteer
  if (path === '/api/survey-assignments/auto-assign-pre' && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['admin', 'coordinator']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user: adminUser } = auth;
      const body = await req.json();
      
      const { volunteer_id, pilot_id } = body;
      
      if (!volunteer_id || !pilot_id) {
        return new Response(JSON.stringify({ 
          error: 'volunteer_id and pilot_id are required' 
        }), { status: 400, headers: { 'Content-Type': 'application/json' } });
      }
      
      // Find volunteer pre-survey template for this pilot
      const preSurveyTemplate = await env["evergreen0-db"].prepare(`
        SELECT id FROM survey_templates 
        WHERE pilot_id = ? 
          AND survey_type = 'volunteer' 
          AND survey_period = 'pre_pilot'
          AND deleted_at IS NULL
        LIMIT 1
      `).bind(pilot_id).first();
      
      if (!preSurveyTemplate) {
        return new Response(JSON.stringify({ 
          error: 'No pre-survey template found for this pilot' 
        }), { status: 404, headers: { 'Content-Type': 'application/json' } });
      }
      
      // Check if assignment already exists
      const existingAssignment = await env["evergreen0-db"].prepare(`
        SELECT id FROM survey_assignments 
        WHERE assigned_to_user_id = ? 
          AND survey_template_id = ?
          AND status != 'completed'
      `).bind(volunteer_id, (preSurveyTemplate as any).id).first();
      
      if (existingAssignment) {
        return new Response(JSON.stringify({ 
          message: 'Pre-survey already assigned to this volunteer',
          assignment_id: (existingAssignment as any).id
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      
      // Calculate due date (1 week from now)
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 7);
      
      // Create volunteer survey assignment
      const assignmentId = crypto.randomUUID();
      await env["evergreen0-db"].prepare(`
        INSERT INTO survey_assignments (
          id, survey_template_id, assigned_to_user_id, assigned_to_pilot_id, assigned_by_user_id,
          due_date, status, created_at, updated_at, completed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL)
      `).bind(
        assignmentId,
        (preSurveyTemplate as any).id,
        volunteer_id,
        pilot_id,
        adminUser.id,
        dueDate.toISOString().split('T')[0],
        'assigned'
      ).run();
      
      // Auto-assign student surveys for this pilot
      const studentTemplates = await env["evergreen0-db"].prepare(`
        SELECT id FROM survey_templates 
        WHERE pilot_id = ? 
          AND survey_type = 'student'
          AND deleted_at IS NULL
      `).bind(pilot_id).all();
      
      const studentAssignmentIds: string[] = [];
      
      for (const template of studentTemplates.results) {
        const existingStudentAssignment = await env["evergreen0-db"].prepare(`
          SELECT id FROM survey_assignments 
          WHERE assigned_to_pilot_id = ? 
            AND survey_template_id = ?
            AND status != 'completed'
        `).bind(pilot_id, template.id).first();
        
        if (!existingStudentAssignment) {
          const studentAssignmentId = crypto.randomUUID();
          await env["evergreen0-db"].prepare(`
            INSERT INTO survey_assignments (
              id, survey_template_id, assigned_to_pilot_id, assigned_by_user_id,
              due_date, status, created_at, updated_at, completed_at
            ) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL)
          `).bind(
            studentAssignmentId,
            template.id,
            pilot_id,
            adminUser.id,
            dueDate.toISOString().split('T')[0],
            'assigned'
          ).run();
          
          studentAssignmentIds.push(studentAssignmentId);
        }
      }
      
      return new Response(JSON.stringify({ 
        message: 'Pre-survey assigned successfully',
        assignment_id: assignmentId,
        student_assignment_ids: studentAssignmentIds,
        due_date: dueDate.toISOString().split('T')[0],
        status: 'assigned'
      }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      console.error('Error in /api/survey-assignments/auto-assign-pre:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // POST /api/survey-assignments/manual-assign-post - Manually assign post-survey
  if (path === '/api/survey-assignments/manual-assign-post' && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user: adminUser } = auth;
      const body = await req.json();
      
      const { volunteer_id, pilot_id, due_date_days = 7 } = body;
      
      if (!volunteer_id || !pilot_id) {
        return new Response(JSON.stringify({ 
          error: 'volunteer_id and pilot_id are required' 
        }), { status: 400, headers: { 'Content-Type': 'application/json' } });
      }
      
      // Find volunteer post-survey template
      const postSurveyTemplate = await env["evergreen0-db"].prepare(`
        SELECT id FROM survey_templates 
        WHERE pilot_id = ? 
          AND survey_type = 'volunteer' 
          AND survey_period = 'post_pilot'
          AND deleted_at IS NULL
        LIMIT 1
      `).bind(pilot_id).first();
      
      if (!postSurveyTemplate) {
        return new Response(JSON.stringify({ 
          error: 'No post-survey template found for this pilot' 
        }), { status: 404, headers: { 'Content-Type': 'application/json' } });
      }
      
      // Calculate due date
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + parseInt(due_date_days.toString()));
      
      // Create assignment
      const assignmentId = crypto.randomUUID();
      await env["evergreen0-db"].prepare(`
        INSERT INTO survey_assignments (
          id, survey_template_id, assigned_to_user_id, assigned_by_user_id,
          due_date, status, created_at, updated_at, completed_at
        ) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL)
      `).bind(
        assignmentId,
        (postSurveyTemplate as any).id,
        volunteer_id,
        adminUser.id,
        dueDate.toISOString().split('T')[0],
        'assigned'
      ).run();
      
      return new Response(JSON.stringify({ 
        message: 'Post-survey assigned successfully',
        assignment_id: assignmentId,
        due_date: dueDate.toISOString().split('T')[0]
      }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      console.error('Error in /api/survey-assignments/manual-assign-post:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' } 
      });
    }
  }

  // POST /api/survey-assignments/assign-student - Assign student survey to pilot
  if (path === '/api/survey-assignments/assign-student' && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['admin', 'coordinator']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user: adminUser } = auth;
      const body = await req.json();
      
      const { pilot_id, survey_template_id, due_date_days = 7 } = body;
      
      if (!pilot_id || !survey_template_id) {
        return new Response(JSON.stringify({ 
          error: 'pilot_id and survey_template_id are required' 
        }), { status: 400, headers: { 'Content-Type': 'application/json' } });
      }
      
      // Verify template exists and is for students
      const template = await env["evergreen0-db"].prepare(`
        SELECT id, survey_type FROM survey_templates 
        WHERE id = ? 
          AND survey_type = 'student'
          AND deleted_at IS NULL
      `).bind(survey_template_id).first();
      
      if (!template) {
        return new Response(JSON.stringify({ 
          error: 'Student survey template not found' 
        }), { status: 404, headers: { 'Content-Type': 'application/json' } });
      }
      
      // Check if assignment already exists for this pilot and template
      const existingAssignment = await env["evergreen0-db"].prepare(`
        SELECT id FROM survey_assignments 
        WHERE assigned_to_pilot_id = ? 
          AND survey_template_id = ?
          AND status != 'completed'
      `).bind(pilot_id, survey_template_id).first();
      
      if (existingAssignment) {
        return new Response(JSON.stringify({ 
          message: 'Student survey already assigned to this pilot',
          assignment_id: (existingAssignment as any).id
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      
      // Calculate due date
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + parseInt(due_date_days.toString()));
      
      // Create assignment
      const assignmentId = crypto.randomUUID();
      await env["evergreen0-db"].prepare(`
        INSERT INTO survey_assignments (
          id, survey_template_id, assigned_to_pilot_id, assigned_by_user_id,
          due_date, status, created_at, updated_at, completed_at
        ) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL)
      `).bind(
        assignmentId,
        survey_template_id,
        pilot_id,
        adminUser.id,
        dueDate.toISOString().split('T')[0],
        'assigned'
      ).run();
      
      return new Response(JSON.stringify({ 
        message: 'Student survey assigned successfully',
        assignment_id: assignmentId,
        due_date: dueDate.toISOString().split('T')[0]
      }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      console.error('Error in /api/survey-assignments/assign-student:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // POST /api/survey-assignments/bulk-assign-pre - Assign pre-surveys to all volunteers in pilot
  if (path === '/api/survey-assignments/bulk-assign-pre' && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user: adminUser } = auth;
      const body = await req.json();
      
      const { pilot_id } = body;
      
      if (!pilot_id) {
        return new Response(JSON.stringify({ 
          error: 'pilot_id is required' 
        }), { status: 400, headers: { 'Content-Type': 'application/json' } });
      }
      
      // Find volunteer pre-survey template
      const preSurveyTemplate = await env["evergreen0-db"].prepare(`
        SELECT id FROM survey_templates 
        WHERE pilot_id = ? 
          AND survey_type = 'volunteer' 
          AND survey_period = 'pre_pilot'
          AND deleted_at IS NULL
        LIMIT 1
      `).bind(pilot_id).first();
      
      if (!preSurveyTemplate) {
        return new Response(JSON.stringify({ 
          error: 'No pre-survey template found for this pilot' 
        }), { status: 404, headers: { 'Content-Type': 'application/json' } });
      }
      
      // Get all volunteers in this pilot
      const volunteers = await env["evergreen0-db"].prepare(`
        SELECT u.id as user_id
        FROM users u
        INNER JOIN user_roles ur ON u.id = ur.user_id
        INNER JOIN roles r ON ur.role_id = r.id
        INNER JOIN user_pilots up ON u.id = up.user_id
        WHERE r.name = 'volunteer' 
          AND up.pilot_id = ?
          AND u.deleted_at IS NULL
      `).bind(pilot_id).all();
      
      interface BulkAssignResults {
        assigned: number;
        already_assigned: number;
        errors: number;
        assignments: string[];
        student_assignments: string[];
      }
      
      const results: BulkAssignResults = {
        assigned: 0,
        already_assigned: 0,
        errors: 0,
        assignments: [],
        student_assignments: []
      };
      
      // Calculate due date (1 week from now)
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 7);
      const dueDateStr = dueDate.toISOString().split('T')[0];
      
      // Auto-assign student surveys for this pilot (once for all volunteers)
      const studentTemplates = await env["evergreen0-db"].prepare(`
        SELECT id FROM survey_templates 
        WHERE pilot_id = ? 
          AND survey_type = 'student'
          AND deleted_at IS NULL
      `).bind(pilot_id).all();
      
      for (const template of studentTemplates.results) {
        const existingStudentAssignment = await env["evergreen0-db"].prepare(`
          SELECT id FROM survey_assignments 
          WHERE assigned_to_pilot_id = ? 
            AND survey_template_id = ?
            AND status != 'completed'
        `).bind(pilot_id, template.id).first();
        
        if (!existingStudentAssignment) {
          const studentAssignmentId = crypto.randomUUID();
          await env["evergreen0-db"].prepare(`
            INSERT INTO survey_assignments (
              id, survey_template_id, assigned_to_pilot_id, assigned_by_user_id,
              due_date, status, created_at, updated_at, completed_at
            ) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL)
          `).bind(
            studentAssignmentId,
            template.id,
            pilot_id,
            adminUser.id,
            dueDateStr,
            'assigned'
          ).run();
          
          results.student_assignments.push(studentAssignmentId);
        }
      }
      
      // Assign survey to each volunteer
      for (const volunteer of volunteers.results) {
        try {
          // Check if already assigned
          const existing = await env["evergreen0-db"].prepare(`
            SELECT id FROM survey_assignments 
            WHERE assigned_to_user_id = ? 
              AND survey_template_id = ?
              AND status != 'completed'
          `).bind((volunteer as any).user_id, (preSurveyTemplate as any).id).first();
          
          if (existing) {
            results.already_assigned++;
            continue;
          }
          
          // Create assignment
          const assignmentId = crypto.randomUUID();
          await env["evergreen0-db"].prepare(`
            INSERT INTO survey_assignments (
              id, survey_template_id, assigned_to_user_id, assigned_to_pilot_id, assigned_by_user_id,
              due_date, status, created_at, updated_at, completed_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL)
          `).bind(
            assignmentId,
            (preSurveyTemplate as any).id,
            (volunteer as any).user_id,
            pilot_id,
            adminUser.id,
            dueDateStr,
            'assigned'
          ).run();
          
          results.assigned++;
          results.assignments.push(assignmentId);
        } catch (error) {
          results.errors++;
          console.error(`Error assigning survey to volunteer ${(volunteer as any).user_id}:`, error);
        }
      }
      
      return new Response(JSON.stringify({
        message: `Pre-surveys assigned successfully`,
        ...results,
        due_date: dueDateStr
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      console.error('Error in /api/survey-assignments/bulk-assign-pre:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // PUT /api/survey-assignments/:id - Update assignment (extend due date, change status)
  if (path.startsWith('/api/survey-assignments/') && method === 'PUT') {
    const pathParts = path.split('/');
    const assignmentId = pathParts[pathParts.length - 1];
    
    // Skip special routes
    if (assignmentId.includes('?') || assignmentId === 'submit-response') {
      return null;
    }
    
    try {
      const auth = await authenticateAndAuthorize(req, env, ['admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const body = await req.json();
      
      // Check assignment exists
      const assignment = await env["evergreen0-db"].prepare(`
        SELECT id, status FROM survey_assignments WHERE id = ?
      `).bind(assignmentId).first();
      
      if (!assignment) {
        return new Response(JSON.stringify({ error: 'Assignment not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Validate status transition
      const currentStatus = (assignment as any).status;
      const newStatus = body.status;
      
      if (newStatus) {
        if (currentStatus === 'completed' && newStatus !== 'completed') {
          return new Response(JSON.stringify({ 
            error: 'Cannot modify completed survey' 
          }), { status: 400, headers: { 'Content-Type': 'application/json' } });
        }
      }
      
      // Build update query
      const updates: string[] = [];
      const params: any[] = [];
      
      if (body.due_date) {
        updates.push('due_date = ?');
        params.push(body.due_date);
      }
      
      if (body.status) {
        updates.push('status = ?');
        params.push(body.status);
      }
      
      if (body.completed_at) {
        updates.push('completed_at = ?');
        params.push(body.completed_at);
      }
      
      if (updates.length === 0) {
        return new Response(JSON.stringify({ 
          error: 'No updates provided' 
        }), { status: 400, headers: { 'Content-Type': 'application/json' } });
      }
      
      updates.push('updated_at = CURRENT_TIMESTAMP');
      params.push(assignmentId);
      
      await env["evergreen0-db"].prepare(`
        UPDATE survey_assignments 
        SET ${updates.join(', ')}
        WHERE id = ?
      `).bind(...params).run();
      
      return new Response(JSON.stringify({ 
        message: 'Assignment updated successfully' 
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      console.error('Error in PUT /api/survey-assignments/:id:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // POST /api/survey-assignments/auto-assign-on-join - Trigger when volunteer joins pilot
  if (path === '/api/survey-assignments/auto-assign-on-join' && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['admin', 'coordinator']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user: adminUser } = auth;
      const body = await req.json();
      
      const { volunteer_id, pilot_id } = body;
      
      if (!volunteer_id || !pilot_id) {
        return new Response(JSON.stringify({ 
          error: 'volunteer_id and pilot_id are required' 
        }), { status: 400, headers: { 'Content-Type': 'application/json' } });
      }
      
      // Call the auto-assign-pre endpoint logic internally
      const preSurveyTemplate = await env["evergreen0-db"].prepare(`
        SELECT id FROM survey_templates 
        WHERE pilot_id = ? 
          AND survey_type = 'volunteer' 
          AND survey_period = 'pre_pilot'
          AND deleted_at IS NULL
        LIMIT 1
      `).bind(pilot_id).first();
      
      if (!preSurveyTemplate) {
        return new Response(JSON.stringify({ 
          error: 'No pre-survey template found for this pilot' 
        }), { status: 404, headers: { 'Content-Type': 'application/json' } });
      }
      
      const existingAssignment = await env["evergreen0-db"].prepare(`
        SELECT id FROM survey_assignments 
        WHERE assigned_to_user_id = ? 
          AND survey_template_id = ?
          AND status != 'completed'
      `).bind(volunteer_id, (preSurveyTemplate as any).id).first();
      
      if (existingAssignment) {
        return new Response(JSON.stringify({ 
          message: 'Pre-survey already assigned to this volunteer',
          assignment_id: (existingAssignment as any).id
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 7);
      
      const assignmentId = crypto.randomUUID();
      await env["evergreen0-db"].prepare(`
        INSERT INTO survey_assignments (
          id, survey_template_id, assigned_to_user_id, assigned_by_user_id,
          due_date, status, created_at, updated_at, completed_at
        ) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL)
      `).bind(
        assignmentId,
        (preSurveyTemplate as any).id,
        volunteer_id,
        adminUser.id,
        dueDate.toISOString().split('T')[0],
        'assigned'
      ).run();
      
      return new Response(JSON.stringify({ 
        message: 'Pre-survey auto-assigned successfully on pilot join',
        assignment_id: assignmentId,
        due_date: dueDate.toISOString().split('T')[0]
      }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      console.error('Error in /api/survey-assignments/auto-assign-on-join:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // POST /api/survey-assignments/start - Mark survey as in_progress when volunteer starts
  if (path === '/api/survey-assignments/start' && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['volunteer']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      const body = await req.json();
      
      const { assignment_id } = body;
      
      if (!assignment_id) {
        return new Response(JSON.stringify({ 
          error: 'assignment_id is required' 
        }), { status: 400, headers: { 'Content-Type': 'application/json' } });
      }
      
      // Verify assignment belongs to this volunteer
      const assignment = await env["evergreen0-db"].prepare(`
        SELECT id, status, survey_template_id, assigned_to_user_id, assigned_to_pilot_id
        FROM survey_assignments 
        WHERE id = ?
      `).bind(assignment_id).first();
      
      if (!assignment) {
        return new Response(JSON.stringify({ 
          error: 'Assignment not found' 
        }), { status: 404, headers: { 'Content-Type': 'application/json' } });
      }
      
      const assgn = assignment as any;
      
      // Check authorization
      if (assgn.assigned_to_user_id === user.id) {
        // Volunteer's personal survey
      } else if (assgn.assigned_to_pilot_id) {
        // Student survey - check if volunteer is in the same pilot
        const volunteerPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first();
        
        if (!volunteerPilot || (volunteerPilot as any).pilot_id !== assgn.assigned_to_pilot_id) {
          return new Response(JSON.stringify({ 
            error: 'Not authorized to start this survey' 
          }), { status: 403, headers: { 'Content-Type': 'application/json' } });
        }
      } else {
        return new Response(JSON.stringify({ 
          error: 'Not authorized to start this survey' 
        }), { status: 403, headers: { 'Content-Type': 'application/json' } });
      }
      
      if (assgn.status === 'completed') {
        return new Response(JSON.stringify({ 
          error: 'Cannot start completed survey' 
        }), { status: 400, headers: { 'Content-Type': 'application/json' } });
      }
      
      // Update to 'in_progress'
      await env["evergreen0-db"].prepare(`
        UPDATE survey_assignments 
        SET status = 'in_progress', updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).bind(assignment_id).run();
      
      return new Response(JSON.stringify({ 
        message: 'Survey marked as in progress',
        assignment_id: assignment_id,
        status: 'in_progress'
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      console.error('Error in /api/survey-assignments/start:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // GET /api/survey-assignments/student-responses - Get student survey responses submitted by volunteer
  if (path === '/api/survey-assignments/student-responses' && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['volunteer']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      
      // Get volunteer's pilot
      const userPilot = await env["evergreen0-db"].prepare(`
        SELECT pilot_id FROM user_pilots WHERE user_id = ?
      `).bind(user.id).first();
      
      if (!userPilot) {
        return new Response(JSON.stringify({ 
          message: 'Volunteer not assigned to any pilot',
          responses: []
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      
      // Get student survey responses submitted by this volunteer
      const responses = await env["evergreen0-db"].prepare(`
        SELECT 
          sr.id,
          sr.assignment_id,
          sr.submitted_at,
          sa.survey_template_id,
          sa.status as assignment_status,
          sa.completed_at,
          st.name as survey_name,
          st.description as survey_description,
          st.survey_period
        FROM student_survey_responses sr
        JOIN survey_assignments sa ON sr.assignment_id = sa.id
        JOIN survey_templates st ON sa.survey_template_id = st.id
        WHERE sr.submitted_by = ?
          AND sr.pilot_id = ?
        ORDER BY sr.submitted_at DESC
      `).bind(user.id, userPilot.pilot_id).all();
      
      return new Response(JSON.stringify(responses.results), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      console.error('Error in /api/survey-assignments/student-responses:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // POST /api/survey-assignments/bulk-activate - Activate multiple pending assignments
  if (path === '/api/survey-assignments/bulk-activate' && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['admin', 'coordinator']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const body = await req.json();
      const { assignment_ids } = body;
      
      if (!assignment_ids || !Array.isArray(assignment_ids) || assignment_ids.length === 0) {
        return new Response(JSON.stringify({ 
          error: 'assignment_ids array is required' 
        }), { status: 400, headers: { 'Content-Type': 'application/json' } });
      }
      
      // Update all assignments to 'assigned'
      const placeholders = assignment_ids.map(() => '?').join(',');
      const params = ['assigned', ...assignment_ids];
      
      await env["evergreen0-db"].prepare(`
        UPDATE survey_assignments 
        SET status = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id IN (${placeholders})
          AND status = 'pending'
      `).bind(...params).run();
      
      // Get updated count
      const updated = await env["evergreen0-db"].prepare(`
        SELECT changes() as count
      `).first();
      
      return new Response(JSON.stringify({
        message: 'Assignments activated successfully',
        activated_count: (updated as any).count,
        total_requested: assignment_ids.length
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      console.error('Error in /api/survey-assignments/bulk-activate:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // GET /api/survey-assignments/admin/overview - Admin overview of all assignments
  if (path === '/api/survey-assignments/admin/overview' && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const overview = await env["evergreen0-db"].prepare(`
        SELECT 
          st.survey_type,
          sa.status,
          COUNT(*) as count,
          AVG(julianday(sa.due_date) - julianday(sa.created_at)) as avg_days_until_due,
          SUM(CASE WHEN sa.completed_at IS NOT NULL THEN 1 ELSE 0 END) as completed_count
        FROM survey_assignments sa
        JOIN survey_templates st ON sa.survey_template_id = st.id
        WHERE st.deleted_at IS NULL
        GROUP BY st.survey_type, sa.status
        ORDER BY st.survey_type, sa.status
      `).all();
      
      return new Response(JSON.stringify(overview.results), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      console.error('Error in /api/survey-assignments/admin/overview:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  return null;
}