// protected.ts - CORRECTED & UPDATED VERSION
import { verifyAndGetUser } from '../utils/jwt';

export async function protectedRoutes(req: Request, env: any): Promise<Response | null> {
  const url = new URL(req.url);
  const path = url.pathname;
  
  // Skip auth for public endpoints
  const publicPaths = [
    '/health',
    '/api/auth/login',
    '/api/auth/register',
    '/api/auth/refresh'
  ];
  
  if (publicPaths.some(p => path.startsWith(p))) {
    return null;
  }
  
  // Skip Phase 6 routes - they handle their own authentication
  const phase6Paths = [
    '/api/pilots',
    '/api/activity-templates',
    '/api/activities/assign',
    '/api/survey-templates',
    '/api/survey-responses',
    '/api/exports',
    '/api/dashboard',
    '/api/photos'
  ];
  
  if (phase6Paths.some(p => path.startsWith(p))) {
    return null; // Let Phase 6 routes handle authentication
  }
  
  // Get authorization header
  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return new Response(JSON.stringify({ error: 'Authorization header required' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }
  
  const token = authHeader.substring(7);
  
  // CORRECTED: Use the exact binding name from wrangler.toml
  // It's "evergreen0-db" (lowercase with hyphen), not "EVERGREEN0_DB"
  const result = await verifyAndGetUser(token, env.JWT_SECRET, env['evergreen0-db']);
  
  if (!result.success) {
    return new Response(JSON.stringify({ error: result.error || 'Authentication failed' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }
  
  return null; // Continue to next handler
}