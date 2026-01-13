// backend/src/routes/phase6/survey-response.routes.ts - UPDATED VERSION
import { authenticateAndAuthorize } from '../../utils/auth-helper';

export async function handleSurveyResponseRoutes(req: Request, env: any): Promise<Response | null> {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;

  // POST /api/survey-responses/activity/:activity_id - Submit activity monitoring survey (volunteer)
  if (path.match(/^\/api\/survey-responses\/activity\/[^\/]+$/) && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['volunteer']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const activityId = path.split('/').pop();
      const { user } = auth;
      const body = await req.json();
      
      const { survey_template_id, total_students, responses } = body;
      
      if (!survey_template_id || total_students === undefined || !responses) {
        return new Response(JSON.stringify({ 
          error: 'survey_template_id, total_students, and responses are required' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check if template exists and is for activity monitoring
      const template = await env["evergreen0-db"].prepare(`
        SELECT * FROM survey_templates 
        WHERE id = ? AND survey_type = 'activity_monitoring' AND deleted_at IS NULL
      `).bind(survey_template_id).first();
      
      if (!template) {
        return new Response(JSON.stringify({ 
          error: 'Survey template not found or not for activity monitoring' 
        }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check if activity exists and belongs to volunteer
      const activity = await env["evergreen0-db"].prepare(`
        SELECT * FROM activities 
        WHERE id = ? AND volunteer_id = ? AND deleted_at IS NULL
      `).bind(activityId, user.id).first();
      
      if (!activity) {
        return new Response(JSON.stringify({ error: 'Activity not found or not authorized' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check if volunteer belongs to the same pilot as the template
      const userPilot = await env["evergreen0-db"].prepare(`
        SELECT pilot_id FROM user_pilots WHERE user_id = ?
      `).bind(user.id).first();
      
      if (!userPilot || userPilot.pilot_id !== template.pilot_id) {
        return new Response(JSON.stringify({ 
          error: 'Not authorized to use this survey template for this pilot' 
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check if survey already submitted for this activity
      const existingSurvey = await env["evergreen0-db"].prepare(`
        SELECT * FROM activity_survey_responses 
        WHERE activity_id = ?
      `).bind(activityId).first();
      
      if (existingSurvey) {
        return new Response(JSON.stringify({ error: 'Survey already submitted for this activity' }), {
          status: 409,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Create survey response
      const responseId = crypto.randomUUID();
      const result = await env["evergreen0-db"].prepare(`
        INSERT INTO activity_survey_responses 
        (id, activity_id, survey_template_id, submitted_by, total_students, created_at)
        VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `).bind(responseId, activityId, survey_template_id, user.id, total_students).run();
      
      if (result.success) {
        // Insert individual question responses
        for (const [questionId, answer] of Object.entries(responses)) {
          await env["evergreen0-db"].prepare(`
            INSERT INTO activity_survey_answers 
            (id, survey_response_id, question_id, answer, created_at)
            VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
          `).bind(crypto.randomUUID(), responseId, questionId, JSON.stringify(answer)).run();
        }
        
        return new Response(JSON.stringify({ 
          message: 'Activity survey submitted successfully',
          responseId,
          activityId
        }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' }
        });
      } else {
        return new Response(JSON.stringify({ error: 'Failed to submit survey' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // POST /api/survey-responses/student - Submit aggregated student survey (coordinator)
  if (path === '/api/survey-responses/student' && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['coordinator', 'admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      const body = await req.json();
      
      const { pilot_id, survey_template_id, responses, total_students, activity_id } = body;
      
      if (!pilot_id || !survey_template_id || !responses || total_students === undefined) {
        return new Response(JSON.stringify({ 
          error: 'pilot_id, survey_template_id, responses, and total_students are required' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check if template exists and is for students
      const template = await env["evergreen0-db"].prepare(`
        SELECT * FROM survey_templates 
        WHERE id = ? AND survey_type = 'student' AND deleted_at IS NULL
      `).bind(survey_template_id).first();
      
      if (!template) {
        return new Response(JSON.stringify({ 
          error: 'Survey template not found or not for students' 
        }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check if template belongs to the specified pilot
      if (template.pilot_id !== pilot_id) {
        return new Response(JSON.stringify({ 
          error: 'Survey template does not belong to the specified pilot' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check if coordinator has access to this pilot
      if (user.roles.includes('coordinator')) {
        const userPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first();
        
        if (!userPilot || userPilot.pilot_id !== pilot_id) {
          return new Response(JSON.stringify({ 
            error: 'Not authorized to submit surveys for this pilot' 
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      // Create student survey response
      const responseId = crypto.randomUUID();
      const result = await env["evergreen0-db"].prepare(`
        INSERT INTO student_survey_responses 
        (id, pilot_id, survey_template_id, submitted_by, total_students, activity_id, submitted_at)
        VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `).bind(responseId, pilot_id, survey_template_id, user.id, total_students, activity_id || null).run();
      
      if (result.success) {
        // Insert individual question responses
        for (const [questionId, answer] of Object.entries(responses)) {
          await env["evergreen0-db"].prepare(`
            INSERT INTO student_survey_answers 
            (id, survey_response_id, question_id, answer, created_at)
            VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
          `).bind(crypto.randomUUID(), responseId, questionId, JSON.stringify(answer)).run();
        }
        
        return new Response(JSON.stringify({ 
          message: 'Student survey submitted successfully',
          responseId,
          pilot_id
        }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' }
        });
      } else {
        return new Response(JSON.stringify({ error: 'Failed to submit student survey' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // POST /api/survey-responses/volunteer - Submit volunteer survey (volunteer)
  if (path === '/api/survey-responses/volunteer' && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['volunteer']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      const body = await req.json();
      
      const { pilot_id, survey_template_id, responses } = body;
      
      if (!pilot_id || !survey_template_id || !responses) {
        return new Response(JSON.stringify({ 
          error: 'pilot_id, survey_template_id, and responses are required' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check if template exists and is for volunteers
      const template = await env["evergreen0-db"].prepare(`
        SELECT * FROM survey_templates 
        WHERE id = ? AND survey_type = 'volunteer' AND deleted_at IS NULL
      `).bind(survey_template_id).first();
      
      if (!template) {
        return new Response(JSON.stringify({ 
          error: 'Survey template not found or not for volunteers' 
        }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check if template belongs to the specified pilot
      if (template.pilot_id !== pilot_id) {
        return new Response(JSON.stringify({ 
          error: 'Survey template does not belong to the specified pilot' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check if volunteer belongs to this pilot
      const userPilot = await env["evergreen0-db"].prepare(`
        SELECT pilot_id FROM user_pilots WHERE user_id = ?
      `).bind(user.id).first();
      
      if (!userPilot || userPilot.pilot_id !== pilot_id) {
        return new Response(JSON.stringify({ 
          error: 'Not authorized to submit surveys for this pilot' 
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check if volunteer already submitted survey for this template and pilot
      const existingSurvey = await env["evergreen0-db"].prepare(`
        SELECT * FROM volunteer_survey_responses 
        WHERE volunteer_id = ? AND pilot_id = ? AND survey_template_id = ?
      `).bind(user.id, pilot_id, survey_template_id).first();
      
      if (existingSurvey) {
        return new Response(JSON.stringify({ 
          error: 'Survey already submitted for this pilot and template' 
        }), {
          status: 409,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Create volunteer survey response
      const responseId = crypto.randomUUID();
      const result = await env["evergreen0-db"].prepare(`
        INSERT INTO volunteer_survey_responses 
        (id, volunteer_id, pilot_id, survey_template_id, submitted_at)
        VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
      `).bind(responseId, user.id, pilot_id, survey_template_id).run();
      
      if (result.success) {
        // Insert individual question responses
        for (const [questionId, answer] of Object.entries(responses)) {
          await env["evergreen0-db"].prepare(`
            INSERT INTO volunteer_survey_answers 
            (id, survey_response_id, question_id, answer, created_at)
            VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
          `).bind(crypto.randomUUID(), responseId, questionId, JSON.stringify(answer)).run();
        }
        
        return new Response(JSON.stringify({ 
          message: 'Volunteer survey submitted successfully',
          responseId,
          pilot_id
        }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' }
        });
      } else {
        return new Response(JSON.stringify({ error: 'Failed to submit volunteer survey' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // GET /api/survey-responses/activity/:activity_id - Get survey responses for activity
  if (path.match(/^\/api\/survey-responses\/activity\/[^\/]+$/) && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      
      const activityId = path.split('/').pop();
      const { user } = auth;
      
      // Check if user has access to this activity
      const activity = await env["evergreen0-db"].prepare(`
        SELECT * FROM activities 
        WHERE id = ? AND deleted_at IS NULL
      `).bind(activityId).first();
      
      if (!activity) {
        return new Response(JSON.stringify({ error: 'Activity not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Authorization checks
      const isVolunteerOwner = activity.volunteer_id === user.id;
      const isCoordinator = user.roles.includes('coordinator') || user.roles.includes('admin');
      
      if (!isVolunteerOwner && !isCoordinator) {
        // Check if user is coordinator for this pilot
        if (user.roles.includes('coordinator')) {
          const userPilot = await env["evergreen0-db"].prepare(`
            SELECT pilot_id FROM user_pilots WHERE user_id = ?
          `).bind(user.id).first();
          
          if (!userPilot || userPilot.pilot_id !== activity.pilot_id) {
            return new Response(JSON.stringify({ 
              error: 'Not authorized to view survey responses for this activity' 
            }), {
              status: 403,
              headers: { 'Content-Type': 'application/json' }
            });
          }
        } else {
          return new Response(JSON.stringify({ 
            error: 'Not authorized to view survey responses for this activity' 
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      // Get survey response
      const surveyResponse = await env["evergreen0-db"].prepare(`
        SELECT asr.*, u.full_name as submitted_by_name
        FROM activity_survey_responses asr
        LEFT JOIN users u ON asr.submitted_by = u.id
        WHERE asr.activity_id = ?
      `).bind(activityId).first();
      
      if (!surveyResponse) {
        return new Response(JSON.stringify({ 
          message: 'No survey response found for this activity',
          activityId
        }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Get answers
      const answers = await env["evergreen0-db"].prepare(`
        SELECT question_id, answer 
        FROM activity_survey_answers 
        WHERE survey_response_id = ?
      `).bind(surveyResponse.id).all();
      
      return new Response(JSON.stringify({ 
        surveyResponse: {
          ...surveyResponse,
          responses: answers.results.reduce((acc, curr) => {
            acc[curr.question_id] = JSON.parse(curr.answer);
            return acc;
          }, {})
        }
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // GET /api/survey-responses/student/:response_id - Get specific student survey response
  if (path.match(/^\/api\/survey-responses\/student\/[^\/]+$/) && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['coordinator', 'admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const responseId = path.split('/').pop();
      const { user } = auth;
      
      // Get student survey response
      const surveyResponse = await env["evergreen0-db"].prepare(`
        SELECT ssr.*, u.full_name as submitted_by_name, p.name as pilot_name
        FROM student_survey_responses ssr
        LEFT JOIN users u ON ssr.submitted_by = u.id
        LEFT JOIN pilots p ON ssr.pilot_id = p.id
        WHERE ssr.id = ?
      `).bind(responseId).first();
      
      if (!surveyResponse) {
        return new Response(JSON.stringify({ error: 'Student survey response not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check authorization for coordinators
      if (user.roles.includes('coordinator')) {
        const userPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first();
        
        if (!userPilot || userPilot.pilot_id !== surveyResponse.pilot_id) {
          return new Response(JSON.stringify({ 
            error: 'Not authorized to view this student survey response' 
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      // Get answers
      const answers = await env["evergreen0-db"].prepare(`
        SELECT question_id, answer 
        FROM student_survey_answers 
        WHERE survey_response_id = ?
      `).bind(responseId).all();
      
      return new Response(JSON.stringify({ 
        surveyResponse: {
          ...surveyResponse,
          responses: answers.results.reduce((acc, curr) => {
            acc[curr.question_id] = JSON.parse(curr.answer);
            return acc;
          }, {})
        }
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // GET /api/survey-responses/volunteer/:response_id - Get specific volunteer survey response
  if (path.match(/^\/api\/survey-responses\/volunteer\/[^\/]+$/) && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      
      const responseId = path.split('/').pop();
      const { user } = auth;
      
      // Get volunteer survey response
      const surveyResponse = await env["evergreen0-db"].prepare(`
        SELECT vsr.*, u.full_name as volunteer_name, p.name as pilot_name
        FROM volunteer_survey_responses vsr
        LEFT JOIN users u ON vsr.volunteer_id = u.id
        LEFT JOIN pilots p ON vsr.pilot_id = p.id
        WHERE vsr.id = ?
      `).bind(responseId).first();
      
      if (!surveyResponse) {
        return new Response(JSON.stringify({ error: 'Volunteer survey response not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Authorization: volunteer can see their own, coordinators/admins can see all in their pilot
      const isVolunteerOwner = surveyResponse.volunteer_id === user.id;
      const isAdmin = user.roles.includes('admin');
      const isCoordinator = user.roles.includes('coordinator');
      
      if (!isVolunteerOwner && !isAdmin) {
        if (isCoordinator) {
          // Check if coordinator has access to this pilot
          const userPilot = await env["evergreen0-db"].prepare(`
            SELECT pilot_id FROM user_pilots WHERE user_id = ?
          `).bind(user.id).first();
          
          if (!userPilot || userPilot.pilot_id !== surveyResponse.pilot_id) {
            return new Response(JSON.stringify({ 
              error: 'Not authorized to view this volunteer survey response' 
            }), {
              status: 403,
              headers: { 'Content-Type': 'application/json' }
            });
          }
        } else {
          return new Response(JSON.stringify({ 
            error: 'Not authorized to view this volunteer survey response' 
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      // Get answers
      const answers = await env["evergreen0-db"].prepare(`
        SELECT question_id, answer 
        FROM volunteer_survey_answers 
        WHERE survey_response_id = ?
      `).bind(responseId).all();
      
      return new Response(JSON.stringify({ 
        surveyResponse: {
          ...surveyResponse,
          responses: answers.results.reduce((acc, curr) => {
            acc[curr.question_id] = JSON.parse(curr.answer);
            return acc;
          }, {})
        }
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  return null;
}