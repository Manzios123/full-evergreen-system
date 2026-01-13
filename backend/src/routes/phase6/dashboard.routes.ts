
// backend/src/routes/phase6/dashboard.routes.ts - IMPLEMENTED VERSION
import { authenticateAndAuthorize } from '../../utils/auth-helper';

export async function handleDashboardRoutes(req: Request, env: any): Promise<Response | null> {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;

  // GET /api/dashboard/volunteer - Volunteer dashboard data
  if (path === '/api/dashboard/volunteer' && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['volunteer']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      
      // Get volunteer's pilot
      const userPilot = await env["evergreen0-db"].prepare(`
        SELECT p.id as pilot_id, p.name as pilot_name
        FROM user_pilots up
        LEFT JOIN pilots p ON up.pilot_id = p.id
        WHERE up.user_id = ?
      `).bind(user.id).first();
      
      // Get activity statistics
      const activityStats = await env["evergreen0-db"].prepare(`
        SELECT 
          COUNT(*) as total_activities,
          SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as draft_count,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_count,
          SUM(CASE WHEN status = 'in_edit' THEN 1 ELSE 0 END) as in_edit_count,
          SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved_count,
          SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected_count,
          SUM(CASE WHEN scheduled_date >= DATE('now') THEN 1 ELSE 0 END) as upcoming_count,
          SUM(CASE WHEN scheduled_date < DATE('now') AND status = 'approved' THEN 1 ELSE 0 END) as completed_count
        FROM activities 
        WHERE volunteer_id = ? AND deleted_at IS NULL
      `).bind(user.id).first();
      
      // Get recent activities
      const recentActivities = await env["evergreen0-db"].prepare(`
        SELECT 
          a.id, a.title, a.status, a.scheduled_date, a.actual_date,
          s.name as school_name,
          p.name as pilot_name
        FROM activities a
        LEFT JOIN schools s ON a.school_id = s.id
        LEFT JOIN pilots p ON a.pilot_id = p.id
        WHERE a.volunteer_id = ? AND a.deleted_at IS NULL
        ORDER BY a.updated_at DESC
        LIMIT 10
      `).bind(user.id).all();
      
      // Get upcoming activities (next 7 days)
      const upcomingActivities = await env["evergreen0-db"].prepare(`
        SELECT 
          a.id, a.title, a.status, a.scheduled_date,
          s.name as school_name
        FROM activities a
        LEFT JOIN schools s ON a.school_id = s.id
        WHERE a.volunteer_id = ? 
          AND a.deleted_at IS NULL
          AND a.scheduled_date >= DATE('now')
          AND a.scheduled_date <= DATE('now', '+7 days')
        ORDER BY a.scheduled_date
        LIMIT 5
      `).bind(user.id).all();
      
      // Get survey completion status
      const surveyStats = await env["evergreen0-db"].prepare(`
        SELECT 
          COUNT(DISTINCT a.id) as total_activities,
          COUNT(DISTINCT asr.activity_id) as surveyed_activities
        FROM activities a
        LEFT JOIN activity_survey_responses asr ON a.id = asr.activity_id
        WHERE a.volunteer_id = ? 
          AND a.deleted_at IS NULL
          AND a.status = 'approved'
      `).bind(user.id).first();
      
      return new Response(JSON.stringify({ 
        user: {
          id: user.id,
          full_name: user.full_name,
          email: user.email,
          pilot: userPilot
        },
        statistics: {
          activities: activityStats,
          surveys: {
            completed: surveyStats.surveyed_activities || 0,
            total: surveyStats.total_activities || 0,
            completion_rate: surveyStats.total_activities > 0 
              ? Math.round((surveyStats.surveyed_activities / surveyStats.total_activities) * 100) 
              : 0
          }
        },
        recentActivities: recentActivities.results,
        upcomingActivities: upcomingActivities.results,
        summary: {
          message: `You have ${activityStats.upcoming_count} upcoming activities and ${activityStats.completed_count} completed activities.`,
          pendingApproval: activityStats.pending_count > 0 
            ? `You have ${activityStats.pending_count} activities pending approval.` 
            : null,
          needsAttention: activityStats.in_edit_count > 0 
            ? `You have ${activityStats.in_edit_count} activities that need edits.` 
            : null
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

  // GET /api/dashboard/coordinator - Coordinator dashboard data
  if (path === '/api/dashboard/coordinator' && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['coordinator']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      
      // Get coordinator's pilot
      const userPilot = await env["evergreen0-db"].prepare(`
        SELECT p.* 
        FROM user_pilots up
        LEFT JOIN pilots p ON up.pilot_id = p.id
        WHERE up.user_id = ?
      `).bind(user.id).first();
      
      if (!userPilot) {
        return new Response(JSON.stringify({ error: 'No pilot assigned to coordinator' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Get pending approvals count
      const pendingApprovals = await env["evergreen0-db"].prepare(`
        SELECT COUNT(*) as count
        FROM activities 
        WHERE pilot_id = ? 
          AND status IN ('pending', 'in_edit')
          AND deleted_at IS NULL
      `).bind(userPilot.id).first();
      
      // Get activities by status
      const activityStatusStats = await env["evergreen0-db"].prepare(`
        SELECT 
          status,
          COUNT(*) as count
        FROM activities 
        WHERE pilot_id = ? AND deleted_at IS NULL
        GROUP BY status
      `).bind(userPilot.id).all();
      
      // Get volunteer statistics
      const volunteerStats = await env["evergreen0-db"].prepare(`
        SELECT 
          COUNT(DISTINCT u.id) as total_volunteers,
          COUNT(DISTINCT a.volunteer_id) as active_volunteers,
          COUNT(DISTINCT CASE WHEN a.scheduled_date >= DATE('now', '-30 days') THEN a.volunteer_id END) as recent_volunteers
        FROM user_pilots up
        LEFT JOIN users u ON up.user_id = u.id
        LEFT JOIN user_roles ur ON u.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        LEFT JOIN activities a ON u.id = a.volunteer_id AND a.deleted_at IS NULL
        WHERE up.pilot_id = ? AND r.name = 'volunteer'
      `).bind(userPilot.id).first();
      
      // Get recent pending activities
      const recentPending = await env["evergreen0-db"].prepare(`
        SELECT 
          a.id, a.title, a.status, a.scheduled_date, a.created_at,
          u.full_name as volunteer_name,
          s.name as school_name
        FROM activities a
        LEFT JOIN users u ON a.volunteer_id = u.id
        LEFT JOIN schools s ON a.school_id = s.id
        WHERE a.pilot_id = ? 
          AND a.status IN ('pending', 'in_edit')
          AND a.deleted_at IS NULL
        ORDER BY a.updated_at DESC
        LIMIT 10
      `).bind(userPilot.id).all();
      
      // Get survey completion statistics
      const surveyStats = await env["evergreen0-db"].prepare(`
        SELECT 
          COUNT(DISTINCT a.id) as total_approved_activities,
          COUNT(DISTINCT asr.activity_id) as surveyed_activities,
          COUNT(DISTINCT CASE WHEN a.actual_date >= DATE('now', '-30 days') THEN a.id END) as recent_activities,
          COUNT(DISTINCT CASE WHEN a.actual_date >= DATE('now', '-30 days') THEN asr.activity_id END) as recent_surveyed
        FROM activities a
        LEFT JOIN activity_survey_responses asr ON a.id = asr.activity_id
        WHERE a.pilot_id = ? 
          AND a.deleted_at IS NULL
          AND a.status = 'approved'
      `).bind(userPilot.id).first();
      
      // Get student survey statistics
      const studentSurveyStats = await env["evergreen0-db"].prepare(`
        SELECT 
          COUNT(*) as total_surveys,
          SUM(total_students) as total_students,
          MAX(submitted_at) as last_submission
        FROM student_survey_responses
        WHERE pilot_id = ?
      `).bind(userPilot.id).first();
      
      return new Response(JSON.stringify({ 
        pilot: userPilot,
        statistics: {
          pendingApprovals: pendingApprovals.count || 0,
          activityStatus: activityStatusStats.results.reduce((acc, curr) => {
            acc[curr.status] = curr.count;
            return acc;
          }, {}),
          volunteers: volunteerStats,
          surveys: {
            activitySurveys: {
              completed: surveyStats.surveyed_activities || 0,
              total: surveyStats.total_approved_activities || 0,
              completion_rate: surveyStats.total_approved_activities > 0 
                ? Math.round((surveyStats.surveyed_activities / surveyStats.total_approved_activities) * 100) 
                : 0,
              recent_completion_rate: surveyStats.recent_activities > 0 
                ? Math.round((surveyStats.recent_surveyed / surveyStats.recent_activities) * 100) 
                : 0
            },
            studentSurveys: studentSurveyStats
          }
        },
        recentPendingActivities: recentPending.results,
        alerts: [
          pendingApprovals.count > 0 
            ? { type: 'warning', message: `${pendingApprovals.count} activities pending review` }
            : null,
          surveyStats.total_approved_activities > 0 && surveyStats.surveyed_activities / surveyStats.total_approved_activities < 0.7
            ? { type: 'info', message: 'Activity survey completion rate is below 70%' }
            : null
        ].filter(Boolean)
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

  // GET /api/dashboard/admin - Admin dashboard data
  if (path === '/api/dashboard/admin' && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      
      // Get system-wide statistics
      const systemStats = await env["evergreen0-db"].prepare(`
        SELECT 
          -- Pilots
          (SELECT COUNT(*) FROM pilots WHERE deleted_at IS NULL) as total_pilots,
          (SELECT COUNT(*) FROM pilots WHERE status = 'active' AND deleted_at IS NULL) as active_pilots,
          
          -- Users
          (SELECT COUNT(DISTINCT u.id) FROM users u 
           LEFT JOIN user_roles ur ON u.id = ur.user_id
           LEFT JOIN roles r ON ur.role_id = r.id
           WHERE r.name IN ('volunteer', 'coordinator', 'admin')) as total_users,
          
          -- Activities
          (SELECT COUNT(*) FROM activities WHERE deleted_at IS NULL) as total_activities,
          (SELECT COUNT(*) FROM activities WHERE status = 'approved' AND deleted_at IS NULL) as approved_activities,
          (SELECT COUNT(*) FROM activities WHERE scheduled_date >= DATE('now') AND deleted_at IS NULL) as upcoming_activities,
          
          -- Schools
          (SELECT COUNT(*) FROM schools WHERE deleted_at IS NULL) as total_schools,
          
          -- Surveys
          (SELECT COUNT(*) FROM activity_survey_responses) as activity_surveys,
          (SELECT COUNT(*) FROM student_survey_responses) as student_surveys,
          (SELECT COUNT(*) FROM volunteer_survey_responses) as volunteer_surveys
      `).first();
      
      // Get pilot statistics
      const pilotStats = await env["evergreen0-db"].prepare(`
        SELECT 
          p.id, p.name, p.status,
          COUNT(DISTINCT up.user_id) as user_count,
          COUNT(DISTINCT a.id) as activity_count,
          COUNT(DISTINCT CASE WHEN a.status = 'approved' THEN a.id END) as approved_activities,
          COUNT(DISTINCT s.id) as school_count
        FROM pilots p
        LEFT JOIN user_pilots up ON p.id = up.pilot_id
        LEFT JOIN activities a ON p.id = a.pilot_id AND a.deleted_at IS NULL
        LEFT JOIN schools s ON p.id = s.pilot_id AND s.deleted_at IS NULL
        WHERE p.deleted_at IS NULL
        GROUP BY p.id, p.name, p.status
        ORDER BY p.name
      `).all();
      
      // Get recent system activity
      const recentActivity = await env["evergreen0-db"].prepare(`
        SELECT 
          'activity_created' as type,
          a.id as entity_id,
          a.title as entity_name,
          u.full_name as user_name,
          a.created_at as timestamp
        FROM activities a
        LEFT JOIN users u ON a.volunteer_id = u.id
        WHERE a.deleted_at IS NULL
        UNION ALL
        SELECT 
          'survey_submitted' as type,
          asr.id as entity_id,
          'Activity Survey' as entity_name,
          u.full_name as user_name,
          asr.created_at as timestamp
        FROM activity_survey_responses asr
        LEFT JOIN users u ON asr.submitted_by = u.id
        UNION ALL
        SELECT 
          'user_registered' as type,
          u.id as entity_id,
          u.email as entity_name,
          u.full_name as user_name,
          u.created_at as timestamp
        FROM users u
        WHERE u.created_at >= DATE('now', '-7 days')
        ORDER BY timestamp DESC
        LIMIT 20
      `).all();
      
      // Get user role distribution
      const userDistribution = await env["evergreen0-db"].prepare(`
        SELECT 
          r.name as role,
          COUNT(DISTINCT u.id) as user_count
        FROM users u
        LEFT JOIN user_roles ur ON u.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        WHERE r.name IS NOT NULL
        GROUP BY r.name
        ORDER BY user_count DESC
      `).all();
      
      // Get activity status distribution
      const activityDistribution = await env["evergreen0-db"].prepare(`
        SELECT 
          status,
          COUNT(*) as count
        FROM activities 
        WHERE deleted_at IS NULL
        GROUP BY status
        ORDER BY count DESC
      `).all();
      
      return new Response(JSON.stringify({ 
        user: {
          id: user.id,
          full_name: user.full_name,
          email: user.email,
          role: 'admin'
        },
        systemStatistics: systemStats,
        pilots: {
          summary: pilotStats.results,
          total: systemStats.total_pilots,
          active: systemStats.active_pilots
        },
        users: {
          distribution: userDistribution.results,
          total: systemStats.total_users
        },
        activities: {
          distribution: activityDistribution.results,
          total: systemStats.total_activities,
          approved: systemStats.approved_activities,
          upcoming: systemStats.upcoming_activities
        },
        surveys: {
          activity: systemStats.activity_surveys,
          student: systemStats.student_surveys,
          volunteer: systemStats.volunteer_surveys,
          total: (systemStats.activity_surveys + systemStats.student_surveys + systemStats.volunteer_surveys)
        },
        schools: {
          total: systemStats.total_schools
        },
        recentActivity: recentActivity.results,
        summary: {
          systemHealth: systemStats.total_pilots > 0 ? 'operational' : 'no_pilots',
          message: `System is running with ${systemStats.total_pilots} pilots, ${systemStats.total_users} users, and ${systemStats.total_activities} activities.`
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
