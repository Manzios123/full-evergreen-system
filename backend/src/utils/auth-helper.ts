// backend/src/utils/auth-helper.ts
import { verifyAndGetUser } from './jwt';

export async function authenticateAndAuthorize(
  req: Request, 
  env: any, 
  requiredRoles?: string[]
): Promise<{ user?: any; errorResponse?: Response }> {
  
  // === AUTHENTICATION ===
  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return {
      errorResponse: new Response(JSON.stringify({ 
        error: 'Authorization header required (Bearer token)' 
      }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      })
    };
  }
  
  const token = authHeader.substring(7);
  
  // Verify JWT and get user from database
  const authResult = await verifyAndGetUser(token, env.JWT_SECRET, env['evergreen0-db']);
  
  if (!authResult.success) {
    return {
      errorResponse: new Response(JSON.stringify({ 
        error: authResult.error || 'Authentication failed' 
      }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      })
    };
  }
  
  const user = authResult.user;
  
  // === AUTHORIZATION (if requiredRoles provided) ===
  if (requiredRoles && requiredRoles.length > 0) {
    const hasRequiredRole = requiredRoles.some(role => user.roles.includes(role));
    if (!hasRequiredRole) {
      // Format role names for error message
      const roleNames = requiredRoles.map(role => {
        switch(role) {
          case 'admin': return 'Administrator';
          case 'coordinator': return 'Coordinator';
          case 'volunteer': return 'Volunteer';
          default: return role;
        }
      });
      
      return {
        errorResponse: new Response(JSON.stringify({ 
          error: `Forbidden - ${roleNames.join(' or ')} access required` 
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        })
      };
    }
  }
  
  return { user };
}

// Helper to check if user has any of the required roles
export function userHasRoles(user: any, requiredRoles: string[]): boolean {
  if (!user || !user.roles) return false;
  return requiredRoles.some(role => user.roles.includes(role));
}

// Helper to get user from request (without authorization check)
export async function getUserFromRequest(req: Request, env: any): Promise<{ user?: any; errorResponse?: Response }> {
  return authenticateAndAuthorize(req, env);
}