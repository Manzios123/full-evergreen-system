// backend/src/routes/phase6/export.routes.ts - EXTENDED VERSION
import { authenticateAndAuthorize } from '../../utils/auth-helper';

export async function handleExportRoutes(req: Request, env: any): Promise<Response | null> {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;
  const searchParams = url.searchParams;

  // GET /api/exports/activities - Export activities data (coordinator/admin)
  if (path === '/api/exports/activities' && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['coordinator', 'admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      
      // Get query parameters
      const pilotId = searchParams.get('pilot_id');
      const format = searchParams.get('format') || 'json';
      const startDate = searchParams.get('start_date');
      const endDate = searchParams.get('end_date');
      const status = searchParams.get('status');
      
      // Build query conditions
      let conditions: string[] = ['a.deleted_at IS NULL'];
      let params: (string | number)[] = [];
      
      // For coordinators, restrict to their pilot
      if (user.roles.includes('coordinator') && !user.roles.includes('admin')) {
        const userPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first();
        
        if (!userPilot) {
          return new Response(JSON.stringify({ error: 'No pilot assigned to coordinator' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        
        conditions.push('a.pilot_id = ?');
        params.push(userPilot.pilot_id);
      } else if (pilotId && user.roles.includes('admin')) {
        // Admin can filter by pilot
        conditions.push('a.pilot_id = ?');
        params.push(pilotId);
      }
      
      if (startDate) {
        conditions.push('DATE(a.scheduled_date) >= ?');
        params.push(startDate);
      }
      
      if (endDate) {
        conditions.push('DATE(a.scheduled_date) <= ?');
        params.push(endDate);
      }
      
      if (status) {
        conditions.push('a.status = ?');
        params.push(status);
      }
      
      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      
      // Get activities data
      const activities = await env["evergreen0-db"].prepare(`
        SELECT 
          a.id,
          a.title,
          a.description,
          a.status,
          a.scheduled_date,
          a.actual_date,
          a.number_of_participants,
          a.engagement_level,
          a.coordinator_feedback,
          a.volunteer_notes,
          a.created_at,
          a.updated_at,
          u.full_name as volunteer_name,
          u.email as volunteer_email,
          s.name as school_name,
          s.address as school_address,
          p.name as pilot_name,
          at.name as activity_template_name
        FROM activities a
        LEFT JOIN users u ON a.volunteer_id = u.id
        LEFT JOIN schools s ON a.school_id = s.id
        LEFT JOIN pilots p ON a.pilot_id = p.id
        LEFT JOIN activity_templates at ON a.activity_template_id = at.id
        ${whereClause}
        ORDER BY a.scheduled_date DESC
      `).bind(...params).all();
      
      // Get survey data for these activities
      const activityIds = activities.results.map(a => a.id);
      let surveyData: Record<string, any> = {};
      
      if (activityIds.length > 0) {
        const placeholders = activityIds.map(() => '?').join(',');
        const surveys = await env["evergreen0-db"].prepare(`
          SELECT 
            asr.activity_id,
            asr.total_students,
            asr.submitted_at,
            COUNT(DISTINCT asa.id) as question_count
          FROM activity_survey_responses asr
          LEFT JOIN activity_survey_answers asa ON asr.id = asa.survey_response_id
          WHERE asr.activity_id IN (${placeholders})
          GROUP BY asr.activity_id, asr.total_students, asr.submitted_at
        `).bind(...activityIds).all();
        
        surveyData = surveys.results.reduce((acc: Record<string, any>, curr) => {
          acc[curr.activity_id] = curr;
          return acc;
        }, {});
      }
      
      const data = activities.results.map(activity => ({
        ...activity,
        has_survey: !!surveyData[activity.id],
        survey_data: surveyData[activity.id] || null
      }));
      
      // Return in requested format
      if (format === 'csv') {
        const headers = [
          'ID', 'Title', 'Status', 'Scheduled Date', 'Actual Date', 
          'Volunteer Name', 'School Name', 'Pilot Name', 'Participants',
          'Engagement Level', 'Created At', 'Has Survey'
        ];
        
        const csvRows = data.map(activity => [
          activity.id,
          `"${activity.title.replace(/"/g, '""')}"`,
          activity.status,
          activity.scheduled_date,
          activity.actual_date,
          `"${activity.volunteer_name || ''}"`,
          `"${activity.school_name || ''}"`,
          `"${activity.pilot_name || ''}"`,
          activity.number_of_participants || '',
          activity.engagement_level || '',
          activity.created_at,
          activity.has_survey ? 'Yes' : 'No'
        ].join(','));
        
        const csvContent = [headers.join(','), ...csvRows].join('\n');
        
        return new Response(csvContent, {
          status: 200,
          headers: { 
            'Content-Type': 'text/csv',
            'Content-Disposition': `attachment; filename="activities_export_${Date.now()}.csv"`
          }
        });
      } else {
        // Default to JSON
        return new Response(JSON.stringify({ 
          metadata: {
            export_date: new Date().toISOString(),
            total_records: data.length,
            filters: {
              pilot_id: pilotId,
              start_date: startDate,
              end_date: endDate,
              status: status
            }
          },
          data 
        }), {
          status: 200,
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

  // GET /api/exports/surveys - Export survey data (coordinator/admin)
  if (path === '/api/exports/surveys' && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['coordinator', 'admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      
      // Get query parameters
      const pilotId = searchParams.get('pilot_id');
      const format = searchParams.get('format') || 'json';
      const surveyType = searchParams.get('type') || 'all'; // 'activity', 'student', 'volunteer', 'all'
      const startDate = searchParams.get('start_date');
      const endDate = searchParams.get('end_date');
      
      let results: {
        activitySurveys?: any[];
        studentSurveys?: any[];
        volunteerSurveys?: any[];
      } = {};
      
      // Build pilot restriction for coordinators
      let pilotCondition = '';
      let pilotParams: (string | number)[] = [];
      
      if (user.roles.includes('coordinator') && !user.roles.includes('admin')) {
        const userPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first();
        
        if (!userPilot) {
          return new Response(JSON.stringify({ error: 'No pilot assigned to coordinator' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        
        pilotCondition = 'WHERE pilot_id = ?';
        pilotParams.push(userPilot.pilot_id);
      } else if (pilotId && user.roles.includes('admin')) {
        pilotCondition = 'WHERE pilot_id = ?';
        pilotParams.push(pilotId);
      }
      
      // Activity Surveys
      if (surveyType === 'all' || surveyType === 'activity') {
        let activityConditions: string[] = ['a.deleted_at IS NULL'];
        let activityParams: (string | number)[] = [...pilotParams];
        
        if (pilotCondition.includes('WHERE')) {
          activityConditions.push(`a.pilot_id = ?`);
        }
        
        if (startDate) {
          activityConditions.push('DATE(asr.submitted_at) >= ?');
          activityParams.push(startDate);
        }
        
        if (endDate) {
          activityConditions.push('DATE(asr.submitted_at) <= ?');
          activityParams.push(endDate);
        }
        
        const whereClause = activityConditions.length > 0 
          ? `WHERE ${activityConditions.join(' AND ')}` 
          : '';
        
        const activitySurveys = await env["evergreen0-db"].prepare(`
          SELECT 
            asr.id,
            asr.activity_id,
            a.title as activity_title,
            asr.total_students,
            asr.submitted_at,
            u.full_name as volunteer_name,
            p.name as pilot_name,
            s.name as school_name,
            COUNT(DISTINCT asa.id) as question_count
          FROM activity_survey_responses asr
          LEFT JOIN activities a ON asr.activity_id = a.id
          LEFT JOIN users u ON asr.submitted_by = u.id
          LEFT JOIN pilots p ON a.pilot_id = p.id
          LEFT JOIN schools s ON a.school_id = s.id
          LEFT JOIN activity_survey_answers asa ON asr.id = asa.survey_response_id
          ${whereClause}
          GROUP BY asr.id, asr.activity_id, a.title, asr.total_students, 
                   asr.submitted_at, u.full_name, p.name, s.name
          ORDER BY asr.submitted_at DESC
        `).bind(...activityParams).all();
        
        results.activitySurveys = activitySurveys.results;
      }
      
      // Student Surveys
      if (surveyType === 'all' || surveyType === 'student') {
        let studentConditions: string[] = [];
        let studentParams: (string | number)[] = [...pilotParams];
        
        if (pilotCondition.includes('WHERE')) {
          studentConditions.push(`pilot_id = ?`);
        }
        
        if (startDate) {
          studentConditions.push('DATE(submitted_at) >= ?');
          studentParams.push(startDate);
        }
        
        if (endDate) {
          studentConditions.push('DATE(submitted_at) <= ?');
          studentParams.push(endDate);
        }
        
        const whereClause = studentConditions.length > 0 
          ? `WHERE ${studentConditions.join(' AND ')}` 
          : '';
        
        const studentSurveys = await env["evergreen0-db"].prepare(`
          SELECT 
            ssr.id,
            ssr.pilot_id,
            p.name as pilot_name,
            ssr.total_students,
            ssr.submitted_at,
            u.full_name as submitted_by_name,
            a.title as activity_title,
            COUNT(DISTINCT ssa.id) as question_count
          FROM student_survey_responses ssr
          LEFT JOIN pilots p ON ssr.pilot_id = p.id
          LEFT JOIN users u ON ssr.submitted_by = u.id
          LEFT JOIN activities a ON ssr.activity_id = a.id
          LEFT JOIN student_survey_answers ssa ON ssr.id = ssa.survey_response_id
          ${whereClause}
          GROUP BY ssr.id, ssr.pilot_id, p.name, ssr.total_students, 
                   ssr.submitted_at, u.full_name, a.title
          ORDER BY ssr.submitted_at DESC
        `).bind(...studentParams).all();
        
        results.studentSurveys = studentSurveys.results;
      }
      
      // Volunteer Surveys
      if (surveyType === 'all' || surveyType === 'volunteer') {
        let volunteerConditions: string[] = [];
        let volunteerParams: (string | number)[] = [...pilotParams];
        
        if (pilotCondition.includes('WHERE')) {
          volunteerConditions.push(`pilot_id = ?`);
        }
        
        if (startDate) {
          volunteerConditions.push('DATE(submitted_at) >= ?');
          volunteerParams.push(startDate);
        }
        
        if (endDate) {
          volunteerConditions.push('DATE(submitted_at) <= ?');
          volunteerParams.push(endDate);
        }
        
        const whereClause = volunteerConditions.length > 0 
          ? `WHERE ${volunteerConditions.join(' AND ')}` 
          : '';
        
        const volunteerSurveys = await env["evergreen0-db"].prepare(`
          SELECT 
            vsr.id,
            vsr.pilot_id,
            p.name as pilot_name,
            vsr.submitted_at,
            u.full_name as volunteer_name,
            u.email as volunteer_email,
            COUNT(DISTINCT vsa.id) as question_count
          FROM volunteer_survey_responses vsr
          LEFT JOIN pilots p ON vsr.pilot_id = p.id
          LEFT JOIN users u ON vsr.volunteer_id = u.id
          LEFT JOIN volunteer_survey_answers vsa ON vsr.id = vsa.survey_response_id
          ${whereClause}
          GROUP BY vsr.id, vsr.pilot_id, p.name, vsr.submitted_at, 
                   u.full_name, u.email
          ORDER BY vsr.submitted_at DESC
        `).bind(...volunteerParams).all();
        
        results.volunteerSurveys = volunteerSurveys.results;
      }
      
      // Return in requested format
      if (format === 'csv') {
        let csvContent = '';
        
        if ((surveyType === 'all' || surveyType === 'activity') && results.activitySurveys) {
          const headers = [
            'Survey Type', 'ID', 'Activity Title', 'Volunteer Name', 
            'Pilot Name', 'School Name', 'Total Students', 'Questions', 'Submitted At'
          ];
          
          const csvRows = results.activitySurveys.map(survey => [
            'Activity Survey',
            survey.id,
            `"${survey.activity_title.replace(/"/g, '""')}"`,
            `"${survey.volunteer_name || ''}"`,
            `"${survey.pilot_name || ''}"`,
            `"${survey.school_name || ''}"`,
            survey.total_students,
            survey.question_count,
            survey.submitted_at
          ].join(','));
          
          csvContent += [headers.join(','), ...csvRows].join('\n') + '\n\n';
        }
        
        if ((surveyType === 'all' || surveyType === 'student') && results.studentSurveys) {
          const headers = [
            'Survey Type', 'ID', 'Pilot Name', 'Submitted By', 
            'Activity Title', 'Total Students', 'Questions', 'Submitted At'
          ];
          
          const csvRows = results.studentSurveys.map(survey => [
            'Student Survey',
            survey.id,
            `"${survey.pilot_name || ''}"`,
            `"${survey.submitted_by_name || ''}"`,
            `"${survey.activity_title || ''}"`,
            survey.total_students,
            survey.question_count,
            survey.submitted_at
          ].join(','));
          
          csvContent += [headers.join(','), ...csvRows].join('\n') + '\n\n';
        }
        
        if ((surveyType === 'all' || surveyType === 'volunteer') && results.volunteerSurveys) {
          const headers = [
            'Survey Type', 'ID', 'Pilot Name', 'Volunteer Name', 
            'Volunteer Email', 'Questions', 'Submitted At'
          ];
          
          const csvRows = results.volunteerSurveys.map(survey => [
            'Volunteer Survey',
            survey.id,
            `"${survey.pilot_name || ''}"`,
            `"${survey.volunteer_name || ''}"`,
            `"${survey.volunteer_email || ''}"`,
            survey.question_count,
            survey.submitted_at
          ].join(','));
          
          csvContent += [headers.join(','), ...csvRows].join('\n');
        }
        
        return new Response(csvContent, {
          status: 200,
          headers: { 
            'Content-Type': 'text/csv',
            'Content-Disposition': `attachment; filename="surveys_export_${Date.now()}.csv"`
          }
        });
      } else {
        // Default to JSON
        return new Response(JSON.stringify({ 
          metadata: {
            export_date: new Date().toISOString(),
            survey_type: surveyType,
            filters: {
              pilot_id: pilotId,
              start_date: startDate,
              end_date: endDate
            }
          },
          data: results 
        }), {
          status: 200,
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

  // NEW: GET /api/exports/users - Export users data (admin only)
  if (path === '/api/exports/users' && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const format = searchParams.get('format') || 'json';
      const role = searchParams.get('role');
      
      let conditions: string[] = ['u.deleted_at IS NULL'];
      let params: (string | number)[] = [];
      
      if (role) {
        conditions.push('ur.role = ?');
        params.push(role);
      }
      
      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      
      const users = await env["evergreen0-db"].prepare(`
        SELECT 
          u.id,
          u.full_name,
          u.email,
          u.phone,
          u.created_at,
          u.updated_at,
          GROUP_CONCAT(DISTINCT ur.role) as roles,
          GROUP_CONCAT(DISTINCT p.name) as pilot_names
        FROM users u
        LEFT JOIN user_roles ur ON u.id = ur.user_id
        LEFT JOIN user_pilots up ON u.id = up.user_id
        LEFT JOIN pilots p ON up.pilot_id = p.id
        ${whereClause}
        GROUP BY u.id, u.full_name, u.email, u.phone, u.created_at, u.updated_at
        ORDER BY u.created_at DESC
      `).bind(...params).all();
      
      if (format === 'csv') {
        const headers = [
          'ID', 'Full Name', 'Email', 'Phone', 'Roles', 'Pilots', 'Created At'
        ];
        
        const csvRows = users.results.map(user => [
          user.id,
          `"${user.full_name.replace(/"/g, '""')}"`,
          `"${user.email}"`,
          `"${user.phone || ''}"`,
          `"${user.roles || ''}"`,
          `"${user.pilot_names || ''}"`,
          user.created_at
        ].join(','));
        
        const csvContent = [headers.join(','), ...csvRows].join('\n');
        
        return new Response(csvContent, {
          status: 200,
          headers: { 
            'Content-Type': 'text/csv',
            'Content-Disposition': `attachment; filename="users_export_${Date.now()}.csv"`
          }
        });
      } else {
        return new Response(JSON.stringify({ 
          metadata: {
            export_date: new Date().toISOString(),
            total_records: users.results.length,
            filters: { role }
          },
          data: users.results 
        }), {
          status: 200,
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

  // NEW: GET /api/exports/schools - Export schools data (coordinator/admin)
  if (path === '/api/exports/schools' && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['coordinator', 'admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      const format = searchParams.get('format') || 'json';
      const pilotId = searchParams.get('pilot_id');
      
      let conditions: string[] = ['s.deleted_at IS NULL'];
      let params: (string | number)[] = [];
      
      // For coordinators, restrict to their pilot
      if (user.roles.includes('coordinator') && !user.roles.includes('admin')) {
        const userPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first();
        
        if (!userPilot) {
          return new Response(JSON.stringify({ error: 'No pilot assigned to coordinator' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        
        conditions.push('sp.pilot_id = ?');
        params.push(userPilot.pilot_id);
      } else if (pilotId && user.roles.includes('admin')) {
        // Admin can filter by pilot
        conditions.push('sp.pilot_id = ?');
        params.push(pilotId);
      }
      
      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      
      const schools = await env["evergreen0-db"].prepare(`
        SELECT 
          s.id,
          s.name,
          s.address,
          s.contact_person,
          s.contact_email,
          s.contact_phone,
          s.created_at,
          s.updated_at,
          GROUP_CONCAT(DISTINCT p.name) as pilot_names
        FROM schools s
        LEFT JOIN school_pilots sp ON s.id = sp.school_id
        LEFT JOIN pilots p ON sp.pilot_id = p.id
        ${whereClause}
        GROUP BY s.id, s.name, s.address, s.contact_person, 
                 s.contact_email, s.contact_phone, s.created_at, s.updated_at
        ORDER BY s.name
      `).bind(...params).all();
      
      if (format === 'csv') {
        const headers = [
          'ID', 'Name', 'Address', 'Contact Person', 'Contact Email', 
          'Contact Phone', 'Pilots', 'Created At'
        ];
        
        const csvRows = schools.results.map(school => [
          school.id,
          `"${school.name.replace(/"/g, '""')}"`,
          `"${school.address.replace(/"/g, '""')}"`,
          `"${school.contact_person || ''}"`,
          `"${school.contact_email || ''}"`,
          `"${school.contact_phone || ''}"`,
          `"${school.pilot_names || ''}"`,
          school.created_at
        ].join(','));
        
        const csvContent = [headers.join(','), ...csvRows].join('\n');
        
        return new Response(csvContent, {
          status: 200,
          headers: { 
            'Content-Type': 'text/csv',
            'Content-Disposition': `attachment; filename="schools_export_${Date.now()}.csv"`
          }
        });
      } else {
        return new Response(JSON.stringify({ 
          metadata: {
            export_date: new Date().toISOString(),
            total_records: schools.results.length,
            filters: { pilot_id: pilotId }
          },
          data: schools.results 
        }), {
          status: 200,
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

  // NEW: GET /api/exports/pilots - Export pilots data (admin only)
  if (path === '/api/exports/pilots' && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const format = searchParams.get('format') || 'json';
      const status = searchParams.get('status');
      
      let conditions: string[] = ['p.deleted_at IS NULL'];
      let params: (string | number)[] = [];
      
      if (status) {
        conditions.push('p.status = ?');
        params.push(status);
      }
      
      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      
      const pilots = await env["evergreen0-db"].prepare(`
        SELECT 
          p.id,
          p.name,
          p.description,
          p.status,
          p.start_date,
          p.end_date,
          p.created_at,
          p.updated_at,
          COUNT(DISTINCT up.user_id) as coordinator_count,
          COUNT(DISTINCT sp.school_id) as school_count,
          COUNT(DISTINCT a.id) as activity_count
        FROM pilots p
        LEFT JOIN user_pilots up ON p.id = up.pilot_id
        LEFT JOIN school_pilots sp ON p.id = sp.pilot_id
        LEFT JOIN activities a ON p.id = a.pilot_id AND a.deleted_at IS NULL
        ${whereClause}
        GROUP BY p.id, p.name, p.description, p.status, p.start_date, 
                 p.end_date, p.created_at, p.updated_at
        ORDER BY p.created_at DESC
      `).bind(...params).all();
      
      if (format === 'csv') {
        const headers = [
          'ID', 'Name', 'Description', 'Status', 'Start Date', 'End Date',
          'Coordinators', 'Schools', 'Activities', 'Created At'
        ];
        
        const csvRows = pilots.results.map(pilot => [
          pilot.id,
          `"${pilot.name.replace(/"/g, '""')}"`,
          `"${pilot.description.replace(/"/g, '""')}"`,
          pilot.status,
          pilot.start_date,
          pilot.end_date,
          pilot.coordinator_count,
          pilot.school_count,
          pilot.activity_count,
          pilot.created_at
        ].join(','));
        
        const csvContent = [headers.join(','), ...csvRows].join('\n');
        
        return new Response(csvContent, {
          status: 200,
          headers: { 
            'Content-Type': 'text/csv',
            'Content-Disposition': `attachment; filename="pilots_export_${Date.now()}.csv"`
          }
        });
      } else {
        return new Response(JSON.stringify({ 
          metadata: {
            export_date: new Date().toISOString(),
            total_records: pilots.results.length,
            filters: { status }
          },
          data: pilots.results 
        }), {
          status: 200,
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

  // NEW: GET /api/exports/activity-templates - Export activity templates (coordinator/admin)
  if (path === '/api/exports/activity-templates' && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['coordinator', 'admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const format = searchParams.get('format') || 'json';
      const category = searchParams.get('category');
      
      let conditions: string[] = ['at.deleted_at IS NULL'];
      let params: (string | number)[] = [];
      
      if (category) {
        conditions.push('at.category = ?');
        params.push(category);
      }
      
      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      
      const templates = await env["evergreen0-db"].prepare(`
        SELECT 
          at.id,
          at.name,
          at.description,
          at.category,
          at.duration_minutes,
          at.materials_needed,
          at.target_audience,
          at.learning_objectives,
          at.created_at,
          at.updated_at,
          COUNT(DISTINCT a.id) as usage_count
        FROM activity_templates at
        LEFT JOIN activities a ON at.id = a.activity_template_id AND a.deleted_at IS NULL
        ${whereClause}
        GROUP BY at.id, at.name, at.description, at.category, at.duration_minutes,
                 at.materials_needed, at.target_audience, at.learning_objectives,
                 at.created_at, at.updated_at
        ORDER BY at.name
      `).bind(...params).all();
      
      if (format === 'csv') {
        const headers = [
          'ID', 'Name', 'Description', 'Category', 'Duration (minutes)',
          'Target Audience', 'Usage Count', 'Created At'
        ];
        
        const csvRows = templates.results.map(template => [
          template.id,
          `"${template.name.replace(/"/g, '""')}"`,
          `"${template.description.replace(/"/g, '""')}"`,
          template.category,
          template.duration_minutes,
          `"${template.target_audience || ''}"`,
          template.usage_count,
          template.created_at
        ].join(','));
        
        const csvContent = [headers.join(','), ...csvRows].join('\n');
        
        return new Response(csvContent, {
          status: 200,
          headers: { 
            'Content-Type': 'text/csv',
            'Content-Disposition': `attachment; filename="activity_templates_export_${Date.now()}.csv"`
          }
        });
      } else {
        return new Response(JSON.stringify({ 
          metadata: {
            export_date: new Date().toISOString(),
            total_records: templates.results.length,
            filters: { category }
          },
          data: templates.results 
        }), {
          status: 200,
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

  // NEW: GET /api/exports/all - Export all data (admin only) - with optional filtering
  if (path === '/api/exports/all' && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const format = searchParams.get('format') || 'json';
      const pilotId = searchParams.get('pilot_id');
      const startDate = searchParams.get('start_date');
      const endDate = searchParams.get('end_date');
      
      // Export all tables with their data
      const tables = [
        'users', 'pilots', 'schools', 'activity_templates', 
        'activities', 'activity_survey_responses', 'student_survey_responses',
        'volunteer_survey_responses'
      ];
      
      const exportData: Record<string, any> = {};
      
      for (const table of tables) {
        let conditions: string[] = [`${table}.deleted_at IS NULL`];
        let params: (string | number)[] = [];
        
        // Add date filters for tables with created_at
        if (startDate && table !== 'activity_templates') {
          conditions.push(`DATE(${table}.created_at) >= ?`);
          params.push(startDate);
        }
        
        if (endDate && table !== 'activity_templates') {
          conditions.push(`DATE(${table}.created_at) <= ?`);
          params.push(endDate);
        }
        
        // Add pilot filter for relevant tables
        if (pilotId && ['activities', 'activity_survey_responses', 'student_survey_responses', 'volunteer_survey_responses'].includes(table)) {
          conditions.push(`${table}.pilot_id = ?`);
          params.push(pilotId);
        }
        
        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
        
        const data = await env["evergreen0-db"].prepare(`
          SELECT * FROM ${table} ${whereClause} ORDER BY created_at DESC LIMIT 1000
        `).bind(...params).all();
        
        exportData[table] = data.results;
      }
      
      if (format === 'csv') {
        // For CSV, create a zip file with multiple CSV files
        // Since we can't create zip files easily, we'll return a JSON
        // You might want to implement zip creation separately
        return new Response(JSON.stringify({ 
          metadata: {
            export_date: new Date().toISOString(),
            note: 'For full CSV export with multiple tables, please export each table individually or implement zip export',
            filters: {
              pilot_id: pilotId,
              start_date: startDate,
              end_date: endDate
            }
          },
          data: exportData 
        }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      } else {
        return new Response(JSON.stringify({ 
          metadata: {
            export_date: new Date().toISOString(),
            total_records: Object.values(exportData).reduce((sum, arr) => sum + arr.length, 0),
            filters: {
              pilot_id: pilotId,
              start_date: startDate,
              end_date: endDate
            }
          },
          data: exportData 
        }), {
          status: 200,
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

  return null;
}