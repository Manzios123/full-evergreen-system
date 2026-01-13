import { authenticateAndAuthorize } from '../utils/auth-helper';
import { hashPassword, comparePassword } from '../utils/password';

export async function handleUserRoutes(req: Request, env: any): Promise<Response | null> {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;

  // ========================
  // USER SELF-PROFILE ROUTES
  // ========================

  // GET /api/users/me - Get current user profile with full details
  if (path === '/api/users/me' && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      
      // Get full user details
      const userData = await env["evergreen0-db"].prepare(`
        SELECT 
          u.id,
          u.email,
          u.full_name,
          u.created_at,
          u.updated_at
        FROM users u
        WHERE u.id = ? AND u.deleted_at IS NULL
      `).bind(user.id).first();
      
      // If user not found in DB, return basic info from auth
      if (!userData) {
        return new Response(JSON.stringify({ 
          user: {
            id: user.id,
            email: user.email || 'unknown@example.com',
            full_name: user.full_name || '',
            created_at: null,
            updated_at: null,
            roles: user.roles || [],
            role: user.roles?.[0] || 'volunteer',
            needs_profile_setup: true
          }
        }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Get user roles separately
      const rolesResult = await env["evergreen0-db"].prepare(`
        SELECT r.name 
        FROM user_roles ur 
        JOIN roles r ON ur.role_id = r.id 
        WHERE ur.user_id = ?
      `).bind(user.id).all();
      
      const roles = rolesResult.results.map((row: any) => row.name);
      
      return new Response(JSON.stringify({ 
        user: {
          ...userData,
          roles: roles,
          role: roles[0] || 'volunteer'
        }
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error: any) {
      return new Response(JSON.stringify({ 
        error: 'Failed to fetch user profile',
        details: error.message 
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // PUT /api/users/me - Update current user profile (email, name, password)
  if (path === '/api/users/me' && method === 'PUT') {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      const body = await req.json();
      
      const { email, full_name, current_password, new_password } = body;
      
      // Validate that at least one field is being updated
      if (email === undefined && full_name === undefined && new_password === undefined) {
        return new Response(JSON.stringify({ 
          error: 'No fields to update. Provide email, full_name, or new_password.' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Build update query
      const updates: string[] = [];
      const params: (string | number)[] = [];
      
      // Handle email update
      if (email !== undefined) {
        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
          return new Response(JSON.stringify({ 
            error: 'Invalid email format' 
          }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        
        // Check if email is unique
        const emailExists = await env["evergreen0-db"].prepare(`
          SELECT id FROM users WHERE email = ? AND id != ? AND deleted_at IS NULL
        `).bind(email, user.id).first();
        
        if (emailExists) {
          return new Response(JSON.stringify({ 
            error: 'Email already in use by another user' 
          }), {
            status: 409,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        
        updates.push('email = ?');
        params.push(email);
      }
      
      // Handle name update
      if (full_name !== undefined) {
        updates.push('full_name = ?');
        params.push(full_name);
      }
      
      // Handle password update
      if (new_password !== undefined) {
        // Require current password for password change
        if (!current_password) {
          return new Response(JSON.stringify({ 
            error: 'Current password is required to change password' 
          }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        
        // Validate new password strength
        if (new_password.length < 8) {
          return new Response(JSON.stringify({ 
            error: 'New password must be at least 8 characters long' 
          }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        
        // Verify current password
        const userPassword = await env["evergreen0-db"].prepare(`
          SELECT password_hash FROM users WHERE id = ?
        `).bind(user.id).first();
        
        if (!userPassword) {
          return new Response(JSON.stringify({ error: 'User not found' }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        
        const isPasswordValid = await comparePassword(current_password, userPassword.password_hash);
        if (!isPasswordValid) {
          return new Response(JSON.stringify({ 
            error: 'Current password is incorrect' 
          }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        
        // Hash new password
        const hashedPassword = await hashPassword(new_password);
        updates.push('password_hash = ?');
        params.push(hashedPassword);
      }
      
      if (updates.length === 0) {
        return new Response(JSON.stringify({ 
          error: 'No valid fields to update' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      updates.push('updated_at = CURRENT_TIMESTAMP');
      await env["evergreen0-db"].prepare(`
        UPDATE users 
        SET ${updates.join(', ')}
        WHERE id = ?
      `).bind(...params, user.id).run();
      
      // Get updated user info
      const updatedUser = await env["evergreen0-db"].prepare(`
        SELECT 
          u.id,
          u.email,
          u.full_name,
          u.created_at,
          u.updated_at,
          r.name as role
        FROM users u
        LEFT JOIN user_roles ur ON u.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        WHERE u.id = ?
      `).bind(user.id).first();
      
      return new Response(JSON.stringify({ 
        message: 'Profile updated successfully',
        user: updatedUser
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error: any) {
      return new Response(JSON.stringify({ 
        error: 'Failed to update profile',
        details: error.message 
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // POST /api/users/me/change-password - Change password only
  if (path === '/api/users/me/change-password' && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      const body = await req.json();
      
      const { current_password, new_password } = body;
      
      if (!current_password || !new_password) {
        return new Response(JSON.stringify({ 
          error: 'Both current_password and new_password are required' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Validate new password strength
      if (new_password.length < 8) {
        return new Response(JSON.stringify({ 
          error: 'New password must be at least 8 characters long' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Verify current password
      const userPassword = await env["evergreen0-db"].prepare(`
        SELECT password_hash FROM users WHERE id = ?
      `).bind(user.id).first();
      
      if (!userPassword) {
        return new Response(JSON.stringify({ error: 'User not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      const isPasswordValid = await comparePassword(current_password, userPassword.password_hash);
      if (!isPasswordValid) {
        return new Response(JSON.stringify({ 
          error: 'Current password is incorrect' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Hash new password
      const hashedPassword = await hashPassword(new_password);
      
      // Update password
      await env["evergreen0-db"].prepare(`
        UPDATE users 
        SET password_hash = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).bind(hashedPassword, user.id).run();
      
      return new Response(JSON.stringify({ 
        message: 'Password changed successfully'
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error: any) {
      return new Response(JSON.stringify({ 
        error: 'Failed to change password',
        details: error.message 
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // POST /api/users/me/change-email - Change email only
  if (path === '/api/users/me/change-email' && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      const body = await req.json();
      
      const { new_email, password } = body;
      
      if (!new_email || !password) {
        return new Response(JSON.stringify({ 
          error: 'Both new_email and password are required' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(new_email)) {
        return new Response(JSON.stringify({ 
          error: 'Invalid email format' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check if email is unique
      const emailExists = await env["evergreen0-db"].prepare(`
        SELECT id FROM users WHERE email = ? AND id != ? AND deleted_at IS NULL
      `).bind(new_email, user.id).first();
      
      if (emailExists) {
        return new Response(JSON.stringify({ 
          error: 'Email already in use by another user' 
        }), {
          status: 409,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Verify password
      const userPassword = await env["evergreen0-db"].prepare(`
        SELECT password_hash FROM users WHERE id = ?
      `).bind(user.id).first();
      
      if (!userPassword) {
        return new Response(JSON.stringify({ error: 'User not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      const isPasswordValid = await comparePassword(password, userPassword.password_hash);
      if (!isPasswordValid) {
        return new Response(JSON.stringify({ 
          error: 'Password is incorrect' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Update email
      await env["evergreen0-db"].prepare(`
        UPDATE users 
        SET email = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).bind(new_email, user.id).run();
      
      return new Response(JSON.stringify({ 
        message: 'Email changed successfully',
        new_email
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error: any) {
      return new Response(JSON.stringify({ 
        error: 'Failed to change email',
        details: error.message 
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // ========================
  // USER MANAGEMENT ROUTES
  // ========================

  // GET /api/users - List all users (admin can see all, coordinator can see non-admin)
  if (path === '/api/users' && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['admin', 'coordinator']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      const searchParams = url.searchParams;
      const role = searchParams.get('role');
      const pilotId = searchParams.get('pilot_id');
      const search = searchParams.get('search');
      
      // Build query conditions
      let conditions: string[] = ['u.deleted_at IS NULL'];
      let params: (string | number)[] = [];
      
      // If coordinator, exclude admin users
      if (user.roles.includes('coordinator') && !user.roles.includes('admin')) {
        conditions.push(`
          u.id NOT IN (
            SELECT ur.user_id 
            FROM user_roles ur 
            JOIN roles r ON ur.role_id = r.id 
            WHERE r.name = 'admin'
          )
        `);
      }
      
      if (role) {
        conditions.push(`
          u.id IN (
            SELECT ur.user_id 
            FROM user_roles ur 
            JOIN roles r ON ur.role_id = r.id 
            WHERE r.name = ?
          )
        `);
        params.push(role);
      }
      
      if (pilotId) {
        conditions.push(`
          u.id IN (
            SELECT up.user_id 
            FROM user_pilots up 
            WHERE up.pilot_id = ?
          )
        `);
        params.push(pilotId);
      }
      
      if (search) {
        conditions.push(`(u.full_name LIKE ? OR u.email LIKE ?)`);
        params.push(`%${search}%`, `%${search}%`);
      }
      
      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      
      const users = await env["evergreen0-db"].prepare(`
        SELECT 
          u.id,
          u.email,
          u.full_name,
          u.created_at,
          u.updated_at,
          r.name as role,
          GROUP_CONCAT(DISTINCT p.name) as pilot_names,
          GROUP_CONCAT(DISTINCT up.pilot_id) as pilot_ids,
          GROUP_CONCAT(DISTINCT s.name) as school_names,
          GROUP_CONCAT(DISTINCT us.school_id) as school_ids
        FROM users u
        LEFT JOIN user_roles ur ON u.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        LEFT JOIN user_pilots up ON u.id = up.user_id
        LEFT JOIN pilots p ON up.pilot_id = p.id AND p.deleted_at IS NULL
        LEFT JOIN user_schools us ON u.id = us.user_id
        LEFT JOIN schools s ON us.school_id = s.id AND s.deleted_at IS NULL
        ${whereClause}
        GROUP BY u.id, u.email, u.full_name, u.created_at, u.updated_at, r.name
        ORDER BY u.created_at DESC
      `).bind(...params).all();
      
      // Transform results
      const transformedUsers = users.results.map((u: any) => ({
        ...u,
        pilot_names: u.pilot_names ? u.pilot_names.split(',') : [],
        pilot_ids: u.pilot_ids ? u.pilot_ids.split(',') : [],
        school_names: u.school_names ? u.school_names.split(',') : [],
        school_ids: u.school_ids ? u.school_ids.split(',') : []
      }));
      
      return new Response(JSON.stringify({ 
        users: transformedUsers,
        total: transformedUsers.length,
        page: 1,
        limit: transformedUsers.length
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error: any) {
      return new Response(JSON.stringify({ 
        error: 'Failed to fetch users',
        details: error.message 
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // POST /api/users - Create user (admin: all roles, coordinator: coordinator/volunteer only)
  if (path === '/api/users' && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['admin', 'coordinator']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      const body = await req.json();
      
      const { email, full_name, password, role, pilot_ids, school_ids } = body;
      
      // Validation
      if (!email || !full_name || !password || !role) {
        return new Response(JSON.stringify({ 
          error: 'Email, full_name, password, and role are required' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return new Response(JSON.stringify({ 
          error: 'Invalid email format' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Validate role
      const validRoles = ['admin', 'coordinator', 'volunteer'];
      if (!validRoles.includes(role)) {
        return new Response(JSON.stringify({ 
          error: 'Invalid role. Must be one of: admin, coordinator, volunteer' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Validate password strength
      if (password.length < 8) {
        return new Response(JSON.stringify({ 
          error: 'Password must be at least 8 characters long' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check permissions based on creator's role
      if (user.roles.includes('coordinator') && !user.roles.includes('admin')) {
        // Coordinator cannot create admin
        if (role === 'admin') {
          return new Response(JSON.stringify({ 
            error: 'Coordinators cannot create admin users' 
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        
        // Coordinator must be in the same pilot they're assigning
        if (pilot_ids && Array.isArray(pilot_ids)) {
          const userPilot = await env["evergreen0-db"].prepare(`
            SELECT pilot_id FROM user_pilots WHERE user_id = ?
          `).bind(user.id).all();
          
          const userPilotIds = userPilot.results.map((p: any) => p.pilot_id);
          const hasPermission = pilot_ids.every((pid: string) => userPilotIds.includes(pid));
          
          if (!hasPermission) {
            return new Response(JSON.stringify({ 
              error: 'Coordinator can only assign users to their own pilots' 
            }), {
              status: 403,
              headers: { 'Content-Type': 'application/json' }
            });
          }
        }
      }
      
      // Check if email already exists
      const existingUser = await env["evergreen0-db"].prepare(`
        SELECT id FROM users WHERE email = ? AND deleted_at IS NULL
      `).bind(email).first();
      
      if (existingUser) {
        return new Response(JSON.stringify({ 
          error: 'User with this email already exists' 
        }), {
          status: 409,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Hash password
      const hashedPassword = await hashPassword(password);
      
      // Create user
      const userId = crypto.randomUUID();
      await env["evergreen0-db"].prepare(`
        INSERT INTO users (id, email, full_name, password_hash, created_at, updated_at)
        VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `).bind(userId, email, full_name, hashedPassword).run();
      
      // Get role ID and assign single role
      const roleData = await env["evergreen0-db"].prepare(`
        SELECT id FROM roles WHERE name = ?
      `).bind(role).first();
      
      if (!roleData) {
        // Rollback user creation if role not found
        await env["evergreen0-db"].prepare(`
          DELETE FROM users WHERE id = ?
        `).bind(userId).run();
        
        return new Response(JSON.stringify({ error: 'Invalid role specified' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      await env["evergreen0-db"].prepare(`
        INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)
      `).bind(userId, roleData.id).run();
      
      // Assign to pilots
      if (pilot_ids && Array.isArray(pilot_ids)) {
        for (const pilotId of pilot_ids) {
          // Verify pilot exists
          const pilot = await env["evergreen0-db"].prepare(`
            SELECT id FROM pilots WHERE id = ? AND deleted_at IS NULL
          `).bind(pilotId).first();
          
          if (pilot) {
            await env["evergreen0-db"].prepare(`
              INSERT INTO user_pilots (user_id, pilot_id) VALUES (?, ?)
            `).bind(userId, pilotId).run();
          }
        }
      }
      
      // For volunteers: assign to school(s)
      if (role === 'volunteer' && school_ids && Array.isArray(school_ids)) {
        for (const schoolId of school_ids) {
          // Verify school exists
          const school = await env["evergreen0-db"].prepare(`
            SELECT id FROM schools WHERE id = ? AND deleted_at IS NULL
          `).bind(schoolId).first();
          
          if (school) {
            await env["evergreen0-db"].prepare(`
              INSERT INTO user_schools (user_id, school_id) VALUES (?, ?)
            `).bind(userId, schoolId).run();
          }
        }
      }
      
      // Get created user with full details
      const newUser = await env["evergreen0-db"].prepare(`
        SELECT 
          u.id,
          u.email,
          u.full_name,
          u.created_at,
          u.updated_at,
          r.name as role,
          GROUP_CONCAT(DISTINCT p.name) as pilot_names,
          GROUP_CONCAT(DISTINCT up.pilot_id) as pilot_ids,
          GROUP_CONCAT(DISTINCT s.name) as school_names,
          GROUP_CONCAT(DISTINCT us.school_id) as school_ids
        FROM users u
        LEFT JOIN user_roles ur ON u.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        LEFT JOIN user_pilots up ON u.id = up.user_id
        LEFT JOIN pilots p ON up.pilot_id = p.id AND p.deleted_at IS NULL
        LEFT JOIN user_schools us ON u.id = us.user_id
        LEFT JOIN schools s ON us.school_id = s.id AND s.deleted_at IS NULL
        WHERE u.id = ?
        GROUP BY u.id, u.email, u.full_name, u.created_at, u.updated_at, r.name
      `).bind(userId).first();
      
      const transformedUser = {
        ...newUser,
        pilot_names: newUser?.pilot_names ? newUser.pilot_names.split(',') : [],
        pilot_ids: newUser?.pilot_ids ? newUser.pilot_ids.split(',') : [],
        school_names: newUser?.school_names ? newUser.school_names.split(',') : [],
        school_ids: newUser?.school_ids ? newUser.school_ids.split(',') : []
      };
      
      return new Response(JSON.stringify({ 
        message: 'User created successfully',
        user: transformedUser
      }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error: any) {
      return new Response(JSON.stringify({ 
        error: 'Failed to create user',
        details: error.message 
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // ========================
  // USER ID-SPECIFIC ROUTES
  // ========================

  // GET /api/users/:id - Get specific user
  if (path.match(/^\/api\/users\/[^\/]+$/) && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      
      const userId = path.split('/').pop();
      const { user } = auth;
      
      // Users can view their own profile, admins/coordinators can view others
      if (userId !== user.id && !user.roles.includes('admin') && !user.roles.includes('coordinator')) {
        return new Response(JSON.stringify({ 
          error: 'Not authorized to view this user' 
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check if coordinator is trying to view admin
      if (user.roles.includes('coordinator') && !user.roles.includes('admin') && userId !== user.id) {
        const targetUserRole = await env["evergreen0-db"].prepare(`
          SELECT r.name
          FROM user_roles ur
          JOIN roles r ON ur.role_id = r.id
          WHERE ur.user_id = ?
        `).bind(userId).first();
        
        if (targetUserRole && targetUserRole.name === 'admin') {
          return new Response(JSON.stringify({ 
            error: 'Coordinators cannot view admin users' 
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      // Get user with full details
      const userData = await env["evergreen0-db"].prepare(`
        SELECT 
          u.id,
          u.email,
          u.full_name,
          u.created_at,
          u.updated_at,
          r.name as role,
          GROUP_CONCAT(DISTINCT p.name) as pilot_names,
          GROUP_CONCAT(DISTINCT up.pilot_id) as pilot_ids,
          GROUP_CONCAT(DISTINCT s.name) as school_names,
          GROUP_CONCAT(DISTINCT us.school_id) as school_ids
        FROM users u
        LEFT JOIN user_roles ur ON u.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        LEFT JOIN user_pilots up ON u.id = up.user_id
        LEFT JOIN pilots p ON up.pilot_id = p.id AND p.deleted_at IS NULL
        LEFT JOIN user_schools us ON u.id = us.user_id
        LEFT JOIN schools s ON us.school_id = s.id AND s.deleted_at IS NULL
        WHERE u.id = ? AND u.deleted_at IS NULL
        GROUP BY u.id, u.email, u.full_name, u.created_at, u.updated_at, r.name
      `).bind(userId).first();
      
      if (!userData) {
        return new Response(JSON.stringify({ error: 'User not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      const transformedUser = {
        ...userData,
        pilot_names: userData.pilot_names ? userData.pilot_names.split(',') : [],
        pilot_ids: userData.pilot_ids ? userData.pilot_ids.split(',') : [],
        school_names: userData.school_names ? userData.school_names.split(',') : [],
        school_ids: userData.school_ids ? userData.school_ids.split(',') : []
      };
      
      return new Response(JSON.stringify({ user: transformedUser }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error: any) {
      return new Response(JSON.stringify({ 
        error: 'Failed to fetch user',
        details: error.message 
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // PUT /api/users/:id - Update user (admin/coordinator can update others, users can update themselves)
  if (path.match(/^\/api\/users\/[^\/]+$/) && method === 'PUT') {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      
      const userId = path.split('/').pop();
      const { user } = auth;
      const body = await req.json();
      
      const { email, full_name, password, current_password, role, pilot_ids, school_ids } = body;
      
      // Check if user exists
      const existingUser = await env["evergreen0-db"].prepare(`
        SELECT id, email FROM users WHERE id = ? AND deleted_at IS NULL
      `).bind(userId).first();
      
      if (!existingUser) {
        return new Response(JSON.stringify({ error: 'User not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Determine if user is updating themselves or someone else
      const isSelfUpdate = userId === user.id;
      
      // Get user's current role
      const currentRole = await env["evergreen0-db"].prepare(`
        SELECT r.name
        FROM user_roles ur
        JOIN roles r ON ur.role_id = r.id
        WHERE ur.user_id = ?
      `).bind(userId).first();
      
      // Check permissions
      if (!isSelfUpdate) {
        // Updating another user requires admin/coordinator role
        if (!user.roles.includes('admin') && !user.roles.includes('coordinator')) {
          return new Response(JSON.stringify({ 
            error: 'Not authorized to update other users' 
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        
        // Coordinators cannot modify admin users
        if (user.roles.includes('coordinator') && !user.roles.includes('admin')) {
          if (currentRole && currentRole.name === 'admin') {
            return new Response(JSON.stringify({ 
              error: 'Coordinators cannot modify admin users' 
            }), {
              status: 403,
              headers: { 'Content-Type': 'application/json' }
            });
          }
          
          // Coordinators cannot assign admin role
          if (role && role === 'admin') {
            return new Response(JSON.stringify({ 
              error: 'Coordinators cannot assign admin role' 
            }), {
              status: 403,
              headers: { 'Content-Type': 'application/json' }
            });
          }
          
          // Coordinator must be in the same pilot they're assigning
          if (pilot_ids && Array.isArray(pilot_ids)) {
            const userPilot = await env["evergreen0-db"].prepare(`
              SELECT pilot_id FROM user_pilots WHERE user_id = ?
            `).bind(user.id).all();
            
            const userPilotIds = userPilot.results.map((p: any) => p.pilot_id);
            const hasPermission = pilot_ids.every((pid: string) => userPilotIds.includes(pid));
            
            if (!hasPermission) {
              return new Response(JSON.stringify({ 
                error: 'Coordinator can only assign users to their own pilots' 
              }), {
                status: 403,
                headers: { 'Content-Type': 'application/json' }
              });
            }
          }
        }
      }
      
      // For self-update password change, require current password
      if (isSelfUpdate && password) {
        if (!current_password) {
          return new Response(JSON.stringify({ 
            error: 'Current password is required to change password' 
          }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        
        // Verify current password
        const userPassword = await env["evergreen0-db"].prepare(`
          SELECT password_hash FROM users WHERE id = ?
        `).bind(userId).first();
        
        if (!userPassword) {
          return new Response(JSON.stringify({ error: 'User not found' }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        
        const isPasswordValid = await comparePassword(current_password, userPassword.password_hash);
        if (!isPasswordValid) {
          return new Response(JSON.stringify({ 
            error: 'Current password is incorrect' 
          }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      // Build update query
      const updates: string[] = [];
      const params: (string | number)[] = [];
      
      if (email !== undefined) {
        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
          return new Response(JSON.stringify({ 
            error: 'Invalid email format' 
          }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        
        // Check if email is unique
        const emailExists = await env["evergreen0-db"].prepare(`
          SELECT id FROM users WHERE email = ? AND id != ? AND deleted_at IS NULL
        `).bind(email, userId).first();
        
        if (emailExists) {
          return new Response(JSON.stringify({ 
            error: 'Email already in use by another user' 
          }), {
            status: 409,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        
        updates.push('email = ?');
        params.push(email);
      }
      
      if (full_name !== undefined) {
        updates.push('full_name = ?');
        params.push(full_name);
      }
      
      if (password !== undefined) {
        // Validate password strength
        if (password.length < 8) {
          return new Response(JSON.stringify({ 
            error: 'Password must be at least 8 characters long' 
          }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        
        // Hash password
        const hashedPassword = await hashPassword(password);
        updates.push('password_hash = ?');
        params.push(hashedPassword);
      }
      
      if (updates.length > 0) {
        updates.push('updated_at = CURRENT_TIMESTAMP');
        await env["evergreen0-db"].prepare(`
          UPDATE users 
          SET ${updates.join(', ')}
          WHERE id = ?
        `).bind(...params, userId).run();
      }
      
      // Update role if provided (only admins/coordinators can change roles)
      if (role !== undefined && !isSelfUpdate) {
        // Remove existing role
        await env["evergreen0-db"].prepare(`
          DELETE FROM user_roles WHERE user_id = ?
        `).bind(userId).run();
        
        // Get new role ID
        const newRole = await env["evergreen0-db"].prepare(`
          SELECT id FROM roles WHERE name = ?
        `).bind(role).first();
        
        if (newRole) {
          await env["evergreen0-db"].prepare(`
            INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)
          `).bind(userId, newRole.id).run();
        }
      }
      
      // Update pilot assignments if provided (only admins/coordinators can change pilot assignments)
      if (pilot_ids !== undefined && !isSelfUpdate) {
        // Remove existing pilot assignments
        await env["evergreen0-db"].prepare(`
          DELETE FROM user_pilots WHERE user_id = ?
        `).bind(userId).run();
        
        // Add new pilot assignments
        if (Array.isArray(pilot_ids)) {
          for (const pilotId of pilot_ids) {
            const pilot = await env["evergreen0-db"].prepare(`
              SELECT id FROM pilots WHERE id = ? AND deleted_at IS NULL
            `).bind(pilotId).first();
            
            if (pilot) {
              await env["evergreen0-db"].prepare(`
                INSERT INTO user_pilots (user_id, pilot_id) VALUES (?, ?)
              `).bind(userId, pilotId).run();
            }
          }
        }
      }
      
      // Update school assignments for volunteers
      if (school_ids !== undefined && !isSelfUpdate) {
        // Remove existing school assignments
        await env["evergreen0-db"].prepare(`
          DELETE FROM user_schools WHERE user_id = ?
        `).bind(userId).run();
        
        // Only assign schools if user is a volunteer
        const userRole = role || (currentRole ? currentRole.name : '');
        if (userRole === 'volunteer' && Array.isArray(school_ids)) {
          for (const schoolId of school_ids) {
            const school = await env["evergreen0-db"].prepare(`
              SELECT id FROM schools WHERE id = ? AND deleted_at IS NULL
            `).bind(schoolId).first();
            
            if (school) {
              await env["evergreen0-db"].prepare(`
                INSERT INTO user_schools (user_id, school_id) VALUES (?, ?)
              `).bind(userId, schoolId).run();
            }
          }
        }
      }
      
      // Get updated user
      const updatedUser = await env["evergreen0-db"].prepare(`
        SELECT 
          u.id,
          u.email,
          u.full_name,
          u.created_at,
          u.updated_at,
          r.name as role,
          GROUP_CONCAT(DISTINCT p.name) as pilot_names,
          GROUP_CONCAT(DISTINCT up.pilot_id) as pilot_ids,
          GROUP_CONCAT(DISTINCT s.name) as school_names,
          GROUP_CONCAT(DISTINCT us.school_id) as school_ids
        FROM users u
        LEFT JOIN user_roles ur ON u.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        LEFT JOIN user_pilots up ON u.id = up.user_id
        LEFT JOIN pilots p ON up.pilot_id = p.id AND p.deleted_at IS NULL
        LEFT JOIN user_schools us ON u.id = us.user_id
        LEFT JOIN schools s ON us.school_id = s.id AND s.deleted_at IS NULL
        WHERE u.id = ?
        GROUP BY u.id, u.email, u.full_name, u.created_at, u.updated_at, r.name
      `).bind(userId).first();
      
      const transformedUser = {
        ...updatedUser,
        pilot_names: updatedUser?.pilot_names ? updatedUser.pilot_names.split(',') : [],
        pilot_ids: updatedUser?.pilot_ids ? updatedUser.pilot_ids.split(',') : [],
        school_names: updatedUser?.school_names ? updatedUser.school_names.split(',') : [],
        school_ids: updatedUser?.school_ids ? updatedUser.school_ids.split(',') : []
      };
      
      return new Response(JSON.stringify({ 
        message: 'User updated successfully',
        user: transformedUser
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error: any) {
      return new Response(JSON.stringify({ 
        error: 'Failed to update user',
        details: error.message 
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // DELETE /api/users/:id - Delete user
  if (path.match(/^\/api\/users\/[^\/]+$/) && method === 'DELETE') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['admin', 'coordinator']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const userId = path.split('/').pop();
      const { user } = auth;
      
      // Cannot delete yourself
      if (userId === user.id) {
        return new Response(JSON.stringify({ 
          error: 'Cannot delete your own account' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Get user's role
      const userRole = await env["evergreen0-db"].prepare(`
        SELECT r.name
        FROM user_roles ur
        JOIN roles r ON ur.role_id = r.id
        WHERE ur.user_id = ?
      `).bind(userId).first();
      
      // Check permissions
      if (user.roles.includes('coordinator') && !user.roles.includes('admin')) {
        if (userRole && userRole.name === 'admin') {
          return new Response(JSON.stringify({ 
            error: 'Coordinators cannot delete admin users' 
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      // Soft delete user
      await env["evergreen0-db"].prepare(`
        UPDATE users 
        SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).bind(userId).run();
      
      return new Response(JSON.stringify({ 
        message: 'User deleted successfully',
        userId
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error: any) {
      return new Response(JSON.stringify({ 
        error: 'Failed to delete user',
        details: error.message 
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  return null;
}