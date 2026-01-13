// Create backend/src/routes/phase6/school.routes.ts
import { authenticateAndAuthorize } from '../../utils/auth-helper';

export async function handleSchoolRoutes(req: Request, env: any): Promise<Response | null> {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;

  // GET /api/schools - List schools
  if (path === '/api/schools' && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['admin', 'coordinator']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      const searchParams = url.searchParams;
      const pilotId = searchParams.get('pilot_id');
      
      let query = `
        SELECT 
          s.id,
          s.name,
          s.province,
          s.district,
          s.address,
          s.pilot_id,
          s.created_at,
          s.updated_at,
          p.name as pilot_name
        FROM schools s
        LEFT JOIN pilots p ON s.pilot_id = p.id
        WHERE s.deleted_at IS NULL
      `;
      
      const params: any[] = [];
      
      // Filter by pilot if coordinator
      if (user.roles.includes('coordinator') && !user.roles.includes('admin')) {
        const userPilot = await env['evergreen0-db']
          .prepare('SELECT pilot_id FROM user_pilots WHERE user_id = ?')
          .bind(user.id)
          .first();
        
        if (userPilot) {
          query += ' AND s.pilot_id = ?';
          params.push(userPilot.pilot_id);
        }
      } else if (pilotId) {
        // Admin can filter by pilot
        query += ' AND s.pilot_id = ?';
        params.push(pilotId);
      }
      
      query += ' ORDER BY s.name';
      
      const schools = await env['evergreen0-db']
        .prepare(query)
        .bind(...params)
        .all();
      
      return new Response(JSON.stringify(schools.results), {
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

  // POST /api/schools - Create school
  if (path === '/api/schools' && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['admin', 'coordinator']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      const body = await req.json();
      
      const { name, province, district, address, pilot_id } = body;
      
      if (!name || !pilot_id) {
        return new Response(JSON.stringify({ 
          error: 'Name and pilot_id are required' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check permissions for coordinators
      if (user.roles.includes('coordinator') && !user.roles.includes('admin')) {
        const userPilot = await env['evergreen0-db']
          .prepare('SELECT pilot_id FROM user_pilots WHERE user_id = ?')
          .bind(user.id)
          .first();
        
        if (!userPilot || userPilot.pilot_id !== pilot_id) {
          return new Response(JSON.stringify({ 
            error: 'Coordinator can only create schools for their own pilot' 
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      const schoolId = crypto.randomUUID();
      
      await env['evergreen0-db']
        .prepare(`
          INSERT INTO schools (id, name, province, district, address, pilot_id, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `)
        .bind(schoolId, name, province || null, district || null, address || null, pilot_id)
        .run();
      
      // Get created school
      const school = await env['evergreen0-db']
        .prepare('SELECT * FROM schools WHERE id = ?')
        .bind(schoolId)
        .first();
      
      return new Response(JSON.stringify(school), {
        status: 201,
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