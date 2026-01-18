// backend/src/routes/phase6/photo.routes.ts
import { authenticateAndAuthorize } from '../../utils/auth-helper';
import type { Env } from '../../types';

interface PhotoResult {
  id: string;
  activity_id: string;
  volunteer_id: string;
  r2_key: string;
  caption: string | null;
  display_order: number;
  uploaded_at: string;
  file_type: string | null;
  original_filename: string | null;
  compressed_size: number | null;
  original_size: number | null;
  volunteer_name?: string;
}

interface CountResult {
  count: number;
}

export async function handlePhotoRoutes(req: Request, env: Env): Promise<Response | null> {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;

  // ==================== UPLOAD PHOTO ====================
  // POST /api/activities/:id/photos - Upload photo with compression
  if (path.match(/^\/api\/activities\/[^\/]+\/photos\/?$/) && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['volunteer']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const activityId = path.split('/')[3];
      const { user } = auth;
      
      // Check if activity exists and belongs to volunteer
      const activity = await env["evergreen0-db"].prepare(`
        SELECT * FROM activities 
        WHERE id = ? AND volunteer_id = ? AND deleted_at IS NULL
      `).bind(activityId, user.id).first();
      
      if (!activity) {
        return new Response(JSON.stringify({ error: 'Activity not found or not authorized' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check current photo count (max 10 per activity)
      const photoCountResult = await env["evergreen0-db"].prepare(`
        SELECT COUNT(*) as count FROM activity_photos 
        WHERE activity_id = ? AND deleted_at IS NULL
      `).bind(activityId).first<CountResult>();
      
      const photoCount = photoCountResult?.count || 0;
      
      if (photoCount >= 10) {
        return new Response(JSON.stringify({ 
          error: 'Maximum of 10 photos per activity allowed' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Parse multipart form data
      const formData = await req.formData();
      const file = formData.get('photo') as File | null;
      const caption = formData.get('caption') as string | null;
      
      if (!file) {
        return new Response(JSON.stringify({ error: 'No photo file provided' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
      if (!allowedTypes.includes(file.type)) {
        return new Response(JSON.stringify({ 
          error: 'Invalid file type. Allowed: JPEG, PNG, WebP, GIF' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Validate file size (client should compress, but check anyway)
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        return new Response(JSON.stringify({ 
          error: 'File too large. Maximum size is 10MB' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Generate unique filename
      const timestamp = Date.now();
      const randomString = Math.random().toString(36).substring(2, 10);
      const fileExtension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const fileName = `activity-${activityId}-${timestamp}-${randomString}.${fileExtension}`;
      
      // Convert File to ArrayBuffer
      const arrayBuffer = await file.arrayBuffer();
      
      // Upload to R2
      await env.PHOTOS_BUCKET.put(fileName, arrayBuffer, {
        httpMetadata: {
          contentType: file.type,
        }
      });
      
      // Get next display order
      const maxOrderResult = await env["evergreen0-db"].prepare(`
        SELECT COALESCE(MAX(display_order), 0) as max_order 
        FROM activity_photos 
        WHERE activity_id = ? AND deleted_at IS NULL
      `).bind(activityId).first<{ max_order: number }>();
      
      const maxOrder = maxOrderResult?.max_order || 0;
      
      // Create photo record
      const photoId = crypto.randomUUID();
      await env["evergreen0-db"].prepare(`
        INSERT INTO activity_photos 
        (id, activity_id, volunteer_id, r2_key, caption, display_order, 
         uploaded_at, file_type, original_filename, compressed_size, original_size)
        VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?, ?, ?, ?)
      `).bind(
        photoId, 
        activityId, 
        user.id, 
        fileName, 
        caption || null, 
        maxOrder + 1,
        file.type,
        file.name,
        file.size, // compressed size (same for now, could be different if server compresses)
        file.size  // original size
      ).run();
      
      // Get the created photo
      const photo = await env["evergreen0-db"].prepare(`
        SELECT * FROM activity_photos WHERE id = ?
      `).bind(photoId).first<PhotoResult>();
      
      // Generate public URL
      const publicUrl = `${url.origin}/api/photos/${fileName}`;
      
      return new Response(JSON.stringify({ 
        id: photoId,
        url: publicUrl,
        thumbnailUrl: publicUrl,
        filename: file.name,
        caption: caption || null,
        uploadedAt: photo?.uploaded_at,
        size: file.size,
        displayOrder: maxOrder + 1
      }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error: any) {
      console.error('Photo upload error:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // ==================== GET ACTIVITY PHOTOS ====================
  // GET /api/activities/:id/photos - Get photos for activity
  if (path.match(/^\/api\/activities\/[^\/]+\/photos\/?$/) && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      
      const activityId = path.split('/')[3];
      const { user } = auth;
      
      // Check if activity exists
      const activity = await env["evergreen0-db"].prepare(`
        SELECT * FROM activities 
        WHERE id = ? AND deleted_at IS NULL
      `).bind(activityId).first<{ volunteer_id: string; pilot_id: string }>();
      
      if (!activity) {
        return new Response(JSON.stringify({ error: 'Activity not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Authorization: owner or coordinator/admin
      const isVolunteerOwner = activity.volunteer_id === user.id;
      const isCoordinator = user.roles.includes('coordinator') || user.roles.includes('admin');
      
      if (!isVolunteerOwner && !isCoordinator) {
        return new Response(JSON.stringify({ 
          error: 'Not authorized to view photos for this activity' 
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Get photos ordered by display_order
      const photos = await env["evergreen0-db"].prepare(`
        SELECT ap.*, u.full_name as volunteer_name
        FROM activity_photos ap
        LEFT JOIN users u ON ap.volunteer_id = u.id
        WHERE ap.activity_id = ? AND ap.deleted_at IS NULL
        ORDER BY ap.display_order
      `).bind(activityId).all<PhotoResult>();
      
      const photosList = photos.results || [];
      const photosWithUrls = photosList.map(photo => ({
        id: photo.id,
        activityId: photo.activity_id,
        volunteerId: photo.volunteer_id,
        url: `${url.origin}/api/photos/${photo.r2_key}`,
        thumbnailUrl: `${url.origin}/api/photos/${photo.r2_key}`,
        filename: photo.original_filename || photo.r2_key,
        caption: photo.caption,
        uploadedAt: photo.uploaded_at,
        displayOrder: photo.display_order,
        size: photo.compressed_size || 0,
        volunteerName: photo.volunteer_name
      }));
      
      return new Response(JSON.stringify({ 
        data: photosWithUrls,
        count: photosList.length
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error: any) {
      console.error('Get photos error:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // ==================== DELETE PHOTO ====================
  // DELETE /api/photos/:id - Delete photo
  if (path.match(/^\/api\/photos\/[^\/]+\/?$/) && method === 'DELETE') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['volunteer', 'coordinator', 'admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const photoId = path.split('/').pop()!;
      const { user } = auth;
      
      // Get photo details
      const photo = await env["evergreen0-db"].prepare(`
        SELECT ap.*, a.volunteer_id as activity_volunteer_id
        FROM activity_photos ap
        LEFT JOIN activities a ON ap.activity_id = a.id
        WHERE ap.id = ? AND ap.deleted_at IS NULL
      `).bind(photoId).first<PhotoResult & { activity_volunteer_id: string }>();
      
      if (!photo) {
        return new Response(JSON.stringify({ error: 'Photo not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Authorization: photo uploader, activity owner, or admin
      const isPhotoUploader = photo.volunteer_id === user.id;
      const isActivityOwner = photo.activity_volunteer_id === user.id;
      const isAdmin = user.roles.includes('admin');
      
      if (!isPhotoUploader && !isActivityOwner && !isAdmin) {
        // Coordinator can delete if they manage the pilot
        if (user.roles.includes('coordinator')) {
          const activity = await env["evergreen0-db"].prepare(`
            SELECT pilot_id FROM activities WHERE id = ?
          `).bind(photo.activity_id).first<{ pilot_id: string }>();
          
          if (activity) {
            const userPilot = await env["evergreen0-db"].prepare(`
              SELECT pilot_id FROM user_pilots WHERE user_id = ?
            `).bind(user.id).first<{ pilot_id: string }>();
            
            if (!userPilot || userPilot.pilot_id !== activity.pilot_id) {
              return new Response(JSON.stringify({ 
                error: 'Not authorized to delete this photo' 
              }), {
                status: 403,
                headers: { 'Content-Type': 'application/json' }
              });
            }
          }
        } else {
          return new Response(JSON.stringify({ 
            error: 'Not authorized to delete this photo' 
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      // Soft delete photo record
      await env["evergreen0-db"].prepare(`
        UPDATE activity_photos 
        SET deleted_at = CURRENT_TIMESTAMP 
        WHERE id = ?
      `).bind(photoId).run();
      
      // Delete from R2 storage
      await env.PHOTOS_BUCKET.delete(photo.r2_key);
      
      return new Response(JSON.stringify({ 
        success: true,
        message: 'Photo deleted successfully'
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error: any) {
      console.error('Delete photo error:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // ==================== SERVE PHOTOS ====================
  // GET /api/photos/:filename - Serve photo from R2
  if (path.startsWith('/api/photos/') && method === 'GET') {
    try {
      const fileName = path.replace('/api/photos/', '');
      
      // Security check
      if (fileName.includes('..') || fileName.includes('//') || fileName.trim() === '') {
        return new Response('Invalid file path', { status: 400 });
      }
      
      const object = await env.PHOTOS_BUCKET.get(fileName);
      
      if (!object) {
        return new Response('Photo not found', { status: 404 });
      }
      
      const headers = new Headers();
      if (object.httpMetadata?.contentType) {
        headers.set('Content-Type', object.httpMetadata.contentType);
      } else {
        headers.set('Content-Type', 'image/jpeg');
      }
      headers.set('Cache-Control', 'public, max-age=31536000'); // 1 year cache
      
      return new Response(object.body, { headers });
    } catch (error: any) {
      console.error('Serve photo error:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  return null;
}