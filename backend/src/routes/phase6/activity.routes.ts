// backend/src/routes/phase6/activity.routes.ts - UPDATED VERSION WITH ENGAGEMENT_LEVEL VALIDATION
import { authenticateAndAuthorize } from '../../utils/auth-helper';

export async function handlePhase6ActivityRoutes(req: Request, env: any): Promise<Response | null> {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;

  // === HELPER FUNCTIONS ===
  function getStartOfWeek(dateString: string): string {
    const date = new Date(dateString);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1); // Monday as start of week
    const monday = new Date(date.setDate(diff));
    return monday.toISOString().split('T')[0];
  }

  function getEndOfWeek(dateString: string): string {
    const date = new Date(dateString);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? 0 : 7); // Sunday as end of week
    const sunday = new Date(date.setDate(diff));
    return sunday.toISOString().split('T')[0];
  }

  // POST /api/activities/assign - Assign activity to volunteer (coordinator only)
  if (path === '/api/activities/assign' && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['coordinator', 'admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      const body = await req.json();
      
      // Validate required fields
      const requiredFields = ['activity_template_id', 'school_id', 'volunteer_id', 'scheduled_date'];
      const missingFields = requiredFields.filter(field => !body[field]);
      
      if (missingFields.length > 0) {
        return new Response(JSON.stringify({ 
          success: false,
          error: `Missing required fields: ${missingFields.join(', ')}`
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Validate date format
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(body.scheduled_date)) {
        return new Response(JSON.stringify({ 
          success: false,
          error: 'Invalid date format. Use YYYY-MM-DD'
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check if volunteer already has activity that week
      const weekStart = getStartOfWeek(body.scheduled_date);
      const weekEnd = getEndOfWeek(body.scheduled_date);
      
      const existingActivity = await env['evergreen0-db']
        .prepare(`
          SELECT id, title, scheduled_date 
          FROM activities 
          WHERE volunteer_id = ? 
            AND scheduled_date BETWEEN ? AND ?
            AND deleted_at IS NULL
          LIMIT 1
        `)
        .bind(body.volunteer_id, weekStart, weekEnd)
        .first();
      
      if (existingActivity) {
        return new Response(JSON.stringify({ 
          success: false,
          error: 'Volunteer already assigned an activity for this week',
          details: {
            volunteer_id: body.volunteer_id,
            existing_activity_id: existingActivity.id,
            existing_activity_title: existingActivity.title,
            week_of: weekStart
          }
        }), {
          status: 409,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Get activity template title for the activity title
      const template = await env['evergreen0-db']
        .prepare('SELECT name, pilot_id FROM activity_templates WHERE id = ?')
        .bind(body.activity_template_id)
        .first();
      
      if (!template) {
        return new Response(JSON.stringify({ 
          success: false,
          error: 'Activity template not found'
        }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check if volunteer is assigned to the same pilot as template
      const volunteerPilot = await env['evergreen0-db']
        .prepare(`
          SELECT up.pilot_id 
          FROM user_pilots up 
          WHERE up.user_id = ? AND up.pilot_id = ?
          LIMIT 1
        `)
        .bind(body.volunteer_id, template.pilot_id)
        .first();
      
      if (!volunteerPilot) {
        return new Response(JSON.stringify({ 
          success: false,
          error: 'Volunteer is not assigned to the same pilot as the activity template'
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check if school is assigned to the same pilot
      const schoolPilot = await env['evergreen0-db']
        .prepare(`
          SELECT sp.pilot_id 
          FROM school_pilots sp 
          WHERE sp.school_id = ? AND sp.pilot_id = ?
          LIMIT 1
        `)
        .bind(body.school_id, template.pilot_id)
        .first();
      
      if (!schoolPilot) {
        return new Response(JSON.stringify({ 
          success: false,
          error: 'School is not assigned to the same pilot as the activity template'
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Generate ID and timestamps
      const activityId = crypto.randomUUID();
      const now = new Date().toISOString();
      
      // Insert activity
      await env['evergreen0-db']
        .prepare(`
          INSERT INTO activities (
            id, volunteer_id, school_id, title, description,
            scheduled_date, status, pilot_id, activity_template_id,
            assigned_by, assigned_at, assignment_notes, 
            student_quotes, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .bind(
          activityId,
          body.volunteer_id,
          body.school_id,
          template.name, // Use template name as title
          body.description || '',
          body.scheduled_date,
          'draft', // Start as draft
          template.pilot_id, // Use pilot_id from template
          body.activity_template_id,
          user.id, // assigned_by = current user (coordinator)
          now, // assigned_at
          body.assignment_notes || '',
          '', // student_quotes (empty initially)
          now, // created_at
          now  // updated_at
        )
        .run();
      
      // Fetch created activity with details
      const createdActivity = await env['evergreen0-db']
        .prepare(`
          SELECT 
            a.*,
            u.full_name as volunteer_name,
            s.name as school_name,
            p.name as pilot_name,
            at.name as activity_template_name,
            ab.full_name as assigned_by_name
          FROM activities a
          LEFT JOIN users u ON a.volunteer_id = u.id
          LEFT JOIN schools s ON a.school_id = s.id
          LEFT JOIN pilots p ON a.pilot_id = p.id
          LEFT JOIN activity_templates at ON a.activity_template_id = at.id
          LEFT JOIN users ab ON a.assigned_by = ab.id
          WHERE a.id = ?
        `)
        .bind(activityId)
        .first();
      
      return new Response(JSON.stringify({ 
        success: true,
        data: createdActivity,
        message: 'Activity assigned successfully'
      }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      console.error('Error assigning activity:', error);
      return new Response(JSON.stringify({ 
        success: false,
        error: 'Failed to assign activity: ' + error.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // GET /api/activities - List activities (filtered by user role)
  if (path === '/api/activities' && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      const searchParams = url.searchParams;
      
      const status = searchParams.get('status');
      const pilotId = searchParams.get('pilot_id');
      const schoolId = searchParams.get('school_id');
      const volunteerId = searchParams.get('volunteer_id');
      const startDate = searchParams.get('start_date');
      const endDate = searchParams.get('end_date');
      
      let query = `
        SELECT 
          a.*,
          u.full_name as volunteer_name,
          u.email as volunteer_email,
          s.name as school_name,
          p.name as pilot_name,
          at.name as activity_template_name,
          ab.full_name as assigned_by_name
        FROM activities a
        LEFT JOIN users u ON a.volunteer_id = u.id
        LEFT JOIN schools s ON a.school_id = s.id
        LEFT JOIN pilots p ON a.pilot_id = p.id
        LEFT JOIN activity_templates at ON a.activity_template_id = at.id
        LEFT JOIN users ab ON a.assigned_by = ab.id
        WHERE a.deleted_at IS NULL
      `;
      
      const params: any[] = [];
      
      // Role-based filtering
      if (user.roles.includes('volunteer')) {
        query += ' AND a.volunteer_id = ?';
        params.push(user.id);
      } else if (user.roles.includes('coordinator') && !user.roles.includes('admin')) {
        // Coordinator sees activities only from their pilot
        const userPilot = await env['evergreen0-db']
          .prepare('SELECT pilot_id FROM user_pilots WHERE user_id = ? LIMIT 1')
          .bind(user.id)
          .first();
        
        if (userPilot) {
          query += ' AND a.pilot_id = ?';
          params.push(userPilot.pilot_id);
        } else {
          // If coordinator has no pilot assigned, return empty
          query += ' AND 1 = 0';
        }
      }
      // Admin sees all activities (no additional filter)
      
      // Additional filters
      if (status) {
        query += ' AND a.status = ?';
        params.push(status);
      }
      
      if (pilotId) {
        query += ' AND a.pilot_id = ?';
        params.push(pilotId);
      }
      
      if (schoolId) {
        query += ' AND a.school_id = ?';
        params.push(schoolId);
      }
      
      if (volunteerId && (user.roles.includes('coordinator') || user.roles.includes('admin'))) {
        query += ' AND a.volunteer_id = ?';
        params.push(volunteerId);
      }
      
      if (startDate) {
        query += ' AND a.scheduled_date >= ?';
        params.push(startDate);
      }
      
      if (endDate) {
        query += ' AND a.scheduled_date <= ?';
        params.push(endDate);
      }
      
      query += ' ORDER BY a.scheduled_date DESC, a.created_at DESC';
      
      const activities = await env['evergreen0-db']
        .prepare(query)
        .bind(...params)
        .all();
      
      return new Response(JSON.stringify({ 
        success: true,
        data: activities.results,
        count: activities.results.length,
        filters: {
          status,
          pilot_id: pilotId,
          school_id: schoolId,
          volunteer_id: volunteerId,
          start_date: startDate,
          end_date: endDate
        },
        message: 'Activities retrieved successfully'
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      console.error('Error fetching activities:', error);
      return new Response(JSON.stringify({ 
        success: false,
        error: 'Failed to fetch activities: ' + error.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // GET /api/activities/:id - Get specific activity
  if (path.match(/^\/api\/activities\/[^\/]+$/) && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      const id = path.split('/').pop();
      
      const activity = await env['evergreen0-db']
        .prepare(`
          SELECT 
            a.*,
            u.full_name as volunteer_name,
            s.name as school_name,
            p.name as pilot_name,
            at.name as activity_template_name,
            ab.full_name as assigned_by_name
          FROM activities a
          LEFT JOIN users u ON a.volunteer_id = u.id
          LEFT JOIN schools s ON a.school_id = s.id
          LEFT JOIN pilots p ON a.pilot_id = p.id
          LEFT JOIN activity_templates at ON a.activity_template_id = at.id
          LEFT JOIN users ab ON a.assigned_by = ab.id
          WHERE a.id = ? AND a.deleted_at IS NULL
        `)
        .bind(id)
        .first();
      
      if (!activity) {
        return new Response(JSON.stringify({ 
          success: false,
          error: 'Activity not found'
        }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Authorization: Volunteer can only see their own activities
      if (user.roles.includes('volunteer') && !user.roles.includes('coordinator') && !user.roles.includes('admin')) {
        if (activity.volunteer_id !== user.id) {
          return new Response(JSON.stringify({ 
            success: false,
            error: 'Access denied to this activity'
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      // Coordinator can only see activities in their pilot
      if (user.roles.includes('coordinator') && !user.roles.includes('admin')) {
        const userPilot = await env['evergreen0-db']
          .prepare('SELECT pilot_id FROM user_pilots WHERE user_id = ? LIMIT 1')
          .bind(user.id)
          .first();
        
        if (!userPilot || userPilot.pilot_id !== activity.pilot_id) {
          return new Response(JSON.stringify({ 
            success: false,
            error: 'Access denied to this activity'
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      return new Response(JSON.stringify({ 
        success: true,
        data: activity,
        message: 'Activity retrieved successfully'
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      console.error('Error fetching activity:', error);
      return new Response(JSON.stringify({ 
        success: false,
        error: 'Failed to fetch activity: ' + error.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // PUT /api/activities/:id - Update activity
  if (path.match(/^\/api\/activities\/[^\/]+$/) && method === 'PUT') {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      const id = path.split('/').pop();
      const body = await req.json();
      
      // Check if activity exists
      const existingActivity = await env['evergreen0-db']
        .prepare('SELECT * FROM activities WHERE id = ? AND deleted_at IS NULL')
        .bind(id)
        .first();
      
      if (!existingActivity) {
        return new Response(JSON.stringify({ 
          success: false,
          error: 'Activity not found'
        }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // ADDED: Validate engagement_level if present
      if (body.engagement_level !== undefined) {
        const validLevels = ['low', 'medium', 'high'];
        if (typeof body.engagement_level === 'string' && !validLevels.includes(body.engagement_level)) {
          return new Response(JSON.stringify({ 
            success: false,
            error: 'engagement_level must be one of: low, medium, high'
          }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      // Authorization checks
      const isVolunteer = user.roles.includes('volunteer') && !user.roles.includes('coordinator') && !user.roles.includes('admin');
      const isCoordinator = user.roles.includes('coordinator');
      const isAdmin = user.roles.includes('admin');
      
      // Volunteer authorization: can only update their own activities
      if (isVolunteer) {
        if (existingActivity.volunteer_id !== user.id) {
          return new Response(JSON.stringify({ 
            success: false,
            error: 'Access denied to update this activity'
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        
        // Volunteers can only update certain fields for beautified form
        const allowedFields = [
          'actual_date', 'number_of_participants', 'engagement_level',
          'volunteer_notes', 'student_quotes'
        ];
        
        const invalidFields = Object.keys(body).filter(key => !allowedFields.includes(key));
        if (invalidFields.length > 0) {
          return new Response(JSON.stringify({ 
            success: false,
            error: `Volunteer cannot update fields: ${invalidFields.join(', ')}`
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      // Coordinator authorization
      if (isCoordinator && !isAdmin) {
        // Check if coordinator has access to this activity's pilot
        const userPilot = await env['evergreen0-db']
          .prepare('SELECT pilot_id FROM user_pilots WHERE user_id = ? LIMIT 1')
          .bind(user.id)
          .first();
        
        if (!userPilot || userPilot.pilot_id !== existingActivity.pilot_id) {
          return new Response(JSON.stringify({ 
            success: false,
            error: 'Access denied to update this activity'
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        
        // Coordinators can update feedback and status
        const coordinatorAllowedFields = [
          'coordinator_feedback', 'status'
        ];
        
        const invalidFields = Object.keys(body).filter(key => !coordinatorAllowedFields.includes(key));
        if (invalidFields.length > 0 && !isAdmin) {
          return new Response(JSON.stringify({ 
            success: false,
            error: `Coordinator cannot update fields: ${invalidFields.join(', ')}`
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      // Build update query
      const updates: string[] = [];
      const params: any[] = [];
      
      // Allowed updates for beautified form
      const allowedUpdates = [
        'actual_date', 'number_of_participants', 'engagement_level',
        'volunteer_notes', 'student_quotes', 'coordinator_feedback', 'status'
      ];
      
      Object.keys(body).forEach(key => {
        if (allowedUpdates.includes(key) && body[key] !== undefined) {
          updates.push(`${key} = ?`);
          params.push(body[key]);
        }
      });
      
      if (updates.length === 0) {
        return new Response(JSON.stringify({ 
          success: false,
          error: 'No valid fields to update'
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      updates.push('updated_at = ?');
      params.push(new Date().toISOString());
      params.push(id);
      
      const query = `
        UPDATE activities 
        SET ${updates.join(', ')}
        WHERE id = ? AND deleted_at IS NULL
      `;
      
      await env['evergreen0-db']
        .prepare(query)
        .bind(...params)
        .run();
      
      // Fetch updated activity
      const updatedActivity = await env['evergreen0-db']
        .prepare(`
          SELECT 
            a.*,
            u.full_name as volunteer_name,
            s.name as school_name,
            p.name as pilot_name,
            at.name as activity_template_name,
            ab.full_name as assigned_by_name
          FROM activities a
          LEFT JOIN users u ON a.volunteer_id = u.id
          LEFT JOIN schools s ON a.school_id = s.id
          LEFT JOIN pilots p ON a.pilot_id = p.id
          LEFT JOIN activity_templates at ON a.activity_template_id = at.id
          LEFT JOIN users ab ON a.assigned_by = ab.id
          WHERE a.id = ?
        `)
        .bind(id)
        .first();
      
      return new Response(JSON.stringify({ 
        success: true,
        data: updatedActivity,
        message: 'Activity updated successfully'
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      console.error('Error updating activity:', error);
      return new Response(JSON.stringify({ 
        success: false,
        error: 'Failed to update activity: ' + error.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // POST /api/activities/:id/submit - Submit activity for approval
  if (path.match(/^\/api\/activities\/[^\/]+\/submit$/) && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      const id = path.split('/')[3]; // Extract ID from /api/activities/{id}/submit
      
      // Check if activity exists
      const existingActivity = await env['evergreen0-db']
        .prepare('SELECT * FROM activities WHERE id = ? AND deleted_at IS NULL')
        .bind(id)
        .first();
      
      if (!existingActivity) {
        return new Response(JSON.stringify({ 
          success: false,
          error: 'Activity not found'
        }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Authorization: Volunteer can only submit their own activities
      if (user.roles.includes('volunteer') && !user.roles.includes('coordinator') && !user.roles.includes('admin')) {
        if (existingActivity.volunteer_id !== user.id) {
          return new Response(JSON.stringify({ 
            success: false,
            error: 'Access denied to submit this activity'
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      // Coordinator can only submit activities in their pilot
      if (user.roles.includes('coordinator') && !user.roles.includes('admin')) {
        const userPilot = await env['evergreen0-db']
          .prepare('SELECT pilot_id FROM user_pilots WHERE user_id = ? LIMIT 1')
          .bind(user.id)
          .first();
        
        if (!userPilot || userPilot.pilot_id !== existingActivity.pilot_id) {
          return new Response(JSON.stringify({ 
            success: false,
            error: 'Access denied to submit this activity'
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      // Validate activity can be submitted (must be draft status)
      if (existingActivity.status !== 'draft') {
        return new Response(JSON.stringify({ 
          success: false,
          error: `Activity cannot be submitted. Current status: ${existingActivity.status}. Only draft activities can be submitted.`
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Update status to 'pending'
      await env['evergreen0-db']
        .prepare(`
          UPDATE activities 
          SET status = ?, updated_at = ?
          WHERE id = ?
        `)
        .bind('pending', new Date().toISOString(), id)
        .run();
      
      // Fetch updated activity
      const updatedActivity = await env['evergreen0-db']
        .prepare(`
          SELECT 
            a.*,
            u.full_name as volunteer_name,
            s.name as school_name,
            p.name as pilot_name,
            at.name as activity_template_name,
            ab.full_name as assigned_by_name
          FROM activities a
          LEFT JOIN users u ON a.volunteer_id = u.id
          LEFT JOIN schools s ON a.school_id = s.id
          LEFT JOIN pilots p ON a.pilot_id = p.id
          LEFT JOIN activity_templates at ON a.activity_template_id = at.id
          LEFT JOIN users ab ON a.assigned_by = ab.id
          WHERE a.id = ?
        `)
        .bind(id)
        .first();
      
      return new Response(JSON.stringify({ 
        success: true,
        data: updatedActivity,
        message: 'Activity submitted for approval successfully'
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      console.error('Error submitting activity:', error);
      return new Response(JSON.stringify({ 
        success: false,
        error: 'Failed to submit activity: ' + error.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // DELETE /api/activities/:id - Delete activity (coordinator/admin only)
  if (path.match(/^\/api\/activities\/[^\/]+$/) && method === 'DELETE') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['coordinator', 'admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      const id = path.split('/').pop();
      
      // Check if activity exists
      const existingActivity = await env['evergreen0-db']
        .prepare('SELECT * FROM activities WHERE id = ? AND deleted_at IS NULL')
        .bind(id)
        .first();
      
      if (!existingActivity) {
        return new Response(JSON.stringify({ 
          success: false,
          error: 'Activity not found'
        }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Coordinator can only delete activities from their pilot
      if (user.roles.includes('coordinator') && !user.roles.includes('admin')) {
        const userPilot = await env['evergreen0-db']
          .prepare('SELECT pilot_id FROM user_pilots WHERE user_id = ? LIMIT 1')
          .bind(user.id)
          .first();
        
        if (!userPilot || userPilot.pilot_id !== existingActivity.pilot_id) {
          return new Response(JSON.stringify({ 
            success: false,
            error: 'Access denied to delete this activity'
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      // Soft delete (set deleted_at)
      await env['evergreen0-db']
        .prepare(`
          UPDATE activities 
          SET deleted_at = ?, updated_at = ?
          WHERE id = ?
        `)
        .bind(new Date().toISOString(), new Date().toISOString(), id)
        .run();
      
      return new Response(JSON.stringify({ 
        success: true,
        message: 'Activity deleted successfully'
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      console.error('Error deleting activity:', error);
      return new Response(JSON.stringify({ 
        success: false,
        error: 'Failed to delete activity: ' + error.message
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  return null;
}