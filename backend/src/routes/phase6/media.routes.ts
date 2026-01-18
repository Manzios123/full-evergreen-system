// backend/src/routes/phase6/media.routes.ts - FIXED VERSION
import { authenticateAndAuthorize } from '../../utils/auth-helper';
import type { Env } from '../../types';

interface MediaResult {
  id: string;
  activity_id: string;
  volunteer_id: string;
  r2_key: string;
  caption: string | null;
  display_order: number;
  media_type: 'photo' | 'video' | 'document';
  file_type: string | null;
  original_filename: string | null;
  original_size: number | null;
  compressed_size: number | null;
  duration_seconds: number | null;
  thumbnail_key: string | null;
  compression_profile: string | null;
  status: string;
  uploaded_at: string;
  volunteer_name?: string;
  width?: number;
  height?: number;
  metadata?: string;
}

interface Activity {
  id: string;
  volunteer_id: string;
  pilot_id: string;
  deleted_at: string | null;
}

interface CountResult {
  count: number;
}

interface StorageStatsRow {
  media_type: string;
  count: number;
  total_size: number | null;
  original_size: number | null;
  avg_size: number | null;
  oldest_upload: string;
  newest_upload: string;
}

// Video compression profiles
const VIDEO_PROFILES = {
  low: { maxWidth: 640, maxHeight: 480, bitrate: '500k' },
  medium: { maxWidth: 1280, maxHeight: 720, bitrate: '1M' },
  high: { maxWidth: 1920, maxHeight: 1080, bitrate: '2.5M' }
};

