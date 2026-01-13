// backend/src/routes/phase6/photo.routes.ts
import { authenticateAndAuthorize } from '../../utils/auth-helper';
import type { Env } from '../../types';

interface RegisterPhotoRequestBody {
  fileName: string;
  caption?: string;
}

interface CountResult {
  count: number;
}

interface MaxOrderResult {
  max_order: number;
}

interface PhotoResult {
  activity_title: any;
  id: string;
  activity_id: string;
  volunteer_id: string;
  r2_key: string;
  caption: string | null;
  display_order: number;
  uploaded_at: string;
  status: string;
  metadata: string | null;
  thumbnail_key: string | null;
  file_type: string | null;
  original_filename: string | null;
  processed_at: string | null;
  volunteer_name?: string;
}

interface ActivityPhotoResult extends PhotoResult {
  activity_volunteer_id: string;
  pilot_id: string;
}

interface UploadSessionResult {
  id: string;
  file_id: string;
  user_id: string;
  activity_id: string;
  r2_key: string;
  filename: string;
  file_type: string;
  total_size: number;
  total_chunks: number;
  uploaded_chunks: string;
  status: string;
  created_at: string;
  completed_at: string | null;
}

export async function handlePhotoRoutes(req: Request, env: Env): Promise<Response | null> {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;

  // ==================== STANDARD PHOTO ENDPOINTS ====================

  // POST /api/activities/:id/photos - Upload photo via multipart form
  if (path.match(/^\/api\/activities\/[^\/]+\/photos$/) && method === 'POST') {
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
      const description = formData.get('description') as string | null;
      
      if (!file) {
        return new Response(JSON.stringify({ error: 'No photo file provided' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Generate unique filename
      const timestamp = Date.now();
      const randomString = Math.random().toString(36).substring(2, 15);
      const fileExtension = file.name.split('.').pop() || 'jpg';
      const fileName = `activity-${activityId}-${timestamp}-${randomString}.${fileExtension}`;
      
      // Convert File to ArrayBuffer for R2
      const arrayBuffer = await file.arrayBuffer();
      
      // Upload to R2
      await env.PHOTOS_BUCKET.put(fileName, arrayBuffer, {
        httpMetadata: {
          contentType: file.type || 'image/jpeg',
        }
      });
      
      // Get next display order
      const maxOrderResult = await env["evergreen0-db"].prepare(`
        SELECT COALESCE(MAX(display_order), 0) as max_order 
        FROM activity_photos 
        WHERE activity_id = ? AND deleted_at IS NULL
      `).bind(activityId).first<MaxOrderResult>();
      
      const maxOrder = maxOrderResult?.max_order || 0;
      
      // Create photo record
      const photoId = crypto.randomUUID();
      await env["evergreen0-db"].prepare(`
        INSERT INTO activity_photos 
        (id, activity_id, volunteer_id, r2_key, caption, display_order, 
         uploaded_at, status, file_type, original_filename)
        VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, 'pending', ?, ?)
      `).bind(
        photoId, 
        activityId, 
        user.id, 
        fileName, 
        description || caption || null, 
        maxOrder + 1,
        file.type || 'image/jpeg',
        file.name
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
        thumbnailUrl: publicUrl, // Same as main URL for now
        filename: file.name,
        description: description || caption || null,
        status: 'pending',
        uploadedAt: photo?.uploaded_at,
        size: file.size,
        metadata: photo?.metadata ? JSON.parse(photo.metadata) : null
      }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error: any) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // GET /api/activities/:id/photos - Get photos for activity
  if (path.match(/^\/api\/activities\/[^\/]+\/photos$/) && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      
      const activityId = path.split('/')[3];
      const { user } = auth;
      
      // Check if activity exists
      const activity = await env["evergreen0-db"].prepare(`
        SELECT * FROM activities 
        WHERE id = ? AND deleted_at IS NULL
      `).bind(activityId).first<{volunteer_id: string; pilot_id: string}>();
      
      if (!activity) {
        return new Response(JSON.stringify({ error: 'Activity not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Authorization checks
      const isVolunteerOwner = activity.volunteer_id === user.id;
      const isCoordinator = user.roles.includes('coordinator') || user.roles.includes('admin');
      
      if (!isVolunteerOwner && !isCoordinator) {
        // Check if user is coordinator for this pilot
        if (user.roles.includes('coordinator')) {
          const userPilot = await env["evergreen0-db"].prepare(`
            SELECT pilot_id FROM user_pilots WHERE user_id = ?
          `).bind(user.id).first<{pilot_id: string}>();
          
          if (!userPilot || userPilot.pilot_id !== activity.pilot_id) {
            return new Response(JSON.stringify({ 
              error: 'Not authorized to view photos for this activity' 
            }), {
              status: 403,
              headers: { 'Content-Type': 'application/json' }
            });
          }
        } else {
          return new Response(JSON.stringify({ 
            error: 'Not authorized to view photos for this activity' 
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      // Get query parameters
      const status = url.searchParams.get('status');
      const limit = parseInt(url.searchParams.get('limit') || '50');
      const offset = parseInt(url.searchParams.get('offset') || '0');
      
      // Build query
      let query = `
        SELECT ap.*, u.full_name as volunteer_name
        FROM activity_photos ap
        LEFT JOIN users u ON ap.volunteer_id = u.id
        WHERE ap.activity_id = ? AND ap.deleted_at IS NULL
      `;
      
      const params: any[] = [activityId];
      
      if (status && status !== 'all') {
        query += ` AND ap.status = ?`;
        params.push(status);
      }
      
      query += ` ORDER BY ap.display_order LIMIT ? OFFSET ?`;
      params.push(limit, offset);
      
      // Get photos
      const photos = await env["evergreen0-db"].prepare(query).bind(...params).all<PhotoResult>();
      
      // Add public URLs
      const photosList = photos.results || [];
      const photosWithUrls = photosList.map(photo => ({
        id: photo.id,
        activityId: photo.activity_id,
        volunteerId: photo.volunteer_id,
        url: `${url.origin}/api/photos/${photo.r2_key}`,
        thumbnailUrl: photo.thumbnail_key 
          ? `${url.origin}/api/photos/${photo.thumbnail_key}`
          : `${url.origin}/api/photos/${photo.r2_key}`,
        filename: photo.original_filename || photo.r2_key,
        description: photo.caption,
        status: photo.status || 'pending',
        uploadedAt: photo.uploaded_at,
        metadata: photo.metadata ? JSON.parse(photo.metadata) : null,
        size: 0, // Would need to get from R2 metadata
        volunteerName: photo.volunteer_name
      }));
      
      // Get total count
      const countQuery = `
        SELECT COUNT(*) as count FROM activity_photos 
        WHERE activity_id = ? AND deleted_at IS NULL
        ${status && status !== 'all' ? 'AND status = ?' : ''}
      `;
      
      const countParams = status && status !== 'all' ? [activityId, status] : [activityId];
      const countResult = await env["evergreen0-db"].prepare(countQuery).bind(...countParams).first<CountResult>();
      
      return new Response(JSON.stringify({ 
        data: photosWithUrls,
        count: countResult?.count || 0,
        hasMore: photosWithUrls.length >= limit
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error: any) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // DELETE /api/photos/:id - Delete photo
  if (path.match(/^\/api\/photos\/[^\/]+$/) && method === 'DELETE') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['volunteer', 'coordinator', 'admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const photoId = path.split('/').pop()!;
      const { user } = auth;
      
      // Get photo details
      const photo = await env["evergreen0-db"].prepare(`
        SELECT ap.*, a.volunteer_id as activity_volunteer_id, a.pilot_id
        FROM activity_photos ap
        LEFT JOIN activities a ON ap.activity_id = a.id
        WHERE ap.id = ? AND ap.deleted_at IS NULL
      `).bind(photoId).first<ActivityPhotoResult>();
      
      if (!photo) {
        return new Response(JSON.stringify({ error: 'Photo not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Authorization checks
      const isPhotoUploader = photo.volunteer_id === user.id;
      const isActivityOwner = photo.activity_volunteer_id === user.id;
      const isAdmin = user.roles.includes('admin');
      const isCoordinator = user.roles.includes('coordinator');
      
      if (!isPhotoUploader && !isActivityOwner && !isAdmin) {
        if (isCoordinator) {
          // Check if coordinator has access to this pilot
          const userPilot = await env["evergreen0-db"].prepare(`
            SELECT pilot_id FROM user_pilots WHERE user_id = ?
          `).bind(user.id).first<{pilot_id: string}>();
          
          if (!userPilot || userPilot.pilot_id !== photo.pilot_id) {
            return new Response(JSON.stringify({ 
              error: 'Not authorized to delete this photo' 
            }), {
              status: 403,
              headers: { 'Content-Type': 'application/json' }
            });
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
      if (photo.thumbnail_key) {
        await env.PHOTOS_BUCKET.delete(photo.thumbnail_key);
      }
      
      return new Response(JSON.stringify({ 
        success: true,
        message: 'Photo deleted successfully'
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error: any) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // GET /api/photos/:filename - Serve photo directly from R2
  if (path.startsWith('/api/photos/') && method === 'GET') {
    try {
      const fileName = path.replace('/api/photos/', '');
      
      // Security check
      if (fileName.includes('..') || fileName.includes('//')) {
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
      headers.set('Cache-Control', 'public, max-age=31536000');
      
      return new Response(object.body, { headers });
    } catch (error: any) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // ==================== PRESIGNED URL UPLOAD ====================

  // POST /api/photos/upload/url - Get presigned URL for direct R2 upload
  if (path === '/api/photos/upload/url' && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['volunteer']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { filename, contentType, activityId, description, tags } = await req.json();
      const { user } = auth;
      
      // Validate activity exists and belongs to volunteer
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
      
      // Generate unique filename
      const photoId = crypto.randomUUID();
      const timestamp = Date.now();
      const fileExtension = filename.split('.').pop() || 'jpg';
      const r2Key = `direct/${activityId}/${timestamp}_${photoId}.${fileExtension}`;
      
      // Create photo record first (pending status)
      await env["evergreen0-db"].prepare(`
        INSERT INTO activity_photos 
        (id, activity_id, volunteer_id, r2_key, caption, display_order, 
         uploaded_at, status, file_type, original_filename)
        VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, 'pending', ?, ?)
      `).bind(
        photoId,
        activityId,
        user.id,
        r2Key,
        description || null,
        1,
        contentType || 'image/jpeg',
        filename
      ).run();
      
      // Generate presigned upload URL (if your R2 supports it)
      // Note: Cloudflare R2's createPresignedUploadUrl might not be available in Workers
      // Using PUT with custom headers as an alternative
      
      const uploadUrl = `${url.origin}/api/photos/upload/direct/${photoId}`;
      
      return new Response(JSON.stringify({
        url: uploadUrl,
        fields: {
          'Content-Type': contentType || 'image/jpeg',
          'X-File-Id': photoId,
        },
        fileId: photoId,
        uploadUrl: uploadUrl
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // PUT /api/photos/upload/direct/:photoId - Direct upload endpoint
  if (path.match(/^\/api\/photos\/upload\/direct\/[^\/]+$/) && method === 'PUT') {
    try {
      const photoId = path.split('/').pop()!;
      
      // Get photo record
      const photo = await env["evergreen0-db"].prepare(`
        SELECT * FROM activity_photos 
        WHERE id = ? AND deleted_at IS NULL
      `).bind(photoId).first<PhotoResult>();
      
      if (!photo) {
        return new Response(JSON.stringify({ error: 'Photo record not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Upload file to R2
      const arrayBuffer = await req.arrayBuffer();
      await env.PHOTOS_BUCKET.put(photo.r2_key, arrayBuffer, {
        httpMetadata: {
          contentType: req.headers.get('Content-Type') || 'image/jpeg',
        }
      });
      
      // Update photo status
      await env["evergreen0-db"].prepare(`
        UPDATE activity_photos 
        SET status = 'completed', processed_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).bind(photoId).run();
      
      return new Response(JSON.stringify({
        success: true,
        fileId: photoId,
        url: `${url.origin}/api/photos/${photo.r2_key}`
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // ==================== CHUNKED UPLOAD ENDPOINTS ====================

  // POST /api/upload/chunked - Initiate chunked upload
  if (path === '/api/upload/chunked' && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['volunteer']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { filename, totalSize, totalChunks, activityId, fileType } = await req.json();
      const { user } = auth;
      
      // Validate activity exists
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
      
      // Generate IDs and R2 key
      const fileId = crypto.randomUUID();
      const sessionId = `chunk_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const timestamp = Date.now();
      const fileExtension = filename.split('.').pop() || 'jpg';
      const r2Key = `chunked/${activityId}/${timestamp}_${fileId}.${fileExtension}`;
      
      // Create upload session
      await env["evergreen0-db"].prepare(`
        INSERT INTO upload_sessions 
        (id, file_id, user_id, activity_id, r2_key, filename, file_type, 
         total_size, total_chunks, uploaded_chunks, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'uploading')
      `).bind(
        sessionId,
        fileId,
        user.id,
        activityId,
        r2Key,
        filename,
        fileType || 'application/octet-stream',
        totalSize,
        totalChunks,
        JSON.stringify([])
      ).run();
      
      return new Response(JSON.stringify({
        sessionId,
        fileId,
        chunkSize: 5 * 1024 * 1024, // 5MB chunks
        uploadUrl: `${url.origin}/api/upload/chunked/${sessionId}`
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // PATCH /api/upload/chunked/:sessionId - Upload a chunk
  if (path.match(/^\/api\/upload\/chunked\/[^\/]+$/) && method === 'PATCH') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['volunteer']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const sessionId = path.split('/')[3];
      const { user } = auth;
      
      // Get session
      const session = await env["evergreen0-db"].prepare(`
        SELECT * FROM upload_sessions 
        WHERE id = ? AND user_id = ?
      `).bind(sessionId, user.id).first<UploadSessionResult>();
      
      if (!session) {
        return new Response(JSON.stringify({ error: 'Upload session not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Parse form data
      const formData = await req.formData();
      const chunkNumber = formData.get('chunkNumber') as string;
      const file = formData.get('file') as File;
      
      if (!chunkNumber || !file) {
        return new Response(JSON.stringify({ error: 'Missing chunk data' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Upload chunk to R2
      const chunkKey = `${session.r2_key}.part${chunkNumber}`;
      const arrayBuffer = await file.arrayBuffer();
      await env.PHOTOS_BUCKET.put(chunkKey, arrayBuffer);
      
      // Update uploaded chunks
      const uploadedChunks = JSON.parse(session.uploaded_chunks || '[]');
      uploadedChunks.push(parseInt(chunkNumber));
      
      await env["evergreen0-db"].prepare(`
        UPDATE upload_sessions 
        SET uploaded_chunks = ?
        WHERE id = ?
      `).bind(JSON.stringify(uploadedChunks), sessionId).run();
      
      return new Response(JSON.stringify({
        success: true,
        chunkNumber: parseInt(chunkNumber),
        uploadedChunks
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // POST /api/upload/chunked/:sessionId/complete - Complete chunked upload
  if (path.match(/^\/api\/upload\/chunked\/[^\/]+\/complete$/) && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['volunteer']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const sessionId = path.split('/')[3];
      const { user } = auth;
      
      // Get session
      const session = await env["evergreen0-db"].prepare(`
        SELECT * FROM upload_sessions 
        WHERE id = ? AND user_id = ?
      `).bind(sessionId, user.id).first<UploadSessionResult>();
      
      if (!session) {
        return new Response(JSON.stringify({ error: 'Upload session not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Create photo record
      const photoId = crypto.randomUUID();
      await env["evergreen0-db"].prepare(`
        INSERT INTO activity_photos 
        (id, activity_id, volunteer_id, r2_key, caption, display_order, 
         uploaded_at, status, file_type, original_filename)
        VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, 'completed', ?, ?)
      `).bind(
        photoId,
        session.activity_id,
        user.id,
        session.r2_key,
        null,
        1,
        session.file_type,
        session.filename
      ).run();
      
      // Update session status
      await env["evergreen0-db"].prepare(`
        UPDATE upload_sessions 
        SET status = 'completed', completed_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).bind(sessionId).run();
      
      // Get the created photo
      const photo = await env["evergreen0-db"].prepare(`
        SELECT * FROM activity_photos WHERE id = ?
      `).bind(photoId).first<PhotoResult>();
      
      return new Response(JSON.stringify({
        success: true,
        fileId: photoId,
        photo: {
          id: photoId,
          url: `${url.origin}/api/photos/${session.r2_key}`,
          thumbnailUrl: `${url.origin}/api/photos/${session.r2_key}`,
          filename: session.filename,
          status: 'completed',
          uploadedAt: photo?.uploaded_at
        }
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // ==================== OTHER ENDPOINTS ====================

  // GET /api/upload/config - Get upload configuration
  if (path === '/api/photos/upload/config' && method === 'GET') {
    return new Response(JSON.stringify({
      maxSize: 50 * 1024 * 1024, // 50MB
      allowedTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/heic'],
      maxFiles: 10,
      chunkSize: 5 * 1024 * 1024, // 5MB chunks
      parallelUploads: 3,
      maxRetries: 3
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // POST /api/photos/:id/review - Review photo (approve/reject)
  if (path.match(/^\/api\/photos\/[^\/]+\/review$/) && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['coordinator', 'admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const photoId = path.split('/')[3];
      const { action, rejectionReason } = await req.json();
      const { user } = auth;
      
      if (!['approve', 'reject'].includes(action)) {
        return new Response(JSON.stringify({ error: 'Invalid action' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Get photo
      const photo = await env["evergreen0-db"].prepare(`
        SELECT ap.*, a.pilot_id
        FROM activity_photos ap
        LEFT JOIN activities a ON ap.activity_id = a.id
        WHERE ap.id = ? AND ap.deleted_at IS NULL
      `).bind(photoId).first<{pilot_id: string}>();
      
      if (!photo) {
        return new Response(JSON.stringify({ error: 'Photo not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check if coordinator has access to this pilot
      if (user.roles.includes('coordinator')) {
        const userPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first<{pilot_id: string}>();
        
        if (!userPilot || userPilot.pilot_id !== photo.pilot_id) {
          return new Response(JSON.stringify({ 
            error: 'Not authorized to review this photo' 
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      // Update photo status
      await env["evergreen0-db"].prepare(`
        UPDATE activity_photos 
        SET status = ?, processed_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).bind(action === 'approve' ? 'approved' : 'rejected', photoId).run();
      
      return new Response(JSON.stringify({
        success: true,
        photoId,
        status: action === 'approve' ? 'approved' : 'rejected'
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // POST /api/photos/process-exif - Process EXIF data
  if (path === '/api/photos/process-exif' && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { photoId, exifData } = await req.json();
      const { user } = auth;
      
      // Get photo
      const photo = await env["evergreen0-db"].prepare(`
        SELECT * FROM activity_photos 
        WHERE id = ? AND deleted_at IS NULL
      `).bind(photoId).first<{volunteer_id: string}>();
      
      if (!photo) {
        return new Response(JSON.stringify({ error: 'Photo not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check ownership
      if (photo.volunteer_id !== user.id && !user.roles.includes('admin')) {
        return new Response(JSON.stringify({ 
          error: 'Not authorized to update this photo' 
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Update EXIF metadata
      await env["evergreen0-db"].prepare(`
        UPDATE activity_photos 
        SET metadata = ?, processed_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).bind(JSON.stringify(exifData), photoId).run();
      
      return new Response(JSON.stringify({
        success: true,
        photoId,
        exifData
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // GET /api/photos - Get all photos with filters
  if (path === '/api/photos' && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      const status = url.searchParams.get('status');
      const volunteerId = url.searchParams.get('volunteerId');
      const limit = parseInt(url.searchParams.get('limit') || '50');
      const offset = parseInt(url.searchParams.get('offset') || '0');
      
      // Build query based on user role
      let query = `
        SELECT ap.*, u.full_name as volunteer_name, a.title as activity_title
        FROM activity_photos ap
        LEFT JOIN users u ON ap.volunteer_id = u.id
        LEFT JOIN activities a ON ap.activity_id = a.id
        WHERE ap.deleted_at IS NULL
      `;
      
      const params: any[] = [];
      
      if (status && status !== 'all') {
        query += ` AND ap.status = ?`;
        params.push(status);
      }
      
      if (volunteerId) {
        query += ` AND ap.volunteer_id = ?`;
        params.push(volunteerId);
      }
      
      // Filter by coordinator access if needed
      if (user.roles.includes('coordinator') && !user.roles.includes('admin')) {
        const userPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first<{pilot_id: string}>();
        
        if (userPilot) {
          query += ` AND a.pilot_id = ?`;
          params.push(userPilot.pilot_id);
        } else {
          query += ` AND 1=0`; // No access if no pilot assigned
        }
      }
      
      query += ` ORDER BY ap.uploaded_at DESC LIMIT ? OFFSET ?`;
      params.push(limit, offset);
      
      const photos = await env["evergreen0-db"].prepare(query).bind(...params).all<PhotoResult>();
      const photosList = photos.results || [];
      
      const formattedPhotos = photosList.map(photo => ({
        id: photo.id,
        activityId: photo.activity_id,
        volunteerId: photo.volunteer_id,
        url: `${url.origin}/api/photos/${photo.r2_key}`,
        thumbnailUrl: photo.thumbnail_key 
          ? `${url.origin}/api/photos/${photo.thumbnail_key}`
          : `${url.origin}/api/photos/${photo.r2_key}`,
        filename: photo.original_filename || photo.r2_key,
        description: photo.caption,
        status: photo.status || 'pending',
        uploadedAt: photo.uploaded_at,
        metadata: photo.metadata ? JSON.parse(photo.metadata) : null,
        volunteerName: photo.volunteer_name,
        activityTitle: photo.activity_title
      }));
      
      return new Response(JSON.stringify({
        data: formattedPhotos,
        count: photosList.length,
        hasMore: photosList.length >= limit
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  return null;
}