// backend/src/routes/phase6/pilot.routes.ts - FINAL VERSION
import { verifyAndGetUser } from '../../utils/jwt';

export async function handlePilotRoutes(req: Request, env: any): Promise<Response | null> {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;

  // === AUTHENTICATION ===
  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return new Response(JSON.stringify({ error: 'Authorization header required' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }
  
  const token = authHeader.substring(7);
  const authResult = await verifyAndGetUser(token, env.JWT_SECRET, env['evergreen0-db']);
  
  if (!authResult.success) {
    return new Response(JSON.stringify({ error: authResult.error || 'Authentication failed' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }
  
  const user = authResult.user;
  
  // === AUTHORIZATION CHECK ===
  function requireRole(requiredRoles: string[]): boolean {
    return requiredRoles.some(role => user.roles.includes(role));
  }

  // GET /api/pilots - List all pilots (admin only)
  if (path === '/api/pilots' && method === 'GET') {
    if (!requireRole(['admin'])) {
      return new Response(JSON.stringify({ error: 'Admin access required' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    try {
      // REAL DATABASE QUERY - Updated to match actual table schema
      const pilots = await env['evergreen0-db']
        .prepare(`
          SELECT 
            id, name, description, start_date, end_date, status,
            created_by, created_at, updated_at, deleted_at
          FROM pilots 
          WHERE deleted_at IS NULL
          ORDER BY created_at DESC
        `)
        .all();
      
      return new Response(JSON.stringify({ 
        success: true,
        data: pilots.results,
        count: pilots.results.length,
        message: pilots.results.length > 0 ? 'Pilots retrieved successfully' : 'No pilots found'
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error) {
      console.error('Error fetching pilots:', error);
      return new Response(JSON.stringify({ 
        success: false,
        error: 'Failed to fetch pilots'
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // POST /api/pilots - Create a new pilot (admin only)
  if (path === '/api/pilots' && method === 'POST') {
    if (!requireRole(['admin'])) {
      return new Response(JSON.stringify({ error: 'Admin access required' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    try {
      const body = await req.json();
      
      // Validate required fields
      if (!body.name || !body.start_date || !body.end_date) {
        return new Response(JSON.stringify({ 
          success: false,
          error: 'Missing required fields: name, start_date, end_date'
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Validate date format (YYYY-MM-DD)
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(body.start_date) || !dateRegex.test(body.end_date)) {
        return new Response(JSON.stringify({ 
          success: false,
          error: 'Invalid date format. Use YYYY-MM-DD'
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Validate end date is after start date
      if (new Date(body.end_date) <= new Date(body.start_date)) {
        return new Response(JSON.stringify({ 
          success: false,
          error: 'End date must be after start date'
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Generate ID
      const pilotId = crypto.randomUUID();
      
      // Insert into database - Updated to include created_by
      const result = await env['evergreen0-db']
        .prepare(`
          INSERT INTO pilots (
            id, name, description, start_date, end_date, status,
            created_by, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `)
        .bind(
          pilotId,
          body.name,
          body.description || '',
          body.start_date,
          body.end_date,
          body.status || 'draft',
          user.id  // Set created_by to the current user's ID
        )
        .run();
      
      // Fetch the created pilot
      const createdPilot = await env['evergreen0-db']
        .prepare('SELECT * FROM pilots WHERE id = ?')
        .bind(pilotId)
        .first();
      
      return new Response(JSON.stringify({ 
        success: true,
        data: createdPilot,
        message: 'Pilot created successfully'
      }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error) {
      console.error('Error creating pilot:', error);
      return new Response(JSON.stringify({ 
        success: false,
        error: 'Failed to create pilot'
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // GET /api/pilots/:id - Get specific pilot (admin only)
  if (path.match(/^\/api\/pilots\/[^\/]+$/) && method === 'GET') {
    if (!requireRole(['admin'])) {
      return new Response(JSON.stringify({ error: 'Admin access required' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    const id = path.split('/').pop();
    
    try {
      const pilot = await env['evergreen0-db']
        .prepare(`
          SELECT 
            id, name, description, start_date, end_date, status,
            created_by, created_at, updated_at, deleted_at
          FROM pilots 
          WHERE id = ? AND deleted_at IS NULL
        `)
        .bind(id)
        .first();
      
      if (!pilot) {
        return new Response(JSON.stringify({ 
          success: false,
          error: 'Pilot not found'
        }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      return new Response(JSON.stringify({ 
        success: true,
        data: pilot,
        message: 'Pilot retrieved successfully'
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error) {
      console.error('Error fetching pilot:', error);
      return new Response(JSON.stringify({ 
        success: false,
        error: 'Failed to fetch pilot'
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // PUT /api/pilots/:id - Update pilot (admin only)
  if (path.match(/^\/api\/pilots\/[^\/]+$/) && method === 'PUT') {
    if (!requireRole(['admin'])) {
      return new Response(JSON.stringify({ error: 'Admin access required' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    const id = path.split('/').pop();
    
    try {
      const body = await req.json();
      
      // Check if pilot exists
      const existing = await env['evergreen0-db']
        .prepare('SELECT id FROM pilots WHERE id = ? AND deleted_at IS NULL')
        .bind(id)
        .first();
      
      if (!existing) {
        return new Response(JSON.stringify({ 
          success: false,
          error: 'Pilot not found'
        }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Validate status if provided
      if (body.status && !['draft', 'active', 'closed'].includes(body.status)) {
        return new Response(JSON.stringify({ 
          success: false,
          error: 'Invalid status. Must be: draft, active, or closed'
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Build update query dynamically based on provided fields
      const updates: string[] = [];
      const params: any[] = [];
      
      if (body.name !== undefined) {
        updates.push('name = ?');
        params.push(body.name);
      }
      
      if (body.description !== undefined) {
        updates.push('description = ?');
        params.push(body.description);
      }
      
      if (body.start_date !== undefined) {
        updates.push('start_date = ?');
        params.push(body.start_date);
      }
      
      if (body.end_date !== undefined) {
        updates.push('end_date = ?');
        params.push(body.end_date);
      }
      
      if (body.status !== undefined) {
        updates.push('status = ?');
        params.push(body.status);
      }
      
      // Always update updated_at
      updates.push('updated_at = datetime(\'now\')');
      
      params.push(id); // For WHERE clause
      
      const query = `
        UPDATE pilots 
        SET ${updates.join(', ')}
        WHERE id = ? AND deleted_at IS NULL
      `;
      
      await env['evergreen0-db']
        .prepare(query)
        .bind(...params)
        .run();
      
      // Fetch updated pilot
      const updatedPilot = await env['evergreen0-db']
        .prepare('SELECT * FROM pilots WHERE id = ?')
        .bind(id)
        .first();
      
      return new Response(JSON.stringify({ 
        success: true,
        data: updatedPilot,
        message: 'Pilot updated successfully'
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error) {
      console.error('Error updating pilot:', error);
      return new Response(JSON.stringify({ 
        success: false,
        error: 'Failed to update pilot'
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // DELETE /api/pilots/:id - Soft delete pilot (admin only)
  if (path.match(/^\/api\/pilots\/[^\/]+$/) && method === 'DELETE') {
    if (!requireRole(['admin'])) {
      return new Response(JSON.stringify({ error: 'Admin access required' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    const id = path.split('/').pop();
    
    try {
      // Check if pilot exists
      const existing = await env['evergreen0-db']
        .prepare('SELECT id FROM pilots WHERE id = ? AND deleted_at IS NULL')
        .bind(id)
        .first();
      
      if (!existing) {
        return new Response(JSON.stringify({ 
          success: false,
          error: 'Pilot not found'
        }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Soft delete (set deleted_at)
      await env['evergreen0-db']
        .prepare(`
          UPDATE pilots 
          SET deleted_at = datetime('now'), updated_at = datetime('now')
          WHERE id = ?
        `)
        .bind(id)
        .run();
      
      return new Response(JSON.stringify({ 
        success: true,
        message: 'Pilot deleted successfully'
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error) {
      console.error('Error deleting pilot:', error);
      return new Response(JSON.stringify({ 
        success: false,
        error: 'Failed to delete pilot'
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  return null;
}