export async function handleMediaRoutes(req: Request, env: Env): Promise<Response | null> {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;

  // ==================== UPLOAD MEDIA (PHOTOS & VIDEOS) ====================
  // POST /api/activities/:id/media - Upload media with compression
  if (path.match(/^\/api\/activities\/[^\/]+\/media\/?$/) && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['volunteer', 'coordinator', 'admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const activityId = path.split('/')[3];
      const { user } = auth;
      
      // Check if activity exists and user has access
      const activity = await env["evergreen0-db"].prepare(`
        SELECT id, volunteer_id, pilot_id FROM activities 
        WHERE id = ? AND deleted_at IS NULL
      `).bind(activityId).first<Activity>();
      
      if (!activity) {
        return new Response(JSON.stringify({ error: 'Activity not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check permissions
      const isVolunteerOwner = activity.volunteer_id === user.id;
      const isCoordinator = user.roles.includes('coordinator') || user.roles.includes('admin');
      
      if (!isVolunteerOwner && !isCoordinator) {
        return new Response(JSON.stringify({ error: 'Not authorized to upload media for this activity' }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Check current media count (max 15 per activity)
      const mediaCountResult = await env["evergreen0-db"].prepare(`
        SELECT COUNT(*) as count FROM activity_media 
        WHERE activity_id = ? AND deleted_at IS NULL AND status != 'deleted'
      `).bind(activityId).first<CountResult>();
      
      const mediaCount = mediaCountResult?.count || 0;
      
      if (mediaCount >= 15) {
        return new Response(JSON.stringify({ 
          error: 'Maximum of 15 media items per activity allowed' 
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Parse multipart form data
      const formData = await req.formData();
      const file = formData.get('media') as File | null;
      const caption = formData.get('caption') as string | null;
      const mediaType = formData.get('media_type') as 'photo' | 'video' | 'document' || 'photo';
      const compressionProfile = formData.get('compression_profile') as string || 'medium';
      
      if (!file) {
        return new Response(JSON.stringify({ error: 'No media file provided' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Validate file type and size
      const validation = await validateMediaFile(file, mediaType);
      if (!validation.valid) {
        return new Response(JSON.stringify({ error: validation.error }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Generate unique filename with extension
      const timestamp = Date.now();
      const randomString = Math.random().toString(36).substring(2, 10);
      const fileExtension = getFileExtension(file.name, file.type);
      const fileName = `${mediaType}-${activityId}-${timestamp}-${randomString}.${fileExtension}`;
      
      // Convert File to ArrayBuffer
      const arrayBuffer = await file.arrayBuffer();
      
      // Upload to R2
      await env.PHOTOS_BUCKET.put(fileName, arrayBuffer, {
        httpMetadata: {
          contentType: file.type,
        }
      });
      
      // Generate thumbnail for videos (placeholder - would need actual processing)
      let thumbnailKey: string | null = null;
      if (mediaType === 'video') {
        // Note: In production, you'd want to generate a thumbnail here
        // This could be done with a worker or external service
        thumbnailKey = `${fileName}.thumbnail.jpg`;
      }
      
      // Get next display order
      const maxOrderResult = await env["evergreen0-db"].prepare(`
        SELECT COALESCE(MAX(display_order), 0) as max_order 
        FROM activity_media 
        WHERE activity_id = ? AND deleted_at IS NULL
      `).bind(activityId).first<{ max_order: number }>();
      
      const maxOrder = maxOrderResult?.max_order || 0;
      
      // Create media record
      const mediaId = crypto.randomUUID();
      await env["evergreen0-db"].prepare(`
        INSERT INTO activity_media 
        (id, activity_id, volunteer_id, r2_key, caption, display_order, 
         media_type, file_type, original_filename, original_size, compressed_size,
         duration_seconds, thumbnail_key, compression_profile, status,
         uploaded_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `).bind(
        mediaId, 
        activityId, 
        user.id, 
        fileName, 
        caption || null, 
        maxOrder + 1,
        mediaType,
        file.type,
        file.name,
        file.size, // original size
        file.size, // compressed size (same for now)
        null, // duration - would need to extract
        thumbnailKey,
        compressionProfile,
        'active'
      ).run();
      
      // Get the created media
      const media = await env["evergreen0-db"].prepare(`
        SELECT * FROM activity_media WHERE id = ?
      `).bind(mediaId).first<MediaResult>();
      
      // Generate public URLs
      const publicUrl = `${url.origin}/api/media/${fileName}`;
      const thumbnailUrl = thumbnailKey ? `${url.origin}/api/media/${thumbnailKey}` : publicUrl;
      
      return new Response(JSON.stringify({ 
        id: mediaId,
        url: publicUrl,
        thumbnailUrl: thumbnailUrl,
        filename: file.name,
        caption: caption || null,
        uploadedAt: media?.uploaded_at,
        size: file.size,
        displayOrder: maxOrder + 1,
        mediaType: mediaType,
        compressionProfile: compressionProfile
      }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      console.error('Media upload error:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // ==================== GET ACTIVITY MEDIA ====================
  // GET /api/activities/:id/media - Get media for activity
  if (path.match(/^\/api\/activities\/[^\/]+\/media\/?$/) && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      
      const activityId = path.split('/')[3];
      const { user } = auth;
      
      // Check if activity exists
      const activity = await env["evergreen0-db"].prepare(`
        SELECT id, volunteer_id, pilot_id FROM activities 
        WHERE id = ? AND deleted_at IS NULL
      `).bind(activityId).first<Activity>();
      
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
          error: 'Not authorized to view media for this activity' 
        }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Get media ordered by display_order
      const media = await env["evergreen0-db"].prepare(`
        SELECT am.*, u.full_name as volunteer_name
        FROM activity_media am
        LEFT JOIN users u ON am.volunteer_id = u.id
        WHERE am.activity_id = ? AND am.deleted_at IS NULL AND am.status = 'active'
        ORDER BY am.display_order
      `).bind(activityId).all<MediaResult>();
      
      const mediaList = media.results || [];
      const mediaWithUrls = mediaList.map(item => ({
        id: item.id,
        activityId: item.activity_id,
        volunteerId: item.volunteer_id,
        url: `${url.origin}/api/media/${item.r2_key}`,
        thumbnailUrl: item.thumbnail_key ? `${url.origin}/api/media/${item.thumbnail_key}` : `${url.origin}/api/media/${item.r2_key}`,
        filename: item.original_filename || item.r2_key,
        caption: item.caption,
        uploadedAt: item.uploaded_at,
        displayOrder: item.display_order,
        size: item.compressed_size || item.original_size || 0,
        mediaType: item.media_type as 'photo' | 'video' | 'document',
        durationSeconds: item.duration_seconds,
        compressionProfile: item.compression_profile,
        volunteerName: item.volunteer_name
      }));
      
      return new Response(JSON.stringify({ 
        data: mediaWithUrls,
        count: mediaList.length,
        totalSize: mediaList.reduce((sum, item) => sum + (item.compressed_size || item.original_size || 0), 0)
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error: any) {
      console.error('Get media error:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // ==================== DELETE MEDIA ====================
  // DELETE /api/media/:id - Delete media from R2 and database
  if (path.match(/^\/api\/media\/[^\/]+\/?$/) && method === 'DELETE') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['volunteer', 'coordinator', 'admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const mediaId = path.split('/').pop()!;
      const { user } = auth;
      
      // Get media details
      const media = await env["evergreen0-db"].prepare(`
        SELECT am.*, a.volunteer_id as activity_volunteer_id, a.pilot_id
        FROM activity_media am
        LEFT JOIN activities a ON am.activity_id = a.id
        WHERE am.id = ? AND am.deleted_at IS NULL
      `).bind(mediaId).first<MediaResult & { activity_volunteer_id: string; pilot_id: string }>();
      
      if (!media) {
        return new Response(JSON.stringify({ error: 'Media not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      // Authorization: media uploader, activity owner, or admin
      const isMediaUploader = media.volunteer_id === user.id;
      const isActivityOwner = media.activity_volunteer_id === user.id;
      const isAdmin = user.roles.includes('admin');
      
      if (!isMediaUploader && !isActivityOwner && !isAdmin) {
        // Coordinator can delete if they manage the pilot
        if (user.roles.includes('coordinator')) {
          const userPilot = await env["evergreen0-db"].prepare(`
            SELECT pilot_id FROM user_pilots WHERE user_id = ?
          `).bind(user.id).first<{ pilot_id: string }>();
          
          if (!userPilot || userPilot.pilot_id !== media.pilot_id) {
            return new Response(JSON.stringify({ 
              error: 'Not authorized to delete this media' 
            }), {
              status: 403,
              headers: { 'Content-Type': 'application/json' }
            });
          }
        } else {
          return new Response(JSON.stringify({ 
            error: 'Not authorized to delete this media' 
          }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
      
      // Soft delete media record
      await env["evergreen0-db"].prepare(`
        UPDATE activity_media 
        SET deleted_at = CURRENT_TIMESTAMP, status = 'deleted'
        WHERE id = ?
      `).bind(mediaId).run();
      
      // Delete from R2 storage (both main file and thumbnail)
      try {
        await env.PHOTOS_BUCKET.delete(media.r2_key);
        if (media.thumbnail_key) {
          await env.PHOTOS_BUCKET.delete(media.thumbnail_key);
        }
        
        // Log deletion for audit
        await env["evergreen0-db"].prepare(`
          INSERT INTO audit_logs 
          (id, user_id, action, resource_type, resource_id, details, created_at)
          VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        `).bind(
          crypto.randomUUID(),
          user.id,
          'DELETE_MEDIA',
          'activity_media',
          mediaId,
          JSON.stringify({
            filename: media.original_filename,
            size: media.original_size,
            mediaType: media.media_type,
            r2Key: media.r2_key
          })
        ).run();
        
      } catch (r2Error) {
        console.error('Failed to delete from R2:', r2Error);
        // Continue even if R2 deletion fails
      }
      
      return new Response(JSON.stringify({ 
        success: true,
        message: 'Media deleted successfully',
        storageFreed: media.compressed_size || media.original_size || 0
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error: any) {
      console.error('Delete media error:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // ==================== SERVE MEDIA ====================
  // GET /api/media/:filename - Serve media from R2
  if (path.startsWith('/api/media/') && method === 'GET') {
    try {
      const fileName = path.replace('/api/media/', '');
      
      // Security check
      if (fileName.includes('..') || fileName.includes('//') || fileName.trim() === '') {
        return new Response('Invalid file path', { status: 400 });
      }
      
      const object = await env.PHOTOS_BUCKET.get(fileName);
      
      if (!object) {
        return new Response('Media not found', { status: 404 });
      }
      
      const headers = new Headers();
      
      // Set appropriate content type
      if (object.httpMetadata?.contentType) {
        headers.set('Content-Type', object.httpMetadata.contentType);
      } else {
        // Guess from extension
        if (fileName.endsWith('.mp4') || fileName.endsWith('.mov') || fileName.endsWith('.avi')) {
          headers.set('Content-Type', 'video/mp4');
        } else if (fileName.endsWith('.jpg') || fileName.endsWith('.jpeg')) {
          headers.set('Content-Type', 'image/jpeg');
        } else if (fileName.endsWith('.png')) {
          headers.set('Content-Type', 'image/png');
        } else {
          headers.set('Content-Type', 'application/octet-stream');
        }
      }
      
      // Cache headers (1 year for media)
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      headers.set('Access-Control-Allow-Origin', '*');
      
      return new Response(object.body, { headers });
    } catch (error: any) {
      console.error('Serve media error:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // ==================== CLEANUP OLD MEDIA ====================
  // POST /api/media/cleanup - Admin only - Clean up deleted media from R2
  if (path === '/api/media/cleanup' && method === 'POST') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['admin']);
      if (auth.errorResponse) return auth.errorResponse;
      
      // Find media marked as deleted more than 30 days ago
      const deletedMedia = await env["evergreen0-db"].prepare(`
        SELECT * FROM activity_media 
        WHERE deleted_at IS NOT NULL 
          AND deleted_at < datetime('now', '-30 days')
          AND status != 'cleaned'
        LIMIT 100
      `).all<MediaResult>();
      
      let cleanedCount = 0;
      let storageFreed = 0;
      
      for (const media of (deletedMedia.results || [])) {
        try {
          // Delete from R2
          await env.PHOTOS_BUCKET.delete(media.r2_key);
          if (media.thumbnail_key) {
            await env.PHOTOS_BUCKET.delete(media.thumbnail_key);
          }
          
          // Mark as cleaned
          await env["evergreen0-db"].prepare(`
            UPDATE activity_media 
            SET status = 'cleaned' 
            WHERE id = ?
          `).bind(media.id).run();
          
          cleanedCount++;
          storageFreed += media.compressed_size || media.original_size || 0;
          
        } catch (error) {
          console.error(`Failed to clean up media ${media.id}:`, error);
        }
      }
      
      return new Response(JSON.stringify({ 
        success: true,
        message: `Cleaned up ${cleanedCount} media items`,
        cleanedCount,
        storageFreed,
        estimatedSavings: formatStorage(storageFreed)
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      console.error('Media cleanup error:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  // ==================== GET STORAGE USAGE ====================
  // GET /api/media/storage - Get storage usage statistics
  if (path === '/api/media/storage' && method === 'GET') {
    try {
      const auth = await authenticateAndAuthorize(req, env, ['admin', 'coordinator']);
      if (auth.errorResponse) return auth.errorResponse;
      
      const { user } = auth;
      const pilotId = new URL(req.url).searchParams.get('pilot_id');
      
      let conditions = ['am.deleted_at IS NULL', 'am.status = "active"'];
      let params: any[] = [];
      
      if (pilotId && user.roles.includes('admin')) {
        conditions.push('a.pilot_id = ?');
        params.push(pilotId);
      } else if (user.roles.includes('coordinator') && !user.roles.includes('admin')) {
        const userPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first<{ pilot_id: string }>();
        
        if (userPilot) {
          conditions.push('a.pilot_id = ?');
          params.push(userPilot.pilot_id);
        }
      }
      
      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      
      // Get storage statistics
      const stats = await env["evergreen0-db"].prepare(`
        SELECT 
          am.media_type,
          COUNT(*) as count,
          SUM(am.compressed_size) as total_size,
          SUM(am.original_size) as original_size,
          AVG(am.compressed_size) as avg_size,
          MIN(am.uploaded_at) as oldest_upload,
          MAX(am.uploaded_at) as newest_upload
        FROM activity_media am
        LEFT JOIN activities a ON am.activity_id = a.id
        ${whereClause}
        GROUP BY am.media_type
      `).bind(...params).all<StorageStatsRow>();
      
      // Calculate compression savings
      const results = stats.results || [];
      const totalStats = results.reduce((acc: { totalItems: number; totalSize: number; originalSize: number }, curr: StorageStatsRow) => {
        acc.totalItems += curr.count;
        acc.totalSize += curr.total_size || 0;
        acc.originalSize += curr.original_size || 0;
        return acc;
      }, { totalItems: 0, totalSize: 0, originalSize: 0 });
      
      const savings = totalStats.originalSize - totalStats.totalSize;
      const savingsPercentage = totalStats.originalSize > 0 ? 
        (savings / totalStats.originalSize * 100).toFixed(1) : 0;
      
      return new Response(JSON.stringify({ 
        statistics: results,
        totals: {
          ...totalStats,
          savings,
          savingsPercentage,
          formatted: {
            totalSize: formatStorage(totalStats.totalSize),
            originalSize: formatStorage(totalStats.originalSize),
            savings: formatStorage(savings),
            savingsPercentage: `${savingsPercentage}%`
          }
        }
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
      
    } catch (error: any) {
      console.error('Storage stats error:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }

  return null;
}

// Helper functions
async function validateMediaFile(file: File, mediaType: string): Promise<{ valid: boolean; error?: string }> {
  const maxSize = {
    photo: 20 * 1024 * 1024, // 20MB
    video: 100 * 1024 * 1024, // 100MB
    document: 10 * 1024 * 1024 // 10MB
  }[mediaType] || 20 * 1024 * 1024;

  const allowedTypes = {
    photo: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic'],
    video: ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm'],
    document: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
  }[mediaType] || [];

  if (file.size > maxSize) {
    return { valid: false, error: `File too large. Maximum size for ${mediaType} is ${formatStorage(maxSize)}` };
  }

  if (allowedTypes.length > 0 && !allowedTypes.includes(file.type)) {
    const extensions = allowedTypes.map(t => getExtensionFromMime(t)).join(', ');
    return { valid: false, error: `Invalid file type for ${mediaType}. Allowed: ${extensions}` };
  }

  return { valid: true };
}

function getFileExtension(filename: string, mimeType: string): string {
  const nameParts = filename.split('.');
  if (nameParts.length > 1) {
    return nameParts.pop()!.toLowerCase();
  }
  
  // Fallback based on mime type
  const mimeToExt: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'image/heic': 'heic',
    'video/mp4': 'mp4',
    'video/quicktime': 'mov',
    'video/x-msvideo': 'avi',
    'video/webm': 'webm'
  };
  
  return mimeToExt[mimeType] || 'bin';
}

function getExtensionFromMime(mimeType: string): string {
  const mapping: Record<string, string> = {
    'image/jpeg': '.jpg/.jpeg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/gif': '.gif',
    'image/heic': '.heic',
    'video/mp4': '.mp4',
    'video/quicktime': '.mov',
    'video/x-msvideo': '.avi',
    'video/webm': '.webm',
    'application/pdf': '.pdf',
    'application/msword': '.doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx'
  };
  
  return mapping[mimeType] || mimeType;
}

function formatStorage(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  return (bytes / (1024 * 1024 * 1024)).toFixed(1) + ' GB';
}