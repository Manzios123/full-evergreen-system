import { verifyJWT } from '../utils/jwt';
import { UserRole, hasAnyRole, toUserRole } from '../utils/roles';

interface JWTPayload {
  userId: number;
  role: string; // This will be 'owner' from your current login, but we need to map it
  email?: string;
  iat?: number;
  exp?: number;
}

export async function authorize(
  req: Request,
  env: any,
  requiredRoles?: UserRole | UserRole[]
): Promise<Response | JWTPayload> {
  const authHeader = req.headers.get('Authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return new Response(
      JSON.stringify({ error: 'Unauthorized', message: 'No token provided' }),
      { 
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }

  const token = authHeader.replace('Bearer ', '');
  const payload = await verifyJWT(token, env.JWT_SECRET);

  if (!payload) {
    return new Response(
      JSON.stringify({ error: 'Unauthorized', message: 'Invalid or expired token' }),
      { 
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }

  // Check if payload has a role property
  if (!payload.role) {
    return new Response(
      JSON.stringify({ error: 'Unauthorized', message: 'Token missing role' }),
      { 
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }

  // IMPORTANT: Your current JWT returns 'owner' role, but we only have three roles
  // We need to map 'owner' to 'admin' or one of the three roles
  const roleMap: Record<string, UserRole> = {
    'owner': 'admin',     // Map 'owner' to 'admin' (since owner has highest permissions)
    'admin': 'admin',
    'coordinator': 'coordinator',
    'volunteer': 'volunteer'
  };

  const mappedRole = roleMap[payload.role];
  if (!mappedRole) {
    return new Response(
      JSON.stringify({ 
        error: 'Forbidden', 
        message: `Invalid role: ${payload.role}` 
      }),
      { 
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }

  // If roles are specified, check them
  if (requiredRoles) {
    const rolesArray = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles];
    
    if (!hasAnyRole(mappedRole, rolesArray)) {
      return new Response(
        JSON.stringify({ 
          error: 'Forbidden', 
          message: `Required roles: ${rolesArray.join(', ')}, User role: ${mappedRole}` 
        }),
        { 
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }
  }

  // Return original payload but with mapped role for consistency
  return { ...payload, role: mappedRole };
}