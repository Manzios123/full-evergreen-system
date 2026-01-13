// backend/src/approvals/approval.routes.ts
import { authenticateAndAuthorize } from '../utils/auth-helper';
import type { Env } from '../index';

// Define request body types
interface ApproveRequestBody {
  notes?: string;
}

interface RequestEditRequestBody {
  editNotes: string;
}

interface RejectRequestBody {
  rejectionReason: string;
}

// Type-safe database result helper
interface CountResult {
  count: number;
}

export async function handleApprovalRoutes(req: Request, env: Env): Promise<Response | null> {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;

  // POST /api/activities/:id/submit - Volunteer submits activity for approval
  if (path.match(/^\/api\/activities\/[^\/]+\/submit$/) && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['volunteer']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const activityId = path.split('/')[3];
      const { user } = auth;
      
      // Get activity to check ownership
      const activity = await env["evergreen0-db"].prepare(`
        SELECT * FROM activities 
        WHERE id = ? AND deleted_at IS NULL
      `).bind(activityId).first<{volunteer_id: string; status: string}>();
      
      if (!activity) {
        return new Response(JSON.stringify({ error: 'Activity not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check if volunteer owns this activity
      if (activity.volunteer_id !== user.id) {
        return new Response(JSON.stringify({ error: 'Not authorized to submit this activity' }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check current status
      if (activity.status !== 'draft') {
        return new Response(JSON.stringify({ 
          error: `Activity cannot be submitted from ${activity.status} status` 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Update activity status to pending
      const result = await env["evergreen0-db"].prepare(`
        UPDATE activities 
        SET status = 'pending', updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).bind(activityId).run();
      
      if (result.success) {
        // Create approval audit trail
        await env["evergreen0-db"].prepare(`
          INSERT INTO activity_approvals (id, activity_id, action, performed_by, performed_at, notes)
          VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, ?)
        `).bind(
          crypto.randomUUID(),
          activityId,
          'submit',
          user.id,
          'Volunteer submitted activity for approval'
        ).run();
        
        return new Response(JSON.stringify({ 
          message: 'Activity submitted for approval',
          activityId,
          newStatus: 'pending'
        }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      } else {
        return new Response(JSON.stringify({ error: 'Failed to submit activity' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    } catch (error: any) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // POST /api/approvals/:id/approve - Coordinator approves activity
  if (path.match(/^\/api\/approvals\/[^\/]+\/approve$/) && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['coordinator', 'admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const approvalId = path.split('/')[3];
      const { user } = auth;
      
      // Parse and type the request body
      const body = await req.json() as ApproveRequestBody;
      const { notes } = body;
      
      // Get activity to check current status
      const activity = await env["evergreen0-db"].prepare(`
        SELECT a.*, p.name as pilot_name 
        FROM activities a
        LEFT JOIN pilots p ON a.pilot_id = p.id
        WHERE a.id = ? AND a.deleted_at IS NULL
      `).bind(approvalId).first<{pilot_id: string; status: string}>();
      
      if (!activity) {
        return new Response(JSON.stringify({ error: 'Activity not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check if user can approve (coordinator for their pilot, admin for any)
      if (user.roles.includes('coordinator')) {
        // Coordinator can only approve activities in their pilot
        const userPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first<{pilot_id: string}>();
        
        if (!userPilot || userPilot.pilot_id !== activity.pilot_id) {
          return new Response(JSON.stringify({ 
            error: 'Not authorized to approve activities in this pilot' 
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      // Validate status transition
      const validStatuses = ['pending', 'in_edit'];
      if (!validStatuses.includes(activity.status)) {
        return new Response(JSON.stringify({ 
          error: `Activity cannot be approved from ${activity.status} status` 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Update activity status to approved
      const result = await env["evergreen0-db"].prepare(`
        UPDATE activities 
        SET status = 'approved', 
            updated_at = CURRENT_TIMESTAMP,
            coordinator_feedback = COALESCE(?, coordinator_feedback)
        WHERE id = ?
      `).bind(notes || null, approvalId).run();
      
      if (result.success) {
        // Create approval audit trail
        await env["evergreen0-db"].prepare(`
          INSERT INTO activity_approvals (id, activity_id, action, performed_by, performed_at, notes)
          VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, ?)
        `).bind(
          crypto.randomUUID(),
          approvalId,
          'approve',
          user.id,
          notes || 'Activity approved'
        ).run();
        
        return new Response(JSON.stringify({ 
          message: 'Activity approved',
          activityId: approvalId,
          newStatus: 'approved'
        }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      } else {
        return new Response(JSON.stringify({ error: 'Failed to approve activity' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    } catch (error: any) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // POST /api/approvals/:id/request-edit - Coordinator requests edits
  if (path.match(/^\/api\/approvals\/[^\/]+\/request-edit$/) && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['coordinator', 'admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const activityId = path.split('/')[3];
      const { user } = auth;
      
      // Parse and type the request body
      const body = await req.json() as RequestEditRequestBody;
      const { editNotes } = body;
      
      if (!editNotes) {
        return new Response(JSON.stringify({ error: 'Edit notes are required' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Get activity
      const activity = await env["evergreen0-db"].prepare(`
        SELECT * FROM activities WHERE id = ? AND deleted_at IS NULL
      `).bind(activityId).first<{pilot_id: string; status: string}>();
      
      if (!activity) {
        return new Response(JSON.stringify({ error: 'Activity not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check authorization (coordinator for their pilot, admin for any)
      if (user.roles.includes('coordinator')) {
        const userPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first<{pilot_id: string}>();
        
        if (!userPilot || userPilot.pilot_id !== activity.pilot_id) {
          return new Response(JSON.stringify({ 
            error: 'Not authorized to manage activities in this pilot' 
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      // Only pending activities can be requested for edit
      if (activity.status !== 'pending') {
        return new Response(JSON.stringify({ 
          error: `Only pending activities can be requested for edits. Current status: ${activity.status}` 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Update activity status to in_edit
      const result = await env["evergreen0-db"].prepare(`
        UPDATE activities 
        SET status = 'in_edit', 
            updated_at = CURRENT_TIMESTAMP,
            coordinator_feedback = ?
        WHERE id = ?
      `).bind(editNotes, activityId).run();
      
      if (result.success) {
        // Create approval audit trail
        await env["evergreen0-db"].prepare(`
          INSERT INTO activity_approvals (id, activity_id, action, performed_by, performed_at, notes)
          VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, ?)
        `).bind(
          crypto.randomUUID(),
          activityId,
          'request_edit',
          user.id,
          editNotes
        ).run();
        
        return new Response(JSON.stringify({ 
          message: 'Edit requested for activity',
          activityId,
          newStatus: 'in_edit',
          editNotes
        }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      } else {
        return new Response(JSON.stringify({ error: 'Failed to request edits' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    } catch (error: any) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // POST /api/approvals/:id/reject - Coordinator rejects activity
  if (path.match(/^\/api\/approvals\/[^\/]+\/reject$/) && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['coordinator', 'admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const activityId = path.split('/')[3];
      const { user } = auth;
      
      // Parse and type the request body
      const body = await req.json() as RejectRequestBody;
      const { rejectionReason } = body;
      
      if (!rejectionReason) {
        return new Response(JSON.stringify({ error: 'Rejection reason is required' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Get activity
      const activity = await env["evergreen0-db"].prepare(`
        SELECT * FROM activities WHERE id = ? AND deleted_at IS NULL
      `).bind(activityId).first<{pilot_id: string; status: string}>();
      
      if (!activity) {
        return new Response(JSON.stringify({ error: 'Activity not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check authorization (coordinator for their pilot, admin for any)
      if (user.roles.includes('coordinator')) {
        const userPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first<{pilot_id: string}>();
        
        if (!userPilot || userPilot.pilot_id !== activity.pilot_id) {
          return new Response(JSON.stringify({ 
            error: 'Not authorized to manage activities in this pilot' 
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      // Only pending activities can be rejected
      if (activity.status !== 'pending') {
        return new Response(JSON.stringify({ 
          error: `Only pending activities can be rejected. Current status: ${activity.status}` 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Update activity status to rejected
      const result = await env["evergreen0-db"].prepare(`
        UPDATE activities 
        SET status = 'rejected', 
            updated_at = CURRENT_TIMESTAMP,
            coordinator_feedback = ?
        WHERE id = ?
      `).bind(rejectionReason, activityId).run();
      
      if (result.success) {
        // Create approval audit trail
        await env["evergreen0-db"].prepare(`
          INSERT INTO activity_approvals (id, activity_id, action, performed_by, performed_at, notes)
          VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, ?)
        `).bind(
          crypto.randomUUID(),
          activityId,
          'reject',
          user.id,
          rejectionReason
        ).run();
        
        return new Response(JSON.stringify({ 
          message: 'Activity rejected',
          activityId,
          newStatus: 'rejected',
          rejectionReason
        }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      } else {
        return new Response(JSON.stringify({ error: 'Failed to reject activity' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    } catch (error: any) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  return null;
}