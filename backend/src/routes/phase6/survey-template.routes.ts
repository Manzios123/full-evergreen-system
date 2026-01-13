import { authenticateAndAuthorize } from '../../utils/auth-helper';

export async function handleSurveyTemplateRoutes(req: Request, env: any): Promise<Response | null> {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;

  // GET /api/survey-templates - List survey templates (admin only)
  if (path === '/api/survey-templates' && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['admin', 'coordinator']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth; // Destructure user here
      
      // Build query based on role
      let query = `
        SELECT 
          st.id,
          st.pilot_id,
          st.name,
          st.survey_type,
          st.survey_period,
          st.version,
          st.change_reason,
          st.created_by,
          st.created_at,
          p.name as pilot_name,
          u.full_name as creator_name,
          COUNT(sq.id) as question_count
        FROM survey_templates st
        LEFT JOIN pilots p ON st.pilot_id = p.id
        LEFT JOIN users u ON st.created_by = u.id
        LEFT JOIN survey_questions sq ON st.id = sq.survey_template_id AND sq.deleted_at IS NULL
        WHERE st.deleted_at IS NULL
      `;
      
      const params: any[] = [];
      
      // Coordinator can only see templates for their pilot
      if (user.roles.includes('coordinator') && !user.roles.includes('admin')) {
        const userPilot = await env['evergreen0-db']
          .prepare('SELECT pilot_id FROM user_pilots WHERE user_id = ?')
          .bind(user.id)
          .first();
        
        if (!userPilot) {
          return new Response(JSON.stringify({ error: 'Coordinator not assigned to any pilot' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        
        query += ' AND st.pilot_id = ?';
        params.push(userPilot.pilot_id);
      }
      
      query += ' GROUP BY st.id, st.pilot_id, st.name, st.survey_type, st.survey_period, st.version, st.change_reason, st.created_by, st.created_at, p.name, u.full_name ORDER BY st.created_at DESC';
      
      const templates = await env['evergreen0-db']
        .prepare(query)
        .bind(...params)
        .all();
      
      return new Response(JSON.stringify(templates.results), {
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

  // GET /api/survey-templates/type/:survey_type - Get templates by type for current user
  if (path.match(/^\/api\/survey-templates\/type\/[^\/]+$/) && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth; // Destructure user here
      
      const pathParts = path.split('/');
      const surveyType = pathParts[pathParts.length - 1]; // Safer alternative to .pop()
      
      if (!surveyType) {
        return new Response(JSON.stringify({ 
          error: 'Survey type is required' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Validate survey type
      const validTypes = ['student', 'volunteer', 'activity_monitoring'];
      if (!validTypes.includes(surveyType)) {
        return new Response(JSON.stringify({ 
          error: `Invalid survey type. Must be one of: ${validTypes.join(', ')}` 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Build query based on role and survey type
      let query = `
        SELECT 
          st.id,
          st.pilot_id,
          st.name,
          st.survey_type,
          st.survey_period,
          st.version,
          st.change_reason,
          st.created_by,
          st.created_at,
          p.name as pilot_name,
          u.full_name as creator_name,
          COUNT(sq.id) as question_count
        FROM survey_templates st
        LEFT JOIN pilots p ON st.pilot_id = p.id
        LEFT JOIN users u ON st.created_by = u.id
        LEFT JOIN survey_questions sq ON st.id = sq.survey_template_id AND sq.deleted_at IS NULL
        WHERE st.deleted_at IS NULL AND st.survey_type = ?
      `;
      
      const params: any[] = [surveyType];
      
      // Handle different user roles
      if (user.roles.includes('volunteer')) {
        // Volunteer can only see templates for their pilot
        const userPilot = await env['evergreen0-db']
          .prepare('SELECT pilot_id FROM user_pilots WHERE user_id = ?')
          .bind(user.id)
          .first();
        
        if (!userPilot) {
          return new Response(JSON.stringify({ 
            error: 'Volunteer not assigned to any pilot' 
          }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        
        query += ' AND st.pilot_id = ?';
        params.push(userPilot.pilot_id);
        
        // For volunteers, also filter by survey_period if needed
        const urlObj = new URL(req.url);
        const surveyPeriod = urlObj.searchParams.get('survey_period');
        if (surveyPeriod) {
          query += ' AND st.survey_period = ?';
          params.push(surveyPeriod);
        }
      } 
      else if (user.roles.includes('coordinator') && !user.roles.includes('admin')) {
        // Coordinator can only see templates for their pilot
        const userPilot = await env['evergreen0-db']
          .prepare('SELECT pilot_id FROM user_pilots WHERE user_id = ?')
          .bind(user.id)
          .first();
        
        if (!userPilot) {
          return new Response(JSON.stringify({ 
            error: 'Coordinator not assigned to any pilot' 
          }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        
        query += ' AND st.pilot_id = ?';
        params.push(userPilot.pilot_id);
      }
      
      query += ' GROUP BY st.id, st.pilot_id, st.name, st.survey_type, st.survey_period, st.version, st.change_reason, st.created_by, st.created_at, p.name, u.full_name ORDER BY st.created_at DESC';
      
      const templates = await env['evergreen0-db']
        .prepare(query)
        .bind(...params)
        .all();
      
      return new Response(JSON.stringify(templates.results), {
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

  // GET /api/survey-templates/:id - Get specific template with questions (admin/coordinator)
  if (path.match(/^\/api\/survey-templates\/[^\/]+$/) && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['admin', 'coordinator']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth; // Destructure user here
      
      const pathParts = path.split('/');
      const id = pathParts[pathParts.length - 1]; // Safer alternative to .pop()
      
      if (!id) {
        return new Response(JSON.stringify({ 
          error: 'Template ID is required' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Get template
      const template = await env['evergreen0-db']
        .prepare(`
          SELECT 
            st.*,
            p.name as pilot_name,
            u.full_name as creator_name
          FROM survey_templates st
          LEFT JOIN pilots p ON st.pilot_id = p.id
          LEFT JOIN users u ON st.created_by = u.id
          WHERE st.id = ? AND st.deleted_at IS NULL
        `)
        .bind(id)
        .first();
      
      if (!template) {
        return new Response(JSON.stringify({ error: 'Survey template not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check coordinator authorization
      if (user.roles.includes('coordinator') && !user.roles.includes('admin')) {
        const userPilot = await env['evergreen0-db']
          .prepare('SELECT pilot_id FROM user_pilots WHERE user_id = ?')
          .bind(user.id)
          .first();
        
        if (!userPilot || userPilot.pilot_id !== template.pilot_id) {
          return new Response(JSON.stringify({ error: 'Not authorized to view this template' }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      // Get questions
      const questions = await env['evergreen0-db']
        .prepare(`
          SELECT 
            id,
            component_id,
            question_text,
            question_type,
            order_index,
            is_required,
            created_at
          FROM survey_questions 
          WHERE survey_template_id = ? AND deleted_at IS NULL
          ORDER BY order_index
        `)
        .bind(id)
        .all();
      
      const response = {
        ...template,
        questions: questions.results
      };
      
      return new Response(JSON.stringify(response), {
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

  // GET /api/survey-templates/answer/:id - Get template with questions for answering
  if (path.match(/^\/api\/survey-templates\/answer\/[^\/]+$/) && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth; // Destructure user here
      
      const pathParts = path.split('/');
      const id = pathParts[pathParts.length - 1]; // Safer alternative to .pop()
      
      if (!id) {
        return new Response(JSON.stringify({ 
          error: 'Template ID is required' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Get template
      const template = await env['evergreen0-db']
        .prepare(`
          SELECT 
            st.*,
            p.name as pilot_name
          FROM survey_templates st
          LEFT JOIN pilots p ON st.pilot_id = p.id
          WHERE st.id = ? AND st.deleted_at IS NULL
        `)
        .bind(id)
        .first();
      
      if (!template) {
        return new Response(JSON.stringify({ error: 'Survey template not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check authorization based on survey type
      if (template.survey_type === 'volunteer') {
        // Only volunteers can answer volunteer surveys
        if (!user.roles.includes('volunteer')) {
          return new Response(JSON.stringify({ 
            error: 'Not authorized to answer this survey type' 
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        
        // Check if volunteer belongs to this pilot
        const userPilot = await env['evergreen0-db']
          .prepare('SELECT pilot_id FROM user_pilots WHERE user_id = ?')
          .bind(user.id)
          .first();
        
        if (!userPilot || userPilot.pilot_id !== template.pilot_id) {
          return new Response(JSON.stringify({ 
            error: 'Not authorized to answer surveys for this pilot' 
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      else if (template.survey_type === 'student') {
        // Only coordinators/admins can answer student surveys
        if (!user.roles.includes('coordinator') && !user.roles.includes('admin')) {
          return new Response(JSON.stringify({ 
            error: 'Not authorized to answer this survey type' 
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        
        // Check if coordinator belongs to this pilot
        if (user.roles.includes('coordinator') && !user.roles.includes('admin')) {
          const userPilot = await env['evergreen0-db']
            .prepare('SELECT pilot_id FROM user_pilots WHERE user_id = ?')
            .bind(user.id)
            .first();
          
          if (!userPilot || userPilot.pilot_id !== template.pilot_id) {
            return new Response(JSON.stringify({ 
              error: 'Not authorized to answer surveys for this pilot' 
            }), {
              status: 403,
              headers: { 'Content-Type': 'application/json' }
            });
          }
        }
      }
      else if (template.survey_type === 'activity_monitoring') {
        // Only volunteers can answer activity monitoring surveys
        if (!user.roles.includes('volunteer')) {
          return new Response(JSON.stringify({ 
            error: 'Not authorized to answer this survey type' 
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      // Get questions
      const questions = await env['evergreen0-db']
        .prepare(`
          SELECT 
            id,
            component_id,
            question_text,
            question_type,
            order_index,
            is_required,
            created_at
          FROM survey_questions 
          WHERE survey_template_id = ? AND deleted_at IS NULL
          ORDER BY order_index
      `)
        .bind(id)
        .all();
      
      const response = {
        ...template,
        questions: questions.results
      };
      
      return new Response(JSON.stringify(response), {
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

  // POST /api/survey-templates - Create survey template (admin only)
  if (path === '/api/survey-templates' && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth; // Destructure user here
      
      const body = await req.json();
      
      // Validate required fields
      const requiredFields = ['pilot_id', 'name', 'survey_period', 'survey_type'];
      const missingFields = requiredFields.filter(field => !body[field]);
      
      if (missingFields.length > 0) {
        return new Response(JSON.stringify({ 
          error: `Missing required fields: ${missingFields.join(', ')}` 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Validate survey period
      const validPeriods = ['pre_activity', 'post_activity', 'mid_pilot', 'end_pilot'];
      if (!validPeriods.includes(body.survey_period)) {
        return new Response(JSON.stringify({ 
          error: `Invalid survey_period. Must be one of: ${validPeriods.join(', ')}` 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Validate survey type
      const validTypes = ['student', 'volunteer', 'activity_monitoring'];
      if (!validTypes.includes(body.survey_type)) {
        return new Response(JSON.stringify({ 
          error: `Invalid survey_type. Must be one of: ${validTypes.join(', ')}` 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      const templateId = crypto.randomUUID();
      
      // Create template
      await env['evergreen0-db']
        .prepare(`
          INSERT INTO survey_templates (
            id, pilot_id, name, survey_type, survey_period, version, 
            change_reason, created_by, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        `)
        .bind(
          templateId,
          body.pilot_id,
          body.name,
          body.survey_type,
          body.survey_period,
          body.version || 1,
          body.change_reason || 'Initial version',
          user.id
        )
        .run();
      
      // Create questions if provided
      if (body.questions && Array.isArray(body.questions)) {
        for (const question of body.questions) {
          const questionId = crypto.randomUUID();
          await env['evergreen0-db']
            .prepare(`
              INSERT INTO survey_questions (
                id, survey_template_id, component_id, question_text,
                question_type, order_index, is_required, created_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
            `)
            .bind(
              questionId,
              templateId,
              question.component_id || null,
              question.question_text,
              question.question_type || 'text',
              question.order_index || 0,
              question.is_required !== undefined ? (question.is_required ? 1 : 0) : 1
            )
            .run();
        }
      }
      
      // Return created template
      const createdTemplate = await env['evergreen0-db']
        .prepare(`
          SELECT 
            st.*,
            p.name as pilot_name,
            u.full_name as creator_name
          FROM survey_templates st
          LEFT JOIN pilots p ON st.pilot_id = p.id
          LEFT JOIN users u ON st.created_by = u.id
          WHERE st.id = ?
        `)
        .bind(templateId)
        .first();
      
      const questions = await env['evergreen0-db']
        .prepare('SELECT * FROM survey_questions WHERE survey_template_id = ?')
        .bind(templateId)
        .all();
      
      const response = {
        ...createdTemplate,
        questions: questions.results
      };
      
      return new Response(JSON.stringify(response), {
        status: 201,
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