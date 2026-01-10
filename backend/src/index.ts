import { handleAuthRoutes } from './auth/auth.routes';
import { protectedRoutes } from './routes/protected';
import { handleUserRoutes } from './users/user.routes';
import { handleActivityRoutes } from './activities/activity.routes';
import { handleApprovalRoutes } from './approvals/approval.routes';
import { handleReportRoutes } from './reports/report.routes';
import { handleCommentRoutes } from './comments/comment.routes';

export default {
  async fetch(req: Request, env: any): Promise<Response> {
    const url = new URL(req.url);
    const path = url.pathname;

    // AUTH ROUTES
    if (path.startsWith('/api/auth')) {
      return (await handleAuthRoutes(req, env)) ?? new Response('Auth route not found', { status: 404 });
    }

    // PROTECTED ROUTES
    const protectedResponse = await protectedRoutes(req, env);
    if (protectedResponse) return protectedResponse;

    // USERS
    if (path.startsWith('/api/users')) {
      return (await handleUserRoutes(req, env)) ?? new Response('User route not found', { status: 404 });
    }

    // ACTIVITIES
    if (path.startsWith('/api/activities')) {
      return (await handleActivityRoutes(req, env)) ?? new Response('Activity route not found', { status: 404 });
    }

    // APPROVALS
    if (path.startsWith('/api/approvals')) {
      return (await handleApprovalRoutes(req, env)) ?? new Response('Approval route not found', { status: 404 });
    }

    // REPORTS
    if (path.startsWith('/api/reports')) {
      return (await handleReportRoutes(req, env)) ?? new Response('Report route not found', { status: 404 });
    }

    // COMMENTS
    if (path.startsWith('/api/comments')) {
      return (await handleCommentRoutes(req, env)) ?? new Response('Comment route not found', { status: 404 });
    }

    return new Response('Route not found', { status: 404 });
  },
};
