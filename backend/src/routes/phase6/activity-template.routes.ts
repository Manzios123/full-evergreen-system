import { authenticateAndAuthorize } from '../../utils/auth-helper';

export async function handleActivityTemplateRoutes(req: Request, env: any): Promise<Response | null> {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;

  // GET /api/activity-templates - List all activity templates (read-only for all authenticated users)
  if (path === '/api/activity-templates' && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      
      const templates = await env['evergreen0-db']
        .prepare(`
          SELECT 
            at.id, 
            at.name, 
            at.purpose,
            at.duration_minutes,
            at.materials_needed,
            at.facilitator_notes,
            at.created_at,
            GROUP_CONCAT(ec.name) as component_names,
            GROUP_CONCAT(atc.component_id) as component_ids
          FROM activity_templates at
          LEFT JOIN activity_template_components atc ON at.id = atc.activity_template_id
          LEFT JOIN evergreen_components ec ON atc.component_id = ec.id
          WHERE at.deleted_at IS NULL
          GROUP BY at.id, at.name, at.purpose, at.duration_minutes, 
                   at.materials_needed, at.facilitator_notes, at.created_at
          ORDER BY at.name
        `)
        .all();
      
      // Transform grouped results
      const transformedTemplates = templates.results.map(template => ({
        id: template.id,
        name: template.name,
        purpose: template.purpose,
        duration_minutes: template.duration_minutes,
        materials_needed: template.materials_needed,
        facilitator_notes: template.facilitator_notes,
        created_at: template.created_at,
        components: template.component_ids ? 
          template.component_ids.split(',').map((id: string, index: number) => ({
            id,
            name: template.component_names.split(',')[index]
          })) : []
      }));
      
      return new Response(JSON.stringify(transformedTemplates), {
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

  // GET /api/activity-templates/:id - Get specific template (read-only for all authenticated users)
  if (path.match(/^\/api\/activity-templates\/[^\/]+$/) && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      
      const id = path.split('/').pop();
      
      const template = await env['evergreen0-db']
        .prepare(`
          SELECT 
            at.id, 
            at.name, 
            at.purpose,
            at.duration_minutes,
            at.materials_needed,
            at.facilitator_notes,
            at.created_at,
            ec.id as component_id,
            ec.name as component_name,
            ec.description as component_description
          FROM activity_templates at
          LEFT JOIN activity_template_components atc ON at.id = atc.activity_template_id
          LEFT JOIN evergreen_components ec ON atc.component_id = ec.id
          WHERE at.id = ? AND at.deleted_at IS NULL
        `)
        .bind(id)
        .all();
      
      if (template.results.length === 0) {
        return new Response(JSON.stringify({ error: 'Template not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Group components
      const components = template.results
        .filter(row => row.component_id)
        .map(row => ({
          id: row.component_id,
          name: row.component_name,
          description: row.component_description
        }));
      
      const response = {
        id: template.results[0].id,
        name: template.results[0].name,
        purpose: template.results[0].purpose,
        duration_minutes: template.results[0].duration_minutes,
        materials_needed: template.results[0].materials_needed,
        facilitator_notes: template.results[0].facilitator_notes,
        created_at: template.results[0].created_at,
        components
      };
      
      return new Response(JSON.stringify(response), {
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