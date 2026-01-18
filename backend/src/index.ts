// backend/src/index.ts - UPDATED VERSION

import { handleAuthRoutes } from './auth/auth.routes';
import { protectedRoutes } from './routes/protected';
import { handleUserRoutes } from './users/user.routes';
import { handleActivityRoutes } from './activities/activity.routes';
import { handleApprovalRoutes } from './approvals/approval.routes';
import { handleReportRoutes } from './reports/report.routes';
import { handleCommentRoutes } from './comments/comment.routes';

// Phase 6 imports
import { handleSurveyAssignmentRoutes } from './routes/phase6/survey-assignment.routes';
import { handlePilotRoutes } from './routes/phase6/pilot.routes';
import { handleActivityTemplateRoutes } from './routes/phase6/activity-template.routes';
import { handlePhase6ActivityRoutes } from './routes/phase6/activity.routes';
import { handleSurveyTemplateRoutes } from './routes/phase6/survey-template.routes';
import { handleSurveyResponseRoutes } from './routes/phase6/survey-response.routes';
import { handleExportRoutes } from './routes/phase6/export.routes';
import { handleSchoolRoutes } from './routes/phase6/school.routes';
import { handleDashboardRoutes } from './routes/phase6/dashboard.routes';

// Import the Env type from our types file
import type { Env } from './types';

// Export the type for other modules
export type { Env };

// Helper function to add CORS headers
function withCors(response: Response): Response {
  const newHeaders = new Headers(response.headers);
  newHeaders.set('Access-Control-Allow-Origin', '*');
  newHeaders.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH');
  newHeaders.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-File-Id');
  
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: newHeaders
  });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const path = url.pathname;
    
    console.log(`[${new Date().toISOString()}] ${req.method} ${path}`);

    // Handle preflight requests
    if (req.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS, PATCH',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-File-Id',
        }
      });
    }

    // ==================== MEDIA ROUTES (NEW) ====================
    // Handle media upload/download first
    if (path.startsWith('/api/media') || path.match(/^\/api\/activities\/[^\/]+\/media\/?$/)) {
      // Import media routes dynamically to avoid circular dependencies
      const { handleMediaRoutes } = await import('./routes/phase6/media.routes');
      console.log(`Routing to handleMediaRoutes: ${path}`);
      const response = await handleMediaRoutes(req, env);
      return response ? withCors(response) : withCors(new Response('Media route not found', { status: 404 }));
    }

    // SCHOOL ROUTES
    if (path.startsWith('/api/schools')) {
      const response = await handleSchoolRoutes(req, env);
      return response ? withCors(response) : withCors(new Response('School route not found', { status: 404 }));
    }

    // AUTH ROUTES
    if (path.startsWith('/api/auth')) {
      const response = await handleAuthRoutes(req, env);
      return response ? withCors(response) : withCors(new Response('Auth route not found', { status: 404 }));
    }

    // PROTECTED ROUTES
    const protectedResponse = await protectedRoutes(req, env);
    if (protectedResponse) return withCors(protectedResponse);

    // ==================== LEGACY PHOTO ROUTES (KEEP FOR COMPATIBILITY) ====================
    // Handle legacy photo endpoints (but not /media endpoints which are handled above)
    if (path.startsWith('/api/photos') && !path.includes('/media')) {
      try {
        const { handlePhotoRoutes } = await import('./routes/phase6/photo.routes');
        console.log(`Routing to handlePhotoRoutes: ${path}`);
        const response = await handlePhotoRoutes(req, env);
        return response ? withCors(response) : withCors(new Response('Photo route not found', { status: 404 }));
      } catch (error) {
        console.error('Error loading photo routes:', error);
        return withCors(new Response('Photo route handler not available', { status: 500 }));
      }
    }

    // Phase 6: PILOTS (admin only)
    if (path.startsWith('/api/pilots')) {
      const response = await handlePilotRoutes(req, env);
      return response ? withCors(response) : withCors(new Response('Pilot route not found', { status: 404 }));
    }

    // Phase 6: ACTIVITY TEMPLATES (read-only)
    if (path.startsWith('/api/activity-templates')) {
      const response = await handleActivityTemplateRoutes(req, env);
      return response ? withCors(response) : withCors(new Response('Activity template route not found', { status: 404 }));
    }

    // Phase 6: SURVEY TEMPLATES
    if (path.startsWith('/api/survey-templates')) {
      const response = await handleSurveyTemplateRoutes(req, env);
      return response ? withCors(response) : withCors(new Response('Survey template route not found', { status: 404 }));
    }

    if (path.startsWith('/api/survey-assignments')) {
      const response = await handleSurveyAssignmentRoutes(req, env);
      return response ? withCors(response) : withCors(new Response('Survey assignment route not found', { status: 404 }));
    }

    // Phase 6: SURVEY RESPONSES
    if (path.startsWith('/api/survey-responses')) {
      const response = await handleSurveyResponseRoutes(req, env);
      return response ? withCors(response) : withCors(new Response('Survey response route not found', { status: 404 }));
    }

    // Phase 6: EXPORTS
    if (path.startsWith('/api/exports')) {
      const response = await handleExportRoutes(req, env);
      return response ? withCors(response) : withCors(new Response('Export route not found', { status: 404 }));
    }

    // Phase 6: DASHBOARDS
    if (path.startsWith('/api/dashboard')) {
      const response = await handleDashboardRoutes(req, env);
      return response ? withCors(response) : withCors(new Response('Dashboard route not found', { status: 404 }));
    }

    // ==================== ACTIVITY ROUTES ====================
    if (path.startsWith('/api/activities')) {
      // First try Phase 6 activity handler (handles most routes)
      const phase6Response = await handlePhase6ActivityRoutes(req, env);
      if (phase6Response) return withCors(phase6Response);
      
      // For submit endpoint, try approval handler
      if (path.match(/^\/api\/activities\/[^\/]+\/submit$/)) {
        const approvalResponse = await handleApprovalRoutes(req, env);
        if (approvalResponse) return withCors(approvalResponse);
      }
      
      // Fall back to legacy activity handler
      const legacyResponse = await handleActivityRoutes(req, env);
      return legacyResponse ? withCors(legacyResponse) : withCors(new Response('Activity route not found', { status: 404 }));
    }

    // USERS
    if (path.startsWith('/api/users')) {
      const response = await handleUserRoutes(req, env);
      return response ? withCors(response) : withCors(new Response('User route not found', { status: 404 }));
    }

    // APPROVALS
    if (path.startsWith('/api/approvals')) {
      const response = await handleApprovalRoutes(req, env);
      return response ? withCors(response) : withCors(new Response('Approval route not found', { status: 404 }));
    }

    // REPORTS
    if (path.startsWith('/api/reports')) {
      const response = await handleReportRoutes(req, env);
      return response ? withCors(response) : withCors(new Response('Report route not found', { status: 404 }));
    }

    // COMMENTS
    if (path.startsWith('/api/comments')) {
      const response = await handleCommentRoutes(req, env);
      return response ? withCors(response) : withCors(new Response('Comment route not found', { status: 404 }));
    }

    return withCors(new Response('Route not found', { status: 404 }));
  },
};