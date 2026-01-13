import { signJWT, verifyJWT } from '../utils/jwt';
import { hashPassword, comparePassword } from '../utils/password';

export async function handleAuthRoutes(
  req: Request,
  env: any
): Promise<Response | null> {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;

  // LOGIN
  if (method === 'POST' && path === '/api/auth/login') {
    try {
      const body = await req.json();
      const { email, password } = body;

      // Email validation
      if (!email) {
        return new Response(
          JSON.stringify({ error: 'Email is required' }),
          { 
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          }
        );
      }

      // Password validation (if provided)
      if (password !== undefined && !password) {
        return new Response(
          JSON.stringify({ error: 'Password is required' }),
          { 
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          }
        );
      }

      // Find user in database
      const user = await env['evergreen0-db']
        .prepare('SELECT id, email, full_name, password_hash, is_active FROM users WHERE email = ?')
        .bind(email.toLowerCase().trim())
        .first();

      if (!user) {
        return new Response(
          JSON.stringify({ 
            error: 'Invalid credentials',
            message: 'User not found' 
          }),
          { 
            status: 401,
            headers: { 'Content-Type': 'application/json' }
          }
        );
      }

      // Check if user is active
      if (!user.is_active) {
        return new Response(
          JSON.stringify({ 
            error: 'Account disabled',
            message: 'Your account has been deactivated' 
          }),
          { 
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          }
        );
      }

      // Use provided password or default for testing
      const actualPassword = password || 'password123';
      
      // Verify password
      const passwordValid = await comparePassword(actualPassword, user.password_hash);
      if (!passwordValid) {
        return new Response(
          JSON.stringify({ 
            error: 'Invalid credentials',
            message: 'Incorrect password. Try "password123" as the password.' 
          }),
          { 
            status: 401,
            headers: { 'Content-Type': 'application/json' }
          }
        );
      }

      // Get user roles
      const userRoles = await env['evergreen0-db']
  .prepare('SELECT r.name as role FROM user_roles ur JOIN roles r ON ur.role_id = r.id WHERE ur.user_id = ? ORDER BY r.name')
  .bind(user.id)
  .all();

      const roles = userRoles.results.map((row: any) => row.role);
      
      // Primary role is the highest role (admin > coordinator > volunteer)
      let primaryRole = 'volunteer';
      if (roles.includes('admin')) primaryRole = 'admin';
      else if (roles.includes('coordinator')) primaryRole = 'coordinator';

      // Create JWT with user info
      const token = await signJWT(
        {
          userId: user.id,
          email: user.email,
          name: user.full_name,
          roles: roles,
          role: primaryRole
        },
        env.JWT_SECRET
      );

      return Response.json({
        success: true,
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.full_name,
          roles: roles,
          role: primaryRole
        }
      });

    } catch (error: any) {
      console.error('Login error:', error);
      
      // Handle JSON parsing errors
      if (error.name === 'SyntaxError') {
        return new Response(
          JSON.stringify({ 
            error: 'Invalid request format',
            message: 'Please provide valid JSON data'
          }),
          { 
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          }
        );
      }
      
      return new Response(
        JSON.stringify({ 
          error: 'Internal server error',
          message: error.message || 'Failed to process login',
          stack: env.NODE_ENV === 'development' ? error.stack : undefined
        }),
        { 
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }
  }

  // REFRESH TOKEN
  if (method === 'POST' && path === '/api/auth/refresh') {
    return new Response(
      JSON.stringify({ 
        message: 'Refresh endpoint - Not implemented yet' 
      }),
      {
        status: 501,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }

  // DEBUG ENDPOINT: List all users with their password hashes
  if (method === 'GET' && path === '/api/auth/debug-users') {
    try {
      const users = await env['evergreen0-db']
      .prepare(`
        SELECT u.id, u.email, u.full_name, u.password_hash, u.is_active, 
               GROUP_CONCAT(r.name) as roles
        FROM users u
        LEFT JOIN user_roles ur ON u.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        GROUP BY u.id
      `)
      .all();
      return Response.json({
        status: 'ok',
        count: users.results.length,
        users: users.results,
        note: 'Default password for all users is "password123"'
      });
    } catch (error: any) {
      return Response.json({
        error: 'Failed to fetch users',
        details: error.message
      }, { status: 500 });
    }
  }

  // GET /api/auth/verify - Verify JWT token
  if (method === 'GET' && path === '/api/auth/verify') {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ 
        valid: false, 
        error: 'No token provided' 
      }), { 
        status: 401, 
        headers: { 'Content-Type': 'application/json' } 
      });
    }
    
    const token = authHeader.substring(7);
    
    try {
      const payload = await verifyJWT(token, env.JWT_SECRET);
      
      if (!payload) {
        return new Response(JSON.stringify({ 
          valid: false, 
          error: 'Token is invalid' 
        }), { 
          status: 200, 
          headers: { 'Content-Type': 'application/json' } 
        });
      }
      
      return new Response(JSON.stringify({ 
        valid: true,
        payload,
        message: 'Token is valid'
      }), { 
        status: 200, 
        headers: { 'Content-Type': 'application/json' } 
      });
    } catch (error: any) {
      return new Response(JSON.stringify({ 
        valid: false,
        error: error.message,
        message: 'Token verification failed'
      }), { 
        status: 200, 
        headers: { 'Content-Type': 'application/json' } 
      });
    }
  }

  return null;
}