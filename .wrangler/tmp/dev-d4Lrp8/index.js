var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// wrangler-modules-watch:wrangler:modules-watch
var init_wrangler_modules_watch = __esm({
  "wrangler-modules-watch:wrangler:modules-watch"() {
    init_modules_watch_stub();
  }
});

// ../AppData/Roaming/npm/node_modules/wrangler/templates/modules-watch-stub.js
var init_modules_watch_stub = __esm({
  "../AppData/Roaming/npm/node_modules/wrangler/templates/modules-watch-stub.js"() {
    init_wrangler_modules_watch();
  }
});

// node_modules/@tsndr/cloudflare-worker-jwt/index.js
function bytesToByteString(bytes) {
  let byteStr = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    byteStr += String.fromCharCode(bytes[i]);
  }
  return byteStr;
}
function byteStringToBytes(byteStr) {
  let bytes = new Uint8Array(byteStr.length);
  for (let i = 0; i < byteStr.length; i++) {
    bytes[i] = byteStr.charCodeAt(i);
  }
  return bytes;
}
function arrayBufferToBase64String(arrayBuffer) {
  return btoa(bytesToByteString(new Uint8Array(arrayBuffer)));
}
function base64StringToUint8Array(b64str) {
  return byteStringToBytes(atob(b64str));
}
function textToUint8Array(str) {
  return byteStringToBytes(str);
}
function arrayBufferToBase64Url(arrayBuffer) {
  return arrayBufferToBase64String(arrayBuffer).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function base64UrlToUint8Array(b64url) {
  return base64StringToUint8Array(b64url.replace(/-/g, "+").replace(/_/g, "/").replace(/\s/g, ""));
}
function textToBase64Url(str) {
  const encoder = new TextEncoder();
  const charCodes = encoder.encode(str);
  const binaryStr = String.fromCharCode(...charCodes);
  return btoa(binaryStr).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function pemToBinary(pem) {
  return base64StringToUint8Array(pem.replace(/-+(BEGIN|END).*/g, "").replace(/\s/g, ""));
}
async function importTextSecret(key, algorithm, keyUsages) {
  return await crypto.subtle.importKey("raw", textToUint8Array(key), algorithm, true, keyUsages);
}
async function importJwk(key, algorithm, keyUsages) {
  return await crypto.subtle.importKey("jwk", key, algorithm, true, keyUsages);
}
async function importPublicKey(key, algorithm, keyUsages) {
  return await crypto.subtle.importKey("spki", pemToBinary(key), algorithm, true, keyUsages);
}
async function importPrivateKey(key, algorithm, keyUsages) {
  return await crypto.subtle.importKey("pkcs8", pemToBinary(key), algorithm, true, keyUsages);
}
async function importKey(key, algorithm, keyUsages) {
  if (typeof key === "object")
    return importJwk(key, algorithm, keyUsages);
  if (typeof key !== "string")
    throw new Error("Unsupported key type!");
  if (key.includes("PUBLIC"))
    return importPublicKey(key, algorithm, keyUsages);
  if (key.includes("PRIVATE"))
    return importPrivateKey(key, algorithm, keyUsages);
  return importTextSecret(key, algorithm, keyUsages);
}
function decodePayload(raw) {
  const bytes = Array.from(atob(raw), (char) => char.charCodeAt(0));
  const decodedString = new TextDecoder("utf-8").decode(new Uint8Array(bytes));
  return JSON.parse(decodedString);
}
async function sign(payload, secret, options = "HS256") {
  if (typeof options === "string")
    options = { algorithm: options };
  options = { algorithm: "HS256", header: { typ: "JWT", ...options.header ?? {} }, ...options };
  if (!payload || typeof payload !== "object")
    throw new Error("payload must be an object");
  if (options.algorithm !== "none" && (!secret || typeof secret !== "string" && typeof secret !== "object"))
    throw new Error("secret must be a string, a JWK object or a CryptoKey object");
  if (typeof options.algorithm !== "string")
    throw new Error("options.algorithm must be a string");
  const algorithm = algorithms[options.algorithm];
  if (!algorithm)
    throw new Error("algorithm not found");
  if (!payload.iat)
    payload.iat = Math.floor(Date.now() / 1e3);
  const partialToken = `${textToBase64Url(JSON.stringify({ ...options.header, alg: options.algorithm }))}.${textToBase64Url(JSON.stringify(payload))}`;
  if (options.algorithm === "none")
    return partialToken;
  const key = secret instanceof CryptoKey ? secret : await importKey(secret, algorithm, ["sign"]);
  const signature = await crypto.subtle.sign(algorithm, key, textToUint8Array(partialToken));
  return `${partialToken}.${arrayBufferToBase64Url(signature)}`;
}
async function verify(token, secret, options = "HS256") {
  if (typeof options === "string")
    options = { algorithm: options };
  options = { algorithm: "HS256", clockTolerance: 0, throwError: false, ...options };
  if (typeof token !== "string")
    throw new Error("token must be a string");
  if (options.algorithm !== "none" && typeof secret !== "string" && typeof secret !== "object")
    throw new Error("secret must be a string, a JWK object or a CryptoKey object");
  if (typeof options.algorithm !== "string")
    throw new Error("options.algorithm must be a string");
  const tokenParts = token.split(".", 3);
  if (tokenParts.length < 2)
    throw new Error("token must consist of 2 or more parts");
  const [tokenHeader, tokenPayload, tokenSignature] = tokenParts;
  const algorithm = algorithms[options.algorithm];
  if (!algorithm)
    throw new Error("algorithm not found");
  const decodedToken = decode(token);
  try {
    if (decodedToken.header?.alg !== options.algorithm)
      throw new Error("INVALID_SIGNATURE");
    if (decodedToken.payload) {
      const now = Math.floor(Date.now() / 1e3);
      if (decodedToken.payload.nbf && decodedToken.payload.nbf > now && decodedToken.payload.nbf - now > (options.clockTolerance ?? 0))
        throw new Error("NOT_YET_VALID");
      if (decodedToken.payload.exp && decodedToken.payload.exp <= now && now - decodedToken.payload.exp > (options.clockTolerance ?? 0))
        throw new Error("EXPIRED");
    }
    if (algorithm.name === "none")
      return decodedToken;
    const key = secret instanceof CryptoKey ? secret : await importKey(secret, algorithm, ["verify"]);
    if (!await crypto.subtle.verify(algorithm, key, base64UrlToUint8Array(tokenSignature), textToUint8Array(`${tokenHeader}.${tokenPayload}`)))
      throw new Error("INVALID_SIGNATURE");
    return decodedToken;
  } catch (err) {
    if (options.throwError)
      throw err;
    return;
  }
}
function decode(token) {
  return {
    header: decodePayload(token.split(".")[0].replace(/-/g, "+").replace(/_/g, "/")),
    payload: decodePayload(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
  };
}
var algorithms;
var init_cloudflare_worker_jwt = __esm({
  "node_modules/@tsndr/cloudflare-worker-jwt/index.js"() {
    init_modules_watch_stub();
    __name(bytesToByteString, "bytesToByteString");
    __name(byteStringToBytes, "byteStringToBytes");
    __name(arrayBufferToBase64String, "arrayBufferToBase64String");
    __name(base64StringToUint8Array, "base64StringToUint8Array");
    __name(textToUint8Array, "textToUint8Array");
    __name(arrayBufferToBase64Url, "arrayBufferToBase64Url");
    __name(base64UrlToUint8Array, "base64UrlToUint8Array");
    __name(textToBase64Url, "textToBase64Url");
    __name(pemToBinary, "pemToBinary");
    __name(importTextSecret, "importTextSecret");
    __name(importJwk, "importJwk");
    __name(importPublicKey, "importPublicKey");
    __name(importPrivateKey, "importPrivateKey");
    __name(importKey, "importKey");
    __name(decodePayload, "decodePayload");
    if (typeof crypto === "undefined" || !crypto.subtle)
      throw new Error("SubtleCrypto not supported!");
    algorithms = {
      none: { name: "none" },
      ES256: { name: "ECDSA", namedCurve: "P-256", hash: { name: "SHA-256" } },
      ES384: { name: "ECDSA", namedCurve: "P-384", hash: { name: "SHA-384" } },
      ES512: { name: "ECDSA", namedCurve: "P-521", hash: { name: "SHA-512" } },
      HS256: { name: "HMAC", hash: { name: "SHA-256" } },
      HS384: { name: "HMAC", hash: { name: "SHA-384" } },
      HS512: { name: "HMAC", hash: { name: "SHA-512" } },
      RS256: { name: "RSASSA-PKCS1-v1_5", hash: { name: "SHA-256" } },
      RS384: { name: "RSASSA-PKCS1-v1_5", hash: { name: "SHA-384" } },
      RS512: { name: "RSASSA-PKCS1-v1_5", hash: { name: "SHA-512" } }
    };
    __name(sign, "sign");
    __name(verify, "verify");
    __name(decode, "decode");
  }
});

// backend/src/utils/jwt.ts
async function signJWT(payload, secret) {
  const exp = Math.floor(Date.now() / 1e3) + 7 * 24 * 60 * 60;
  const payloadWithExp = { ...payload, exp };
  return await sign(payloadWithExp, secret);
}
async function verifyJWT(token, secret, env) {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) {
      console.log("Invalid JWT format: token must have 3 parts");
      return null;
    }
    const isValid = await verify(token, secret);
    if (!isValid) {
      console.log("Token signature is invalid");
      return null;
    }
    const decoded = decode(token);
    const currentTime = Math.floor(Date.now() / 1e3);
    if (decoded.payload.exp && decoded.payload.exp < currentTime) {
      console.log("Token has expired");
      return null;
    }
    return decoded.payload;
  } catch (error) {
    console.log("JWT verification error:", error.message);
    return null;
  }
}
async function verifyAndGetUser(token, secret, db) {
  try {
    const payload = await verifyJWT(token, secret);
    if (!payload) {
      return { success: false, error: "Invalid token" };
    }
    const userQuery = await db.prepare(
      "SELECT id, email, full_name, is_active FROM users WHERE id = ? AND is_active = 1"
    ).bind(payload.userId).first();
    if (!userQuery) {
      return { success: false, error: "User not found or inactive" };
    }
    const rolesQuery = await db.prepare("SELECT r.name as role FROM user_roles ur JOIN roles r ON ur.role_id = r.id WHERE ur.user_id = ?").bind(payload.userId).all();
    const roles = rolesQuery.results.map((row) => row.role);
    return {
      success: true,
      user: {
        id: userQuery.id,
        email: userQuery.email,
        fullName: userQuery.full_name,
        roles,
        isActive: userQuery.is_active === 1
      }
    };
  } catch (error) {
    console.error("User verification error:", error);
    return { success: false, error: error.message };
  }
}
var init_jwt = __esm({
  "backend/src/utils/jwt.ts"() {
    init_modules_watch_stub();
    init_cloudflare_worker_jwt();
    __name(signJWT, "signJWT");
    __name(verifyJWT, "verifyJWT");
    __name(verifyAndGetUser, "verifyAndGetUser");
  }
});

// backend/src/utils/auth-helper.ts
async function authenticateAndAuthorize(req, env, requiredRoles) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return {
      errorResponse: new Response(JSON.stringify({
        error: "Authorization header required (Bearer token)"
      }), {
        status: 401,
        headers: { "Content-Type": "application/json" }
      })
    };
  }
  const token = authHeader.substring(7);
  const authResult = await verifyAndGetUser(token, env.JWT_SECRET, env["evergreen0-db"]);
  if (!authResult.success) {
    return {
      errorResponse: new Response(JSON.stringify({
        error: authResult.error || "Authentication failed"
      }), {
        status: 401,
        headers: { "Content-Type": "application/json" }
      })
    };
  }
  const user = authResult.user;
  if (requiredRoles && requiredRoles.length > 0) {
    const hasRequiredRole = requiredRoles.some((role) => user.roles.includes(role));
    if (!hasRequiredRole) {
      const roleNames = requiredRoles.map((role) => {
        switch (role) {
          case "admin":
            return "Administrator";
          case "coordinator":
            return "Coordinator";
          case "volunteer":
            return "Volunteer";
          default:
            return role;
        }
      });
      return {
        errorResponse: new Response(JSON.stringify({
          error: `Forbidden - ${roleNames.join(" or ")} access required`
        }), {
          status: 403,
          headers: { "Content-Type": "application/json" }
        })
      };
    }
  }
  return { user };
}
var init_auth_helper = __esm({
  "backend/src/utils/auth-helper.ts"() {
    init_modules_watch_stub();
    init_jwt();
    __name(authenticateAndAuthorize, "authenticateAndAuthorize");
  }
});

// backend/src/routes/phase6/media.routes.ts
var media_routes_exports = {};
__export(media_routes_exports, {
  handleMediaRoutes: () => handleMediaRoutes
});
async function handleMediaRoutes(req, env) {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;
  if (path.match(/^\/api\/activities\/[^\/]+\/media\/?$/) && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["volunteer", "coordinator", "admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const activityId = path.split("/")[3];
      const { user } = auth;
      const activity = await env["evergreen0-db"].prepare(`
        SELECT id, volunteer_id, pilot_id FROM activities 
        WHERE id = ? AND deleted_at IS NULL
      `).bind(activityId).first();
      if (!activity) {
        return new Response(JSON.stringify({ error: "Activity not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      const isVolunteerOwner = activity.volunteer_id === user.id;
      const isCoordinator = user.roles.includes("coordinator") || user.roles.includes("admin");
      if (!isVolunteerOwner && !isCoordinator) {
        return new Response(JSON.stringify({ error: "Not authorized to upload media for this activity" }), {
          status: 403,
          headers: { "Content-Type": "application/json" }
        });
      }
      const mediaCountResult = await env["evergreen0-db"].prepare(`
        SELECT COUNT(*) as count FROM activity_media 
        WHERE activity_id = ? AND deleted_at IS NULL AND status != 'deleted'
      `).bind(activityId).first();
      const mediaCount = mediaCountResult?.count || 0;
      if (mediaCount >= 15) {
        return new Response(JSON.stringify({
          error: "Maximum of 15 media items per activity allowed"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const formData = await req.formData();
      const file = formData.get("media");
      const caption = formData.get("caption");
      const mediaType = formData.get("media_type") || "photo";
      const compressionProfile = formData.get("compression_profile") || "medium";
      if (!file) {
        return new Response(JSON.stringify({ error: "No media file provided" }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const validation = await validateMediaFile(file, mediaType);
      if (!validation.valid) {
        return new Response(JSON.stringify({ error: validation.error }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const timestamp = Date.now();
      const randomString = Math.random().toString(36).substring(2, 10);
      const fileExtension = getFileExtension(file.name, file.type);
      const fileName = `${mediaType}-${activityId}-${timestamp}-${randomString}.${fileExtension}`;
      const arrayBuffer = await file.arrayBuffer();
      await env.PHOTOS_BUCKET.put(fileName, arrayBuffer, {
        httpMetadata: {
          contentType: file.type
        }
      });
      let thumbnailKey = null;
      if (mediaType === "video") {
        thumbnailKey = `${fileName}.thumbnail.jpg`;
      }
      const maxOrderResult = await env["evergreen0-db"].prepare(`
        SELECT COALESCE(MAX(display_order), 0) as max_order 
        FROM activity_media 
        WHERE activity_id = ? AND deleted_at IS NULL
      `).bind(activityId).first();
      const maxOrder = maxOrderResult?.max_order || 0;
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
        file.size,
        // original size
        file.size,
        // compressed size (same for now)
        null,
        // duration - would need to extract
        thumbnailKey,
        compressionProfile,
        "active"
      ).run();
      const media = await env["evergreen0-db"].prepare(`
        SELECT * FROM activity_media WHERE id = ?
      `).bind(mediaId).first();
      const publicUrl = `${url.origin}/api/media/${fileName}`;
      const thumbnailUrl = thumbnailKey ? `${url.origin}/api/media/${thumbnailKey}` : publicUrl;
      return new Response(JSON.stringify({
        id: mediaId,
        url: publicUrl,
        thumbnailUrl,
        filename: file.name,
        caption: caption || null,
        uploadedAt: media?.uploaded_at,
        size: file.size,
        displayOrder: maxOrder + 1,
        mediaType,
        compressionProfile
      }), {
        status: 201,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Media upload error:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/activities\/[^\/]+\/media\/?$/) && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      const activityId = path.split("/")[3];
      const { user } = auth;
      const activity = await env["evergreen0-db"].prepare(`
        SELECT id, volunteer_id, pilot_id FROM activities 
        WHERE id = ? AND deleted_at IS NULL
      `).bind(activityId).first();
      if (!activity) {
        return new Response(JSON.stringify({ error: "Activity not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      const isVolunteerOwner = activity.volunteer_id === user.id;
      const isCoordinator = user.roles.includes("coordinator") || user.roles.includes("admin");
      if (!isVolunteerOwner && !isCoordinator) {
        return new Response(JSON.stringify({
          error: "Not authorized to view media for this activity"
        }), {
          status: 403,
          headers: { "Content-Type": "application/json" }
        });
      }
      const media = await env["evergreen0-db"].prepare(`
        SELECT am.*, u.full_name as volunteer_name
        FROM activity_media am
        LEFT JOIN users u ON am.volunteer_id = u.id
        WHERE am.activity_id = ? AND am.deleted_at IS NULL AND am.status = 'active'
        ORDER BY am.display_order
      `).bind(activityId).all();
      const mediaList = media.results || [];
      const mediaWithUrls = mediaList.map((item) => ({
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
        mediaType: item.media_type,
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
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Get media error:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/media\/[^\/]+\/?$/) && method === "DELETE") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["volunteer", "coordinator", "admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const mediaId = path.split("/").pop();
      const { user } = auth;
      const media = await env["evergreen0-db"].prepare(`
        SELECT am.*, a.volunteer_id as activity_volunteer_id, a.pilot_id
        FROM activity_media am
        LEFT JOIN activities a ON am.activity_id = a.id
        WHERE am.id = ? AND am.deleted_at IS NULL
      `).bind(mediaId).first();
      if (!media) {
        return new Response(JSON.stringify({ error: "Media not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      const isMediaUploader = media.volunteer_id === user.id;
      const isActivityOwner = media.activity_volunteer_id === user.id;
      const isAdmin = user.roles.includes("admin");
      if (!isMediaUploader && !isActivityOwner && !isAdmin) {
        if (user.roles.includes("coordinator")) {
          const userPilot = await env["evergreen0-db"].prepare(`
            SELECT pilot_id FROM user_pilots WHERE user_id = ?
          `).bind(user.id).first();
          if (!userPilot || userPilot.pilot_id !== media.pilot_id) {
            return new Response(JSON.stringify({
              error: "Not authorized to delete this media"
            }), {
              status: 403,
              headers: { "Content-Type": "application/json" }
            });
          }
        } else {
          return new Response(JSON.stringify({
            error: "Not authorized to delete this media"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      await env["evergreen0-db"].prepare(`
        UPDATE activity_media 
        SET deleted_at = CURRENT_TIMESTAMP, status = 'deleted'
        WHERE id = ?
      `).bind(mediaId).run();
      try {
        await env.PHOTOS_BUCKET.delete(media.r2_key);
        if (media.thumbnail_key) {
          await env.PHOTOS_BUCKET.delete(media.thumbnail_key);
        }
        await env["evergreen0-db"].prepare(`
          INSERT INTO audit_logs 
          (id, user_id, action, resource_type, resource_id, details, created_at)
          VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        `).bind(
          crypto.randomUUID(),
          user.id,
          "DELETE_MEDIA",
          "activity_media",
          mediaId,
          JSON.stringify({
            filename: media.original_filename,
            size: media.original_size,
            mediaType: media.media_type,
            r2Key: media.r2_key
          })
        ).run();
      } catch (r2Error) {
        console.error("Failed to delete from R2:", r2Error);
      }
      return new Response(JSON.stringify({
        success: true,
        message: "Media deleted successfully",
        storageFreed: media.compressed_size || media.original_size || 0
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Delete media error:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.startsWith("/api/media/") && method === "GET") {
    try {
      const fileName = path.replace("/api/media/", "");
      if (fileName.includes("..") || fileName.includes("//") || fileName.trim() === "") {
        return new Response("Invalid file path", { status: 400 });
      }
      const object = await env.PHOTOS_BUCKET.get(fileName);
      if (!object) {
        return new Response("Media not found", { status: 404 });
      }
      const headers = new Headers();
      if (object.httpMetadata?.contentType) {
        headers.set("Content-Type", object.httpMetadata.contentType);
      } else {
        if (fileName.endsWith(".mp4") || fileName.endsWith(".mov") || fileName.endsWith(".avi")) {
          headers.set("Content-Type", "video/mp4");
        } else if (fileName.endsWith(".jpg") || fileName.endsWith(".jpeg")) {
          headers.set("Content-Type", "image/jpeg");
        } else if (fileName.endsWith(".png")) {
          headers.set("Content-Type", "image/png");
        } else {
          headers.set("Content-Type", "application/octet-stream");
        }
      }
      headers.set("Cache-Control", "public, max-age=31536000, immutable");
      headers.set("Access-Control-Allow-Origin", "*");
      return new Response(object.body, { headers });
    } catch (error) {
      console.error("Serve media error:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/media/cleanup" && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const deletedMedia = await env["evergreen0-db"].prepare(`
        SELECT * FROM activity_media 
        WHERE deleted_at IS NOT NULL 
          AND deleted_at < datetime('now', '-30 days')
          AND status != 'cleaned'
        LIMIT 100
      `).all();
      let cleanedCount = 0;
      let storageFreed = 0;
      for (const media of deletedMedia.results || []) {
        try {
          await env.PHOTOS_BUCKET.delete(media.r2_key);
          if (media.thumbnail_key) {
            await env.PHOTOS_BUCKET.delete(media.thumbnail_key);
          }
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
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Media cleanup error:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/media/storage" && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["admin", "coordinator"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const pilotId = new URL(req.url).searchParams.get("pilot_id");
      let conditions = ["am.deleted_at IS NULL", 'am.status = "active"'];
      let params = [];
      if (pilotId && user.roles.includes("admin")) {
        conditions.push("a.pilot_id = ?");
        params.push(pilotId);
      } else if (user.roles.includes("coordinator") && !user.roles.includes("admin")) {
        const userPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first();
        if (userPilot) {
          conditions.push("a.pilot_id = ?");
          params.push(userPilot.pilot_id);
        }
      }
      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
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
      `).bind(...params).all();
      const results = stats.results || [];
      const totalStats = results.reduce((acc, curr) => {
        acc.totalItems += curr.count;
        acc.totalSize += curr.total_size || 0;
        acc.originalSize += curr.original_size || 0;
        return acc;
      }, { totalItems: 0, totalSize: 0, originalSize: 0 });
      const savings = totalStats.originalSize - totalStats.totalSize;
      const savingsPercentage = totalStats.originalSize > 0 ? (savings / totalStats.originalSize * 100).toFixed(1) : 0;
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
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Storage stats error:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  return null;
}
async function validateMediaFile(file, mediaType) {
  const maxSize = {
    photo: 20 * 1024 * 1024,
    // 20MB
    video: 100 * 1024 * 1024,
    // 100MB
    document: 10 * 1024 * 1024
    // 10MB
  }[mediaType] || 20 * 1024 * 1024;
  const allowedTypes = {
    photo: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/heic"],
    video: ["video/mp4", "video/quicktime", "video/x-msvideo", "video/webm"],
    document: ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]
  }[mediaType] || [];
  if (file.size > maxSize) {
    return { valid: false, error: `File too large. Maximum size for ${mediaType} is ${formatStorage(maxSize)}` };
  }
  if (allowedTypes.length > 0 && !allowedTypes.includes(file.type)) {
    const extensions = allowedTypes.map((t) => getExtensionFromMime(t)).join(", ");
    return { valid: false, error: `Invalid file type for ${mediaType}. Allowed: ${extensions}` };
  }
  return { valid: true };
}
function getFileExtension(filename, mimeType) {
  const nameParts = filename.split(".");
  if (nameParts.length > 1) {
    return nameParts.pop().toLowerCase();
  }
  const mimeToExt = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/heic": "heic",
    "video/mp4": "mp4",
    "video/quicktime": "mov",
    "video/x-msvideo": "avi",
    "video/webm": "webm"
  };
  return mimeToExt[mimeType] || "bin";
}
function getExtensionFromMime(mimeType) {
  const mapping = {
    "image/jpeg": ".jpg/.jpeg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "image/heic": ".heic",
    "video/mp4": ".mp4",
    "video/quicktime": ".mov",
    "video/x-msvideo": ".avi",
    "video/webm": ".webm",
    "application/pdf": ".pdf",
    "application/msword": ".doc",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx"
  };
  return mapping[mimeType] || mimeType;
}
function formatStorage(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  return (bytes / (1024 * 1024 * 1024)).toFixed(1) + " GB";
}
var init_media_routes = __esm({
  "backend/src/routes/phase6/media.routes.ts"() {
    init_modules_watch_stub();
    init_auth_helper();
    __name(handleMediaRoutes, "handleMediaRoutes");
    __name(validateMediaFile, "validateMediaFile");
    __name(getFileExtension, "getFileExtension");
    __name(getExtensionFromMime, "getExtensionFromMime");
    __name(formatStorage, "formatStorage");
  }
});

// backend/src/routes/phase6/photo.routes.ts
var photo_routes_exports = {};
__export(photo_routes_exports, {
  handlePhotoRoutes: () => handlePhotoRoutes
});
async function handlePhotoRoutes(req, env) {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;
  if (path.match(/^\/api\/activities\/[^\/]+\/photos\/?$/) && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["volunteer"]);
      if (auth.errorResponse) return auth.errorResponse;
      const activityId = path.split("/")[3];
      const { user } = auth;
      const activity = await env["evergreen0-db"].prepare(`
        SELECT * FROM activities 
        WHERE id = ? AND volunteer_id = ? AND deleted_at IS NULL
      `).bind(activityId, user.id).first();
      if (!activity) {
        return new Response(JSON.stringify({ error: "Activity not found or not authorized" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      const photoCountResult = await env["evergreen0-db"].prepare(`
        SELECT COUNT(*) as count FROM activity_photos 
        WHERE activity_id = ? AND deleted_at IS NULL
      `).bind(activityId).first();
      const photoCount = photoCountResult?.count || 0;
      if (photoCount >= 10) {
        return new Response(JSON.stringify({
          error: "Maximum of 10 photos per activity allowed"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const formData = await req.formData();
      const file = formData.get("photo");
      const caption = formData.get("caption");
      if (!file) {
        return new Response(JSON.stringify({ error: "No photo file provided" }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
      if (!allowedTypes.includes(file.type)) {
        return new Response(JSON.stringify({
          error: "Invalid file type. Allowed: JPEG, PNG, WebP, GIF"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const maxSize = 10 * 1024 * 1024;
      if (file.size > maxSize) {
        return new Response(JSON.stringify({
          error: "File too large. Maximum size is 10MB"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const timestamp = Date.now();
      const randomString = Math.random().toString(36).substring(2, 10);
      const fileExtension = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const fileName = `activity-${activityId}-${timestamp}-${randomString}.${fileExtension}`;
      const arrayBuffer = await file.arrayBuffer();
      await env.PHOTOS_BUCKET.put(fileName, arrayBuffer, {
        httpMetadata: {
          contentType: file.type
        }
      });
      const maxOrderResult = await env["evergreen0-db"].prepare(`
        SELECT COALESCE(MAX(display_order), 0) as max_order 
        FROM activity_photos 
        WHERE activity_id = ? AND deleted_at IS NULL
      `).bind(activityId).first();
      const maxOrder = maxOrderResult?.max_order || 0;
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
        file.size,
        // compressed size (same for now, could be different if server compresses)
        file.size
        // original size
      ).run();
      const photo = await env["evergreen0-db"].prepare(`
        SELECT * FROM activity_photos WHERE id = ?
      `).bind(photoId).first();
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
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Photo upload error:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/activities\/[^\/]+\/photos\/?$/) && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      const activityId = path.split("/")[3];
      const { user } = auth;
      const activity = await env["evergreen0-db"].prepare(`
        SELECT * FROM activities 
        WHERE id = ? AND deleted_at IS NULL
      `).bind(activityId).first();
      if (!activity) {
        return new Response(JSON.stringify({ error: "Activity not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      const isVolunteerOwner = activity.volunteer_id === user.id;
      const isCoordinator = user.roles.includes("coordinator") || user.roles.includes("admin");
      if (!isVolunteerOwner && !isCoordinator) {
        return new Response(JSON.stringify({
          error: "Not authorized to view photos for this activity"
        }), {
          status: 403,
          headers: { "Content-Type": "application/json" }
        });
      }
      const photos = await env["evergreen0-db"].prepare(`
        SELECT ap.*, u.full_name as volunteer_name
        FROM activity_photos ap
        LEFT JOIN users u ON ap.volunteer_id = u.id
        WHERE ap.activity_id = ? AND ap.deleted_at IS NULL
        ORDER BY ap.display_order
      `).bind(activityId).all();
      const photosList = photos.results || [];
      const photosWithUrls = photosList.map((photo) => ({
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
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Get photos error:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/photos\/[^\/]+\/?$/) && method === "DELETE") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["volunteer", "coordinator", "admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const photoId = path.split("/").pop();
      const { user } = auth;
      const photo = await env["evergreen0-db"].prepare(`
        SELECT ap.*, a.volunteer_id as activity_volunteer_id
        FROM activity_photos ap
        LEFT JOIN activities a ON ap.activity_id = a.id
        WHERE ap.id = ? AND ap.deleted_at IS NULL
      `).bind(photoId).first();
      if (!photo) {
        return new Response(JSON.stringify({ error: "Photo not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      const isPhotoUploader = photo.volunteer_id === user.id;
      const isActivityOwner = photo.activity_volunteer_id === user.id;
      const isAdmin = user.roles.includes("admin");
      if (!isPhotoUploader && !isActivityOwner && !isAdmin) {
        if (user.roles.includes("coordinator")) {
          const activity = await env["evergreen0-db"].prepare(`
            SELECT pilot_id FROM activities WHERE id = ?
          `).bind(photo.activity_id).first();
          if (activity) {
            const userPilot = await env["evergreen0-db"].prepare(`
              SELECT pilot_id FROM user_pilots WHERE user_id = ?
            `).bind(user.id).first();
            if (!userPilot || userPilot.pilot_id !== activity.pilot_id) {
              return new Response(JSON.stringify({
                error: "Not authorized to delete this photo"
              }), {
                status: 403,
                headers: { "Content-Type": "application/json" }
              });
            }
          }
        } else {
          return new Response(JSON.stringify({
            error: "Not authorized to delete this photo"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      await env["evergreen0-db"].prepare(`
        UPDATE activity_photos 
        SET deleted_at = CURRENT_TIMESTAMP 
        WHERE id = ?
      `).bind(photoId).run();
      await env.PHOTOS_BUCKET.delete(photo.r2_key);
      return new Response(JSON.stringify({
        success: true,
        message: "Photo deleted successfully"
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Delete photo error:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.startsWith("/api/photos/") && method === "GET") {
    try {
      const fileName = path.replace("/api/photos/", "");
      if (fileName.includes("..") || fileName.includes("//") || fileName.trim() === "") {
        return new Response("Invalid file path", { status: 400 });
      }
      const object = await env.PHOTOS_BUCKET.get(fileName);
      if (!object) {
        return new Response("Photo not found", { status: 404 });
      }
      const headers = new Headers();
      if (object.httpMetadata?.contentType) {
        headers.set("Content-Type", object.httpMetadata.contentType);
      } else {
        headers.set("Content-Type", "image/jpeg");
      }
      headers.set("Cache-Control", "public, max-age=31536000");
      return new Response(object.body, { headers });
    } catch (error) {
      console.error("Serve photo error:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  return null;
}
var init_photo_routes = __esm({
  "backend/src/routes/phase6/photo.routes.ts"() {
    init_modules_watch_stub();
    init_auth_helper();
    __name(handlePhotoRoutes, "handlePhotoRoutes");
  }
});

// .wrangler/tmp/bundle-OBxnWA/middleware-loader.entry.ts
init_modules_watch_stub();

// .wrangler/tmp/bundle-OBxnWA/middleware-insertion-facade.js
init_modules_watch_stub();

// backend/src/index.ts
init_modules_watch_stub();

// backend/src/auth/auth.routes.ts
init_modules_watch_stub();
init_jwt();

// backend/src/utils/password.ts
init_modules_watch_stub();
async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}
__name(hashPassword, "hashPassword");
async function comparePassword(password, storedHash) {
  try {
    const hash = await hashPassword(password);
    return hash.toLowerCase() === storedHash.toLowerCase();
  } catch (error) {
    console.error("Password comparison error:", error);
    return false;
  }
}
__name(comparePassword, "comparePassword");

// backend/src/auth/auth.routes.ts
async function handleAuthRoutes(req, env) {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;
  if (method === "POST" && path === "/api/auth/login") {
    try {
      const body = await req.json();
      const { email, password } = body;
      if (!email) {
        return new Response(
          JSON.stringify({ error: "Email is required" }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" }
          }
        );
      }
      if (password !== void 0 && !password) {
        return new Response(
          JSON.stringify({ error: "Password is required" }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" }
          }
        );
      }
      const user = await env["evergreen0-db"].prepare("SELECT id, email, full_name, password_hash, is_active FROM users WHERE email = ?").bind(email.toLowerCase().trim()).first();
      if (!user) {
        return new Response(
          JSON.stringify({
            error: "Invalid credentials",
            message: "User not found"
          }),
          {
            status: 401,
            headers: { "Content-Type": "application/json" }
          }
        );
      }
      if (!user.is_active) {
        return new Response(
          JSON.stringify({
            error: "Account disabled",
            message: "Your account has been deactivated"
          }),
          {
            status: 403,
            headers: { "Content-Type": "application/json" }
          }
        );
      }
      const actualPassword = password || "password123";
      const passwordValid = await comparePassword(actualPassword, user.password_hash);
      if (!passwordValid) {
        return new Response(
          JSON.stringify({
            error: "Invalid credentials",
            message: 'Incorrect password. Try "password123" as the password.'
          }),
          {
            status: 401,
            headers: { "Content-Type": "application/json" }
          }
        );
      }
      const userRoles = await env["evergreen0-db"].prepare("SELECT r.name as role FROM user_roles ur JOIN roles r ON ur.role_id = r.id WHERE ur.user_id = ? ORDER BY r.name").bind(user.id).all();
      const roles = userRoles.results.map((row) => row.role);
      let primaryRole = "volunteer";
      if (roles.includes("admin")) primaryRole = "admin";
      else if (roles.includes("coordinator")) primaryRole = "coordinator";
      const token = await signJWT(
        {
          userId: user.id,
          email: user.email,
          name: user.full_name,
          roles,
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
          roles,
          role: primaryRole
        }
      });
    } catch (error) {
      console.error("Login error:", error);
      if (error.name === "SyntaxError") {
        return new Response(
          JSON.stringify({
            error: "Invalid request format",
            message: "Please provide valid JSON data"
          }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" }
          }
        );
      }
      return new Response(
        JSON.stringify({
          error: "Internal server error",
          message: error.message || "Failed to process login",
          stack: env.NODE_ENV === "development" ? error.stack : void 0
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" }
        }
      );
    }
  }
  if (method === "POST" && path === "/api/auth/refresh") {
    return new Response(
      JSON.stringify({
        message: "Refresh endpoint - Not implemented yet"
      }),
      {
        status: 501,
        headers: { "Content-Type": "application/json" }
      }
    );
  }
  if (method === "GET" && path === "/api/auth/debug-users") {
    try {
      const users = await env["evergreen0-db"].prepare(`
        SELECT u.id, u.email, u.full_name, u.password_hash, u.is_active, 
               GROUP_CONCAT(r.name) as roles
        FROM users u
        LEFT JOIN user_roles ur ON u.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        GROUP BY u.id
      `).all();
      return Response.json({
        status: "ok",
        count: users.results.length,
        users: users.results,
        note: 'Default password for all users is "password123"'
      });
    } catch (error) {
      return Response.json({
        error: "Failed to fetch users",
        details: error.message
      }, { status: 500 });
    }
  }
  if (method === "GET" && path === "/api/auth/verify") {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return new Response(JSON.stringify({
        valid: false,
        error: "No token provided"
      }), {
        status: 401,
        headers: { "Content-Type": "application/json" }
      });
    }
    const token = authHeader.substring(7);
    try {
      const payload = await verifyJWT(token, env.JWT_SECRET);
      if (!payload) {
        return new Response(JSON.stringify({
          valid: false,
          error: "Token is invalid"
        }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      }
      return new Response(JSON.stringify({
        valid: true,
        payload,
        message: "Token is valid"
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({
        valid: false,
        error: error.message,
        message: "Token verification failed"
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  return null;
}
__name(handleAuthRoutes, "handleAuthRoutes");

// backend/src/routes/protected.ts
init_modules_watch_stub();
init_jwt();
async function protectedRoutes(req, env) {
  const url = new URL(req.url);
  const path = url.pathname;
  const publicPaths = [
    "/health",
    "/api/auth/login",
    "/api/auth/register",
    "/api/auth/refresh"
  ];
  if (publicPaths.some((p) => path.startsWith(p))) {
    return null;
  }
  const phase6Paths = [
    "/api/pilots",
    "/api/activity-templates",
    "/api/activities/assign",
    "/api/survey-templates",
    "/api/survey-responses",
    "/api/exports",
    "/api/dashboard",
    "/api/photos"
  ];
  if (phase6Paths.some((p) => path.startsWith(p))) {
    return null;
  }
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return new Response(JSON.stringify({ error: "Authorization header required" }), {
      status: 401,
      headers: { "Content-Type": "application/json" }
    });
  }
  const token = authHeader.substring(7);
  const result = await verifyAndGetUser(token, env.JWT_SECRET, env["evergreen0-db"]);
  if (!result.success) {
    return new Response(JSON.stringify({ error: result.error || "Authentication failed" }), {
      status: 401,
      headers: { "Content-Type": "application/json" }
    });
  }
  return null;
}
__name(protectedRoutes, "protectedRoutes");

// backend/src/users/user.routes.ts
init_modules_watch_stub();
init_auth_helper();
async function handleUserRoutes(req, env) {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;
  if (path === "/api/users/me" && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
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
      if (!userData) {
        return new Response(JSON.stringify({
          user: {
            id: user.id,
            email: user.email || "unknown@example.com",
            full_name: user.full_name || "",
            created_at: null,
            updated_at: null,
            roles: user.roles || [],
            role: user.roles?.[0] || "volunteer",
            needs_profile_setup: true
          }
        }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      }
      const rolesResult = await env["evergreen0-db"].prepare(`
        SELECT r.name 
        FROM user_roles ur 
        JOIN roles r ON ur.role_id = r.id 
        WHERE ur.user_id = ?
      `).bind(user.id).all();
      const roles = rolesResult.results.map((row) => row.name);
      return new Response(JSON.stringify({
        user: {
          ...userData,
          roles,
          role: roles[0] || "volunteer"
        }
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({
        error: "Failed to fetch user profile",
        details: error.message
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/users/me" && method === "PUT") {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const body = await req.json();
      const { email, full_name, current_password, new_password } = body;
      if (email === void 0 && full_name === void 0 && new_password === void 0) {
        return new Response(JSON.stringify({
          error: "No fields to update. Provide email, full_name, or new_password."
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const updates = [];
      const params = [];
      if (email !== void 0) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
          return new Response(JSON.stringify({
            error: "Invalid email format"
          }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
        const emailExists = await env["evergreen0-db"].prepare(`
          SELECT id FROM users WHERE email = ? AND id != ? AND deleted_at IS NULL
        `).bind(email, user.id).first();
        if (emailExists) {
          return new Response(JSON.stringify({
            error: "Email already in use by another user"
          }), {
            status: 409,
            headers: { "Content-Type": "application/json" }
          });
        }
        updates.push("email = ?");
        params.push(email);
      }
      if (full_name !== void 0) {
        updates.push("full_name = ?");
        params.push(full_name);
      }
      if (new_password !== void 0) {
        if (!current_password) {
          return new Response(JSON.stringify({
            error: "Current password is required to change password"
          }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
        if (new_password.length < 8) {
          return new Response(JSON.stringify({
            error: "New password must be at least 8 characters long"
          }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
        const userPassword = await env["evergreen0-db"].prepare(`
          SELECT password_hash FROM users WHERE id = ?
        `).bind(user.id).first();
        if (!userPassword) {
          return new Response(JSON.stringify({ error: "User not found" }), {
            status: 404,
            headers: { "Content-Type": "application/json" }
          });
        }
        const isPasswordValid = await comparePassword(current_password, userPassword.password_hash);
        if (!isPasswordValid) {
          return new Response(JSON.stringify({
            error: "Current password is incorrect"
          }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
        const hashedPassword = await hashPassword(new_password);
        updates.push("password_hash = ?");
        params.push(hashedPassword);
      }
      if (updates.length === 0) {
        return new Response(JSON.stringify({
          error: "No valid fields to update"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      updates.push("updated_at = CURRENT_TIMESTAMP");
      await env["evergreen0-db"].prepare(`
        UPDATE users 
        SET ${updates.join(", ")}
        WHERE id = ?
      `).bind(...params, user.id).run();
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
        message: "Profile updated successfully",
        user: updatedUser
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({
        error: "Failed to update profile",
        details: error.message
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/users/me/change-password" && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const body = await req.json();
      const { current_password, new_password } = body;
      if (!current_password || !new_password) {
        return new Response(JSON.stringify({
          error: "Both current_password and new_password are required"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (new_password.length < 8) {
        return new Response(JSON.stringify({
          error: "New password must be at least 8 characters long"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const userPassword = await env["evergreen0-db"].prepare(`
        SELECT password_hash FROM users WHERE id = ?
      `).bind(user.id).first();
      if (!userPassword) {
        return new Response(JSON.stringify({ error: "User not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      const isPasswordValid = await comparePassword(current_password, userPassword.password_hash);
      if (!isPasswordValid) {
        return new Response(JSON.stringify({
          error: "Current password is incorrect"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const hashedPassword = await hashPassword(new_password);
      await env["evergreen0-db"].prepare(`
        UPDATE users 
        SET password_hash = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).bind(hashedPassword, user.id).run();
      return new Response(JSON.stringify({
        message: "Password changed successfully"
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({
        error: "Failed to change password",
        details: error.message
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/users/me/change-email" && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const body = await req.json();
      const { new_email, password } = body;
      if (!new_email || !password) {
        return new Response(JSON.stringify({
          error: "Both new_email and password are required"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(new_email)) {
        return new Response(JSON.stringify({
          error: "Invalid email format"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const emailExists = await env["evergreen0-db"].prepare(`
        SELECT id FROM users WHERE email = ? AND id != ? AND deleted_at IS NULL
      `).bind(new_email, user.id).first();
      if (emailExists) {
        return new Response(JSON.stringify({
          error: "Email already in use by another user"
        }), {
          status: 409,
          headers: { "Content-Type": "application/json" }
        });
      }
      const userPassword = await env["evergreen0-db"].prepare(`
        SELECT password_hash FROM users WHERE id = ?
      `).bind(user.id).first();
      if (!userPassword) {
        return new Response(JSON.stringify({ error: "User not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      const isPasswordValid = await comparePassword(password, userPassword.password_hash);
      if (!isPasswordValid) {
        return new Response(JSON.stringify({
          error: "Password is incorrect"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      await env["evergreen0-db"].prepare(`
        UPDATE users 
        SET email = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).bind(new_email, user.id).run();
      return new Response(JSON.stringify({
        message: "Email changed successfully",
        new_email
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({
        error: "Failed to change email",
        details: error.message
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/users" && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["admin", "coordinator"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const searchParams = url.searchParams;
      const role = searchParams.get("role");
      const pilotId = searchParams.get("pilot_id");
      const search = searchParams.get("search");
      let conditions = ["u.deleted_at IS NULL"];
      let params = [];
      if (user.roles.includes("coordinator") && !user.roles.includes("admin")) {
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
      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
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
      const transformedUsers = users.results.map((u) => ({
        ...u,
        pilot_names: u.pilot_names ? u.pilot_names.split(",") : [],
        pilot_ids: u.pilot_ids ? u.pilot_ids.split(",") : [],
        school_names: u.school_names ? u.school_names.split(",") : [],
        school_ids: u.school_ids ? u.school_ids.split(",") : []
      }));
      return new Response(JSON.stringify({
        users: transformedUsers,
        total: transformedUsers.length,
        page: 1,
        limit: transformedUsers.length
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({
        error: "Failed to fetch users",
        details: error.message
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/users" && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["admin", "coordinator"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const body = await req.json();
      const { email, full_name, password, role, pilot_ids, school_ids } = body;
      if (!email || !full_name || !password || !role) {
        return new Response(JSON.stringify({
          error: "Email, full_name, password, and role are required"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return new Response(JSON.stringify({
          error: "Invalid email format"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const validRoles = ["admin", "coordinator", "volunteer"];
      if (!validRoles.includes(role)) {
        return new Response(JSON.stringify({
          error: "Invalid role. Must be one of: admin, coordinator, volunteer"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (password.length < 8) {
        return new Response(JSON.stringify({
          error: "Password must be at least 8 characters long"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (user.roles.includes("coordinator") && !user.roles.includes("admin")) {
        if (role === "admin") {
          return new Response(JSON.stringify({
            error: "Coordinators cannot create admin users"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
        if (pilot_ids && Array.isArray(pilot_ids)) {
          const userPilot = await env["evergreen0-db"].prepare(`
            SELECT pilot_id FROM user_pilots WHERE user_id = ?
          `).bind(user.id).all();
          const userPilotIds = userPilot.results.map((p) => p.pilot_id);
          const hasPermission = pilot_ids.every((pid) => userPilotIds.includes(pid));
          if (!hasPermission) {
            return new Response(JSON.stringify({
              error: "Coordinator can only assign users to their own pilots"
            }), {
              status: 403,
              headers: { "Content-Type": "application/json" }
            });
          }
        }
      }
      const existingUser = await env["evergreen0-db"].prepare(`
        SELECT id FROM users WHERE email = ? AND deleted_at IS NULL
      `).bind(email).first();
      if (existingUser) {
        return new Response(JSON.stringify({
          error: "User with this email already exists"
        }), {
          status: 409,
          headers: { "Content-Type": "application/json" }
        });
      }
      const hashedPassword = await hashPassword(password);
      const userId = crypto.randomUUID();
      await env["evergreen0-db"].prepare(`
        INSERT INTO users (id, email, full_name, password_hash, created_at, updated_at)
        VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `).bind(userId, email, full_name, hashedPassword).run();
      const roleData = await env["evergreen0-db"].prepare(`
        SELECT id FROM roles WHERE name = ?
      `).bind(role).first();
      if (!roleData) {
        await env["evergreen0-db"].prepare(`
          DELETE FROM users WHERE id = ?
        `).bind(userId).run();
        return new Response(JSON.stringify({ error: "Invalid role specified" }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      await env["evergreen0-db"].prepare(`
        INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)
      `).bind(userId, roleData.id).run();
      if (pilot_ids && Array.isArray(pilot_ids)) {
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
      if (role === "volunteer" && school_ids && Array.isArray(school_ids)) {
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
        pilot_names: newUser?.pilot_names ? newUser.pilot_names.split(",") : [],
        pilot_ids: newUser?.pilot_ids ? newUser.pilot_ids.split(",") : [],
        school_names: newUser?.school_names ? newUser.school_names.split(",") : [],
        school_ids: newUser?.school_ids ? newUser.school_ids.split(",") : []
      };
      return new Response(JSON.stringify({
        message: "User created successfully",
        user: transformedUser
      }), {
        status: 201,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({
        error: "Failed to create user",
        details: error.message
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/users\/[^\/]+$/) && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      const userId = path.split("/").pop();
      const { user } = auth;
      if (userId !== user.id && !user.roles.includes("admin") && !user.roles.includes("coordinator")) {
        return new Response(JSON.stringify({
          error: "Not authorized to view this user"
        }), {
          status: 403,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (user.roles.includes("coordinator") && !user.roles.includes("admin") && userId !== user.id) {
        const targetUserRole = await env["evergreen0-db"].prepare(`
          SELECT r.name
          FROM user_roles ur
          JOIN roles r ON ur.role_id = r.id
          WHERE ur.user_id = ?
        `).bind(userId).first();
        if (targetUserRole && targetUserRole.name === "admin") {
          return new Response(JSON.stringify({
            error: "Coordinators cannot view admin users"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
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
        return new Response(JSON.stringify({ error: "User not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      const transformedUser = {
        ...userData,
        pilot_names: userData.pilot_names ? userData.pilot_names.split(",") : [],
        pilot_ids: userData.pilot_ids ? userData.pilot_ids.split(",") : [],
        school_names: userData.school_names ? userData.school_names.split(",") : [],
        school_ids: userData.school_ids ? userData.school_ids.split(",") : []
      };
      return new Response(JSON.stringify({ user: transformedUser }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({
        error: "Failed to fetch user",
        details: error.message
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/users\/[^\/]+$/) && method === "PUT") {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      const userId = path.split("/").pop();
      const { user } = auth;
      const body = await req.json();
      const { email, full_name, password, current_password, role, pilot_ids, school_ids } = body;
      const existingUser = await env["evergreen0-db"].prepare(`
        SELECT id, email FROM users WHERE id = ? AND deleted_at IS NULL
      `).bind(userId).first();
      if (!existingUser) {
        return new Response(JSON.stringify({ error: "User not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      const isSelfUpdate = userId === user.id;
      const currentRole = await env["evergreen0-db"].prepare(`
        SELECT r.name
        FROM user_roles ur
        JOIN roles r ON ur.role_id = r.id
        WHERE ur.user_id = ?
      `).bind(userId).first();
      if (!isSelfUpdate) {
        if (!user.roles.includes("admin") && !user.roles.includes("coordinator")) {
          return new Response(JSON.stringify({
            error: "Not authorized to update other users"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
        if (user.roles.includes("coordinator") && !user.roles.includes("admin")) {
          if (currentRole && currentRole.name === "admin") {
            return new Response(JSON.stringify({
              error: "Coordinators cannot modify admin users"
            }), {
              status: 403,
              headers: { "Content-Type": "application/json" }
            });
          }
          if (role && role === "admin") {
            return new Response(JSON.stringify({
              error: "Coordinators cannot assign admin role"
            }), {
              status: 403,
              headers: { "Content-Type": "application/json" }
            });
          }
          if (pilot_ids && Array.isArray(pilot_ids)) {
            const userPilot = await env["evergreen0-db"].prepare(`
              SELECT pilot_id FROM user_pilots WHERE user_id = ?
            `).bind(user.id).all();
            const userPilotIds = userPilot.results.map((p) => p.pilot_id);
            const hasPermission = pilot_ids.every((pid) => userPilotIds.includes(pid));
            if (!hasPermission) {
              return new Response(JSON.stringify({
                error: "Coordinator can only assign users to their own pilots"
              }), {
                status: 403,
                headers: { "Content-Type": "application/json" }
              });
            }
          }
        }
      }
      if (isSelfUpdate && password) {
        if (!current_password) {
          return new Response(JSON.stringify({
            error: "Current password is required to change password"
          }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
        const userPassword = await env["evergreen0-db"].prepare(`
          SELECT password_hash FROM users WHERE id = ?
        `).bind(userId).first();
        if (!userPassword) {
          return new Response(JSON.stringify({ error: "User not found" }), {
            status: 404,
            headers: { "Content-Type": "application/json" }
          });
        }
        const isPasswordValid = await comparePassword(current_password, userPassword.password_hash);
        if (!isPasswordValid) {
          return new Response(JSON.stringify({
            error: "Current password is incorrect"
          }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      const updates = [];
      const params = [];
      if (email !== void 0) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
          return new Response(JSON.stringify({
            error: "Invalid email format"
          }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
        const emailExists = await env["evergreen0-db"].prepare(`
          SELECT id FROM users WHERE email = ? AND id != ? AND deleted_at IS NULL
        `).bind(email, userId).first();
        if (emailExists) {
          return new Response(JSON.stringify({
            error: "Email already in use by another user"
          }), {
            status: 409,
            headers: { "Content-Type": "application/json" }
          });
        }
        updates.push("email = ?");
        params.push(email);
      }
      if (full_name !== void 0) {
        updates.push("full_name = ?");
        params.push(full_name);
      }
      if (password !== void 0) {
        if (password.length < 8) {
          return new Response(JSON.stringify({
            error: "Password must be at least 8 characters long"
          }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
        const hashedPassword = await hashPassword(password);
        updates.push("password_hash = ?");
        params.push(hashedPassword);
      }
      if (updates.length > 0) {
        updates.push("updated_at = CURRENT_TIMESTAMP");
        await env["evergreen0-db"].prepare(`
          UPDATE users 
          SET ${updates.join(", ")}
          WHERE id = ?
        `).bind(...params, userId).run();
      }
      if (role !== void 0 && !isSelfUpdate) {
        await env["evergreen0-db"].prepare(`
          DELETE FROM user_roles WHERE user_id = ?
        `).bind(userId).run();
        const newRole = await env["evergreen0-db"].prepare(`
          SELECT id FROM roles WHERE name = ?
        `).bind(role).first();
        if (newRole) {
          await env["evergreen0-db"].prepare(`
            INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)
          `).bind(userId, newRole.id).run();
        }
      }
      if (pilot_ids !== void 0 && !isSelfUpdate) {
        await env["evergreen0-db"].prepare(`
          DELETE FROM user_pilots WHERE user_id = ?
        `).bind(userId).run();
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
      if (school_ids !== void 0 && !isSelfUpdate) {
        await env["evergreen0-db"].prepare(`
          DELETE FROM user_schools WHERE user_id = ?
        `).bind(userId).run();
        const userRole = role || (currentRole ? currentRole.name : "");
        if (userRole === "volunteer" && Array.isArray(school_ids)) {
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
        pilot_names: updatedUser?.pilot_names ? updatedUser.pilot_names.split(",") : [],
        pilot_ids: updatedUser?.pilot_ids ? updatedUser.pilot_ids.split(",") : [],
        school_names: updatedUser?.school_names ? updatedUser.school_names.split(",") : [],
        school_ids: updatedUser?.school_ids ? updatedUser.school_ids.split(",") : []
      };
      return new Response(JSON.stringify({
        message: "User updated successfully",
        user: transformedUser
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({
        error: "Failed to update user",
        details: error.message
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/users\/[^\/]+$/) && method === "DELETE") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["admin", "coordinator"]);
      if (auth.errorResponse) return auth.errorResponse;
      const userId = path.split("/").pop();
      const { user } = auth;
      if (userId === user.id) {
        return new Response(JSON.stringify({
          error: "Cannot delete your own account"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const userRole = await env["evergreen0-db"].prepare(`
        SELECT r.name
        FROM user_roles ur
        JOIN roles r ON ur.role_id = r.id
        WHERE ur.user_id = ?
      `).bind(userId).first();
      if (user.roles.includes("coordinator") && !user.roles.includes("admin")) {
        if (userRole && userRole.name === "admin") {
          return new Response(JSON.stringify({
            error: "Coordinators cannot delete admin users"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      await env["evergreen0-db"].prepare(`
        UPDATE users 
        SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).bind(userId).run();
      return new Response(JSON.stringify({
        message: "User deleted successfully",
        userId
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({
        error: "Failed to delete user",
        details: error.message
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  return null;
}
__name(handleUserRoutes, "handleUserRoutes");

// backend/src/activities/activity.routes.ts
init_modules_watch_stub();
async function handleActivityRoutes(req, env) {
  return null;
}
__name(handleActivityRoutes, "handleActivityRoutes");

// backend/src/approvals/approval.routes.ts
init_modules_watch_stub();
init_auth_helper();
async function handleApprovalRoutes(req, env) {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;
  if (path.match(/^\/api\/activities\/[^\/]+\/submit$/) && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["volunteer"]);
      if (auth.errorResponse) return auth.errorResponse;
      const activityId = path.split("/")[3];
      const { user } = auth;
      const activity = await env["evergreen0-db"].prepare(`
        SELECT * FROM activities 
        WHERE id = ? AND deleted_at IS NULL
      `).bind(activityId).first();
      if (!activity) {
        return new Response(JSON.stringify({ error: "Activity not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (activity.volunteer_id !== user.id) {
        return new Response(JSON.stringify({ error: "Not authorized to submit this activity" }), {
          status: 403,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (activity.status !== "draft") {
        return new Response(JSON.stringify({
          error: `Activity cannot be submitted from ${activity.status} status`
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const result = await env["evergreen0-db"].prepare(`
        UPDATE activities 
        SET status = 'pending', updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).bind(activityId).run();
      if (result.success) {
        await env["evergreen0-db"].prepare(`
          INSERT INTO activity_approvals (id, activity_id, action, performed_by, performed_at, notes)
          VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, ?)
        `).bind(
          crypto.randomUUID(),
          activityId,
          "submit",
          user.id,
          "Volunteer submitted activity for approval"
        ).run();
        return new Response(JSON.stringify({
          message: "Activity submitted for approval",
          activityId,
          newStatus: "pending"
        }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      } else {
        return new Response(JSON.stringify({ error: "Failed to submit activity" }), {
          status: 500,
          headers: { "Content-Type": "application/json" }
        });
      }
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/approvals\/[^\/]+\/approve$/) && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["coordinator", "admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const approvalId = path.split("/")[3];
      const { user } = auth;
      const body = await req.json();
      const { notes } = body;
      const activity = await env["evergreen0-db"].prepare(`
        SELECT a.*, p.name as pilot_name 
        FROM activities a
        LEFT JOIN pilots p ON a.pilot_id = p.id
        WHERE a.id = ? AND a.deleted_at IS NULL
      `).bind(approvalId).first();
      if (!activity) {
        return new Response(JSON.stringify({ error: "Activity not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (user.roles.includes("coordinator")) {
        const userPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first();
        if (!userPilot || userPilot.pilot_id !== activity.pilot_id) {
          return new Response(JSON.stringify({
            error: "Not authorized to approve activities in this pilot"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      const validStatuses = ["pending", "in_edit"];
      if (!validStatuses.includes(activity.status)) {
        return new Response(JSON.stringify({
          error: `Activity cannot be approved from ${activity.status} status`
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const result = await env["evergreen0-db"].prepare(`
        UPDATE activities 
        SET status = 'approved', 
            updated_at = CURRENT_TIMESTAMP,
            coordinator_feedback = COALESCE(?, coordinator_feedback)
        WHERE id = ?
      `).bind(notes || null, approvalId).run();
      if (result.success) {
        await env["evergreen0-db"].prepare(`
          INSERT INTO activity_approvals (id, activity_id, action, performed_by, performed_at, notes)
          VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, ?)
        `).bind(
          crypto.randomUUID(),
          approvalId,
          "approve",
          user.id,
          notes || "Activity approved"
        ).run();
        return new Response(JSON.stringify({
          message: "Activity approved",
          activityId: approvalId,
          newStatus: "approved"
        }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      } else {
        return new Response(JSON.stringify({ error: "Failed to approve activity" }), {
          status: 500,
          headers: { "Content-Type": "application/json" }
        });
      }
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/approvals\/[^\/]+\/request-edit$/) && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["coordinator", "admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const activityId = path.split("/")[3];
      const { user } = auth;
      const body = await req.json();
      const { editNotes } = body;
      if (!editNotes) {
        return new Response(JSON.stringify({ error: "Edit notes are required" }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const activity = await env["evergreen0-db"].prepare(`
        SELECT * FROM activities WHERE id = ? AND deleted_at IS NULL
      `).bind(activityId).first();
      if (!activity) {
        return new Response(JSON.stringify({ error: "Activity not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (user.roles.includes("coordinator")) {
        const userPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first();
        if (!userPilot || userPilot.pilot_id !== activity.pilot_id) {
          return new Response(JSON.stringify({
            error: "Not authorized to manage activities in this pilot"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      if (activity.status !== "pending") {
        return new Response(JSON.stringify({
          error: `Only pending activities can be requested for edits. Current status: ${activity.status}`
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const result = await env["evergreen0-db"].prepare(`
        UPDATE activities 
        SET status = 'in_edit', 
            updated_at = CURRENT_TIMESTAMP,
            coordinator_feedback = ?
        WHERE id = ?
      `).bind(editNotes, activityId).run();
      if (result.success) {
        await env["evergreen0-db"].prepare(`
          INSERT INTO activity_approvals (id, activity_id, action, performed_by, performed_at, notes)
          VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, ?)
        `).bind(
          crypto.randomUUID(),
          activityId,
          "request_edit",
          user.id,
          editNotes
        ).run();
        return new Response(JSON.stringify({
          message: "Edit requested for activity",
          activityId,
          newStatus: "in_edit",
          editNotes
        }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      } else {
        return new Response(JSON.stringify({ error: "Failed to request edits" }), {
          status: 500,
          headers: { "Content-Type": "application/json" }
        });
      }
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/approvals\/[^\/]+\/reject$/) && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["coordinator", "admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const activityId = path.split("/")[3];
      const { user } = auth;
      const body = await req.json();
      const { rejectionReason } = body;
      if (!rejectionReason) {
        return new Response(JSON.stringify({ error: "Rejection reason is required" }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const activity = await env["evergreen0-db"].prepare(`
        SELECT * FROM activities WHERE id = ? AND deleted_at IS NULL
      `).bind(activityId).first();
      if (!activity) {
        return new Response(JSON.stringify({ error: "Activity not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (user.roles.includes("coordinator")) {
        const userPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first();
        if (!userPilot || userPilot.pilot_id !== activity.pilot_id) {
          return new Response(JSON.stringify({
            error: "Not authorized to manage activities in this pilot"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      if (activity.status !== "pending") {
        return new Response(JSON.stringify({
          error: `Only pending activities can be rejected. Current status: ${activity.status}`
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const result = await env["evergreen0-db"].prepare(`
        UPDATE activities 
        SET status = 'rejected', 
            updated_at = CURRENT_TIMESTAMP,
            coordinator_feedback = ?
        WHERE id = ?
      `).bind(rejectionReason, activityId).run();
      if (result.success) {
        await env["evergreen0-db"].prepare(`
          INSERT INTO activity_approvals (id, activity_id, action, performed_by, performed_at, notes)
          VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, ?)
        `).bind(
          crypto.randomUUID(),
          activityId,
          "reject",
          user.id,
          rejectionReason
        ).run();
        return new Response(JSON.stringify({
          message: "Activity rejected",
          activityId,
          newStatus: "rejected",
          rejectionReason
        }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      } else {
        return new Response(JSON.stringify({ error: "Failed to reject activity" }), {
          status: 500,
          headers: { "Content-Type": "application/json" }
        });
      }
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  return null;
}
__name(handleApprovalRoutes, "handleApprovalRoutes");

// backend/src/reports/report.routes.ts
init_modules_watch_stub();
async function handleReportRoutes(req, env) {
  return null;
}
__name(handleReportRoutes, "handleReportRoutes");

// backend/src/comments/comment.routes.ts
init_modules_watch_stub();
async function handleCommentRoutes(req, env) {
  return null;
}
__name(handleCommentRoutes, "handleCommentRoutes");

// backend/src/routes/phase6/survey-assignment.routes.ts
init_modules_watch_stub();
init_auth_helper();
async function handleSurveyAssignmentRoutes(req, env) {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;
  console.log(`Survey Assignment Route: ${method} ${path}`);
  if (path === "/api/survey-assignments/volunteer" && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["volunteer"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const userPilot = await env["evergreen0-db"].prepare(`
        SELECT pilot_id FROM user_pilots WHERE user_id = ?
      `).bind(user.id).first();
      if (!userPilot) {
        return new Response(JSON.stringify({
          message: "Volunteer not assigned to any pilot",
          assignments: []
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      const assignments = await env["evergreen0-db"].prepare(`
        SELECT 
          sa.id,
          sa.survey_template_id,
          sa.due_date,
          sa.status,
          sa.created_at,
          sa.assigned_to_user_id,
          sa.assigned_to_pilot_id,
          sa.completed_at,
          st.name as survey_name,
          st.description as survey_description,
          st.survey_type,
          st.survey_period,
          st.pilot_id,
          p.name as pilot_name,
          u.full_name as assigned_by_name,
          CASE 
            WHEN sa.assigned_to_user_id = ? THEN 'volunteer_personal'
            WHEN sa.assigned_to_pilot_id = ? THEN 'student_survey'
          END as assignment_type
        FROM survey_assignments sa
        LEFT JOIN survey_templates st ON sa.survey_template_id = st.id
        LEFT JOIN pilots p ON st.pilot_id = p.id
        LEFT JOIN users u ON sa.assigned_by_user_id = u.id
        WHERE (
          (sa.assigned_to_user_id = ?)  -- Volunteer's personal surveys
          OR 
          (sa.assigned_to_pilot_id = ? AND st.survey_type = 'student')  -- Student surveys for their pilot
        )
        AND sa.status IN ('assigned', 'in_progress', 'completed')
        AND st.deleted_at IS NULL
        ORDER BY 
          CASE 
            WHEN sa.status = 'in_progress' THEN 1
            WHEN sa.status = 'assigned' THEN 2
            WHEN sa.status = 'completed' THEN 3
            ELSE 4
          END,
          sa.due_date ASC
      `).bind(user.id, userPilot.pilot_id, user.id, userPilot.pilot_id).all();
      return new Response(JSON.stringify(assignments.results), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error in /api/survey-assignments/volunteer:", error);
      return new Response(JSON.stringify({
        error: "Failed to fetch assignments",
        details: error.message
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.startsWith("/api/survey-assignments/") && method === "GET") {
    const pathParts = path.split("/");
    const assignmentId = pathParts[pathParts.length - 1];
    const specialRoutes = ["volunteer", "coordinator", "student", "admin", "overview", "start", "submit-response", "student-responses", "bulk-activate", "bulk-assign-pre", "auto-assign-pre", "auto-assign-on-join", "assign-student", "manual-assign-post"];
    if (specialRoutes.includes(assignmentId) || assignmentId.includes("?")) {
      return null;
    }
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      console.log(`Fetching assignment ${assignmentId} for user ${user.id}`);
      const assignment = await env["evergreen0-db"].prepare(`
        SELECT 
          sa.*,
          st.name as survey_name,
          st.description as survey_description,
          st.survey_type,
          st.survey_period,
          st.pilot_id,
          p.name as pilot_name,
          u.full_name as assigned_by_name,
          uv.full_name as volunteer_name
        FROM survey_assignments sa
        LEFT JOIN survey_templates st ON sa.survey_template_id = st.id
        LEFT JOIN pilots p ON st.pilot_id = p.id
        LEFT JOIN users u ON sa.assigned_by_user_id = u.id
        LEFT JOIN users uv ON sa.assigned_to_user_id = uv.id
        WHERE sa.id = ?
          AND st.deleted_at IS NULL
      `).bind(assignmentId).first();
      if (!assignment) {
        console.log(`Assignment ${assignmentId} not found`);
        return new Response(JSON.stringify({ error: "Assignment not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      const assgn = assignment;
      const surveyType = assgn.survey_type;
      const isAssignedToUser = assgn.assigned_to_user_id === user.id;
      const userRoles = Array.isArray(user.roles) ? user.roles : [user.role];
      const isAdmin = userRoles.includes("admin");
      const isCoordinator = userRoles.includes("coordinator");
      const isVolunteer = userRoles.includes("volunteer");
      let hasAccess = false;
      if (surveyType === "volunteer" && isAssignedToUser) {
        hasAccess = true;
      } else if (surveyType === "student" && isVolunteer) {
        const volunteerPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first();
        hasAccess = volunteerPilot && volunteerPilot.pilot_id === assgn.pilot_id;
      } else if (isAdmin) {
        hasAccess = true;
      } else if (isCoordinator && surveyType === "student") {
        const userPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first();
        hasAccess = userPilot && userPilot.pilot_id === assgn.pilot_id;
      }
      if (!hasAccess) {
        return new Response(JSON.stringify({
          error: "Not authorized to view this assignment"
        }), {
          status: 403,
          headers: { "Content-Type": "application/json" }
        });
      }
      const questions = await env["evergreen0-db"].prepare(`
        SELECT 
          id,
          survey_template_id,
          question_text,
          question_type,
          order_index,
          is_required,
          options,
          validation_rules
        FROM survey_questions 
        WHERE survey_template_id = ? 
          AND deleted_at IS NULL
        ORDER BY order_index
      `).bind(assgn.survey_template_id).all();
      let completed_at = null;
      let completed = false;
      let response_id = null;
      if (surveyType === "volunteer" && assgn.assigned_to_user_id) {
        const volunteerResponse = await env["evergreen0-db"].prepare(`
          SELECT id, submitted_at FROM volunteer_survey_responses 
          WHERE volunteer_id = ? 
            AND survey_template_id = ?
            AND pilot_id = ?
        `).bind(user.id, assgn.survey_template_id, assgn.pilot_id).first();
        if (volunteerResponse) {
          completed = true;
          completed_at = volunteerResponse.submitted_at;
          response_id = volunteerResponse.id;
        }
      } else if (surveyType === "student") {
        const studentResponse = await env["evergreen0-db"].prepare(`
          SELECT id, submitted_at FROM student_survey_responses 
          WHERE submitted_by = ? 
            AND survey_template_id = ?
            AND pilot_id = ?
        `).bind(user.id, assgn.survey_template_id, assgn.pilot_id).first();
        if (studentResponse) {
          completed = true;
          completed_at = studentResponse.submitted_at;
          response_id = studentResponse.id;
        }
      }
      const assignmentWithCompleted = {
        ...assgn,
        completed
      };
      return new Response(JSON.stringify({
        assignment: assignmentWithCompleted,
        questions: questions.results,
        completed,
        completed_at,
        response_id,
        can_edit: !completed
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error(`Error in GET /api/survey-assignments/${assignmentId}:`, error);
      console.error("Error stack:", error.stack);
      return new Response(JSON.stringify({
        error: "Failed to fetch assignment",
        message: error.message
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/survey-assignments/submit-response" && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["volunteer"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const body = await req.json();
      const { assignment_id, responses } = body;
      if (!assignment_id || !responses) {
        return new Response(JSON.stringify({
          error: "assignment_id and responses are required"
        }), { status: 400, headers: { "Content-Type": "application/json" } });
      }
      const assignment = await env["evergreen0-db"].prepare(`
        SELECT sa.*, st.survey_type, st.pilot_id 
        FROM survey_assignments sa
        JOIN survey_templates st ON sa.survey_template_id = st.id
        WHERE sa.id = ?
      `).bind(assignment_id).first();
      if (!assignment) {
        return new Response(JSON.stringify({ error: "Assignment not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      const assgn = assignment;
      const surveyType = assgn.survey_type;
      if (assgn.assigned_to_user_id === user.id) {
      } else if (assgn.assigned_to_pilot_id) {
        const volunteerPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first();
        if (!volunteerPilot || volunteerPilot.pilot_id !== assgn.pilot_id) {
          return new Response(JSON.stringify({
            error: "Not authorized to submit this survey"
          }), { status: 403, headers: { "Content-Type": "application/json" } });
        }
      } else {
        return new Response(JSON.stringify({
          error: "Not authorized to submit this survey"
        }), { status: 403, headers: { "Content-Type": "application/json" } });
      }
      const pilotId = assgn.assigned_to_pilot_id || assgn.pilot_id;
      if (surveyType === "volunteer" && assgn.assigned_to_user_id) {
        const existingResponse = await env["evergreen0-db"].prepare(`
          SELECT id FROM volunteer_survey_responses 
          WHERE volunteer_id = ? 
            AND survey_template_id = ?
            AND pilot_id = ?
        `).bind(user.id, assgn.survey_template_id, pilotId).first();
        if (existingResponse) {
          return new Response(JSON.stringify({
            error: "Survey already submitted. Cannot edit after submission."
          }), { status: 400, headers: { "Content-Type": "application/json" } });
        }
      } else if (surveyType === "student") {
        const existingResponse = await env["evergreen0-db"].prepare(`
          SELECT id FROM student_survey_responses 
          WHERE submitted_by = ? 
            AND survey_template_id = ?
            AND pilot_id = ?
        `).bind(user.id, assgn.survey_template_id, pilotId).first();
        if (existingResponse) {
          return new Response(JSON.stringify({
            error: "Student survey already submitted. Cannot edit after submission."
          }), { status: 400, headers: { "Content-Type": "application/json" } });
        }
      }
      const responseId = crypto.randomUUID();
      const submittedAt = (/* @__PURE__ */ new Date()).toISOString();
      if (surveyType === "volunteer" && assgn.assigned_to_user_id) {
        await env["evergreen0-db"].prepare(`
          INSERT INTO volunteer_survey_responses (
            id, volunteer_id, pilot_id, survey_template_id, submitted_at
          ) VALUES (?, ?, ?, ?, ?)
        `).bind(
          responseId,
          user.id,
          pilotId,
          assgn.survey_template_id,
          submittedAt
        ).run();
        const answerStatements = [];
        for (const [questionId, answer] of Object.entries(responses)) {
          if (questionId !== "total_students") {
            const answerId = crypto.randomUUID();
            answerStatements.push(
              env["evergreen0-db"].prepare(`
                INSERT INTO volunteer_survey_answers (id, survey_response_id, question_id, answer)
                VALUES (?, ?, ?, ?)
              `).bind(answerId, responseId, questionId, JSON.stringify(answer))
            );
          }
        }
        if (answerStatements.length > 0) {
          await env["evergreen0-db"].batch(answerStatements);
        }
        await env["evergreen0-db"].prepare(`
          UPDATE survey_assignments 
          SET status = 'completed', 
              completed_at = ?,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).bind(submittedAt, assignment_id).run();
      } else if (surveyType === "student") {
        const totalStudents = responses.total_students || 0;
        await env["evergreen0-db"].prepare(`
          INSERT INTO student_survey_responses (
            id, pilot_id, survey_template_id, submitted_by, total_students, submitted_at
          ) VALUES (?, ?, ?, ?, ?, ?)
        `).bind(
          responseId,
          pilotId,
          assgn.survey_template_id,
          user.id,
          // submitted_by
          totalStudents,
          submittedAt
        ).run();
        const answerStatements = [];
        for (const [questionId, answer] of Object.entries(responses)) {
          if (questionId !== "total_students") {
            const answerId = crypto.randomUUID();
            answerStatements.push(
              env["evergreen0-db"].prepare(`
                INSERT INTO student_survey_answers (id, survey_response_id, question_id, answer)
                VALUES (?, ?, ?, ?)
              `).bind(answerId, responseId, questionId, JSON.stringify(answer))
            );
          }
        }
        if (answerStatements.length > 0) {
          await env["evergreen0-db"].batch(answerStatements);
        }
        if (assgn.assigned_to_user_id === user.id) {
          await env["evergreen0-db"].prepare(`
            UPDATE survey_assignments 
            SET status = 'completed', 
                completed_at = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `).bind(submittedAt, assignment_id).run();
        }
      }
      return new Response(JSON.stringify({
        message: "Survey submitted successfully",
        response_id: responseId,
        submitted_at: submittedAt,
        assignment_id
      }), {
        status: 201,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error in /api/survey-assignments/submit-response:", error);
      return new Response(JSON.stringify({
        error: "Failed to submit survey",
        message: error.message
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/survey-assignments/coordinator/student" && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["coordinator", "admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const userPilot = await env["evergreen0-db"].prepare(`
        SELECT pilot_id FROM user_pilots WHERE user_id = ?
      `).bind(user.id).first();
      if (!userPilot) {
        return new Response(JSON.stringify({
          error: "Coordinator not assigned to any pilot"
        }), { status: 400, headers: { "Content-Type": "application/json" } });
      }
      const assignments = await env["evergreen0-db"].prepare(`
        SELECT 
          sa.id,
          sa.survey_template_id,
          sa.assigned_to_pilot_id,
          sa.due_date,
          sa.status,
          sa.created_at,
          sa.completed_at,
          st.name as survey_name,
          st.description as survey_description,
          st.survey_type,
          st.survey_period,
          p.name as pilot_name,
          u.full_name as assigned_by_name,
          COUNT(DISTINCT sr.id) as response_count
        FROM survey_assignments sa
        LEFT JOIN survey_templates st ON sa.survey_template_id = st.id
        LEFT JOIN pilots p ON st.pilot_id = p.id
        LEFT JOIN users u ON sa.assigned_by_user_id = u.id
        LEFT JOIN student_survey_responses sr ON sa.id = sr.assignment_id
        WHERE sa.assigned_to_pilot_id = ?
          AND st.survey_type = 'student'
          AND st.deleted_at IS NULL
        GROUP BY sa.id, sa.survey_template_id, sa.assigned_to_pilot_id, sa.due_date, 
                 sa.status, sa.created_at, sa.completed_at, st.name, st.description, 
                 st.survey_type, st.survey_period, p.name, u.full_name
        ORDER BY sa.due_date ASC
      `).bind(userPilot.pilot_id).all();
      return new Response(JSON.stringify(assignments.results), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error in /api/survey-assignments/coordinator/student:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/survey-assignments/auto-assign-pre" && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["admin", "coordinator"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user: adminUser } = auth;
      const body = await req.json();
      const { volunteer_id, pilot_id } = body;
      if (!volunteer_id || !pilot_id) {
        return new Response(JSON.stringify({
          error: "volunteer_id and pilot_id are required"
        }), { status: 400, headers: { "Content-Type": "application/json" } });
      }
      const preSurveyTemplate = await env["evergreen0-db"].prepare(`
        SELECT id FROM survey_templates 
        WHERE pilot_id = ? 
          AND survey_type = 'volunteer' 
          AND survey_period = 'pre_pilot'
          AND deleted_at IS NULL
        LIMIT 1
      `).bind(pilot_id).first();
      if (!preSurveyTemplate) {
        return new Response(JSON.stringify({
          error: "No pre-survey template found for this pilot"
        }), { status: 404, headers: { "Content-Type": "application/json" } });
      }
      const existingAssignment = await env["evergreen0-db"].prepare(`
        SELECT id FROM survey_assignments 
        WHERE assigned_to_user_id = ? 
          AND survey_template_id = ?
          AND status != 'completed'
      `).bind(volunteer_id, preSurveyTemplate.id).first();
      if (existingAssignment) {
        return new Response(JSON.stringify({
          message: "Pre-survey already assigned to this volunteer",
          assignment_id: existingAssignment.id
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      const dueDate = /* @__PURE__ */ new Date();
      dueDate.setDate(dueDate.getDate() + 7);
      const assignmentId = crypto.randomUUID();
      await env["evergreen0-db"].prepare(`
        INSERT INTO survey_assignments (
          id, survey_template_id, assigned_to_user_id, assigned_to_pilot_id, assigned_by_user_id,
          due_date, status, created_at, updated_at, completed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL)
      `).bind(
        assignmentId,
        preSurveyTemplate.id,
        volunteer_id,
        pilot_id,
        adminUser.id,
        dueDate.toISOString().split("T")[0],
        "assigned"
      ).run();
      const studentTemplates = await env["evergreen0-db"].prepare(`
        SELECT id FROM survey_templates 
        WHERE pilot_id = ? 
          AND survey_type = 'student'
          AND deleted_at IS NULL
      `).bind(pilot_id).all();
      const studentAssignmentIds = [];
      for (const template of studentTemplates.results) {
        const existingStudentAssignment = await env["evergreen0-db"].prepare(`
          SELECT id FROM survey_assignments 
          WHERE assigned_to_pilot_id = ? 
            AND survey_template_id = ?
            AND status != 'completed'
        `).bind(pilot_id, template.id).first();
        if (!existingStudentAssignment) {
          const studentAssignmentId = crypto.randomUUID();
          await env["evergreen0-db"].prepare(`
            INSERT INTO survey_assignments (
              id, survey_template_id, assigned_to_pilot_id, assigned_by_user_id,
              due_date, status, created_at, updated_at, completed_at
            ) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL)
          `).bind(
            studentAssignmentId,
            template.id,
            pilot_id,
            adminUser.id,
            dueDate.toISOString().split("T")[0],
            "assigned"
          ).run();
          studentAssignmentIds.push(studentAssignmentId);
        }
      }
      return new Response(JSON.stringify({
        message: "Pre-survey assigned successfully",
        assignment_id: assignmentId,
        student_assignment_ids: studentAssignmentIds,
        due_date: dueDate.toISOString().split("T")[0],
        status: "assigned"
      }), {
        status: 201,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error in /api/survey-assignments/auto-assign-pre:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/survey-assignments/manual-assign-post" && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user: adminUser } = auth;
      const body = await req.json();
      const { volunteer_id, pilot_id, due_date_days = 7 } = body;
      if (!volunteer_id || !pilot_id) {
        return new Response(JSON.stringify({
          error: "volunteer_id and pilot_id are required"
        }), { status: 400, headers: { "Content-Type": "application/json" } });
      }
      const postSurveyTemplate = await env["evergreen0-db"].prepare(`
        SELECT id FROM survey_templates 
        WHERE pilot_id = ? 
          AND survey_type = 'volunteer' 
          AND survey_period = 'post_pilot'
          AND deleted_at IS NULL
        LIMIT 1
      `).bind(pilot_id).first();
      if (!postSurveyTemplate) {
        return new Response(JSON.stringify({
          error: "No post-survey template found for this pilot"
        }), { status: 404, headers: { "Content-Type": "application/json" } });
      }
      const dueDate = /* @__PURE__ */ new Date();
      dueDate.setDate(dueDate.getDate() + parseInt(due_date_days.toString()));
      const assignmentId = crypto.randomUUID();
      await env["evergreen0-db"].prepare(`
        INSERT INTO survey_assignments (
          id, survey_template_id, assigned_to_user_id, assigned_by_user_id,
          due_date, status, created_at, updated_at, completed_at
        ) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL)
      `).bind(
        assignmentId,
        postSurveyTemplate.id,
        volunteer_id,
        adminUser.id,
        dueDate.toISOString().split("T")[0],
        "assigned"
      ).run();
      return new Response(JSON.stringify({
        message: "Post-survey assigned successfully",
        assignment_id: assignmentId,
        due_date: dueDate.toISOString().split("T")[0]
      }), {
        status: 201,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error in /api/survey-assignments/manual-assign-post:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/survey-assignments/assign-student" && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["admin", "coordinator"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user: adminUser } = auth;
      const body = await req.json();
      const { pilot_id, survey_template_id, due_date_days = 7 } = body;
      if (!pilot_id || !survey_template_id) {
        return new Response(JSON.stringify({
          error: "pilot_id and survey_template_id are required"
        }), { status: 400, headers: { "Content-Type": "application/json" } });
      }
      const template = await env["evergreen0-db"].prepare(`
        SELECT id, survey_type FROM survey_templates 
        WHERE id = ? 
          AND survey_type = 'student'
          AND deleted_at IS NULL
      `).bind(survey_template_id).first();
      if (!template) {
        return new Response(JSON.stringify({
          error: "Student survey template not found"
        }), { status: 404, headers: { "Content-Type": "application/json" } });
      }
      const existingAssignment = await env["evergreen0-db"].prepare(`
        SELECT id FROM survey_assignments 
        WHERE assigned_to_pilot_id = ? 
          AND survey_template_id = ?
          AND status != 'completed'
      `).bind(pilot_id, survey_template_id).first();
      if (existingAssignment) {
        return new Response(JSON.stringify({
          message: "Student survey already assigned to this pilot",
          assignment_id: existingAssignment.id
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      const dueDate = /* @__PURE__ */ new Date();
      dueDate.setDate(dueDate.getDate() + parseInt(due_date_days.toString()));
      const assignmentId = crypto.randomUUID();
      await env["evergreen0-db"].prepare(`
        INSERT INTO survey_assignments (
          id, survey_template_id, assigned_to_pilot_id, assigned_by_user_id,
          due_date, status, created_at, updated_at, completed_at
        ) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL)
      `).bind(
        assignmentId,
        survey_template_id,
        pilot_id,
        adminUser.id,
        dueDate.toISOString().split("T")[0],
        "assigned"
      ).run();
      return new Response(JSON.stringify({
        message: "Student survey assigned successfully",
        assignment_id: assignmentId,
        due_date: dueDate.toISOString().split("T")[0]
      }), {
        status: 201,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error in /api/survey-assignments/assign-student:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/survey-assignments/bulk-assign-pre" && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user: adminUser } = auth;
      const body = await req.json();
      const { pilot_id } = body;
      if (!pilot_id) {
        return new Response(JSON.stringify({
          error: "pilot_id is required"
        }), { status: 400, headers: { "Content-Type": "application/json" } });
      }
      const preSurveyTemplate = await env["evergreen0-db"].prepare(`
        SELECT id FROM survey_templates 
        WHERE pilot_id = ? 
          AND survey_type = 'volunteer' 
          AND survey_period = 'pre_pilot'
          AND deleted_at IS NULL
        LIMIT 1
      `).bind(pilot_id).first();
      if (!preSurveyTemplate) {
        return new Response(JSON.stringify({
          error: "No pre-survey template found for this pilot"
        }), { status: 404, headers: { "Content-Type": "application/json" } });
      }
      const volunteers = await env["evergreen0-db"].prepare(`
        SELECT u.id as user_id
        FROM users u
        INNER JOIN user_roles ur ON u.id = ur.user_id
        INNER JOIN roles r ON ur.role_id = r.id
        INNER JOIN user_pilots up ON u.id = up.user_id
        WHERE r.name = 'volunteer' 
          AND up.pilot_id = ?
          AND u.deleted_at IS NULL
      `).bind(pilot_id).all();
      const results = {
        assigned: 0,
        already_assigned: 0,
        errors: 0,
        assignments: [],
        student_assignments: []
      };
      const dueDate = /* @__PURE__ */ new Date();
      dueDate.setDate(dueDate.getDate() + 7);
      const dueDateStr = dueDate.toISOString().split("T")[0];
      const studentTemplates = await env["evergreen0-db"].prepare(`
        SELECT id FROM survey_templates 
        WHERE pilot_id = ? 
          AND survey_type = 'student'
          AND deleted_at IS NULL
      `).bind(pilot_id).all();
      for (const template of studentTemplates.results) {
        const existingStudentAssignment = await env["evergreen0-db"].prepare(`
          SELECT id FROM survey_assignments 
          WHERE assigned_to_pilot_id = ? 
            AND survey_template_id = ?
            AND status != 'completed'
        `).bind(pilot_id, template.id).first();
        if (!existingStudentAssignment) {
          const studentAssignmentId = crypto.randomUUID();
          await env["evergreen0-db"].prepare(`
            INSERT INTO survey_assignments (
              id, survey_template_id, assigned_to_pilot_id, assigned_by_user_id,
              due_date, status, created_at, updated_at, completed_at
            ) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL)
          `).bind(
            studentAssignmentId,
            template.id,
            pilot_id,
            adminUser.id,
            dueDateStr,
            "assigned"
          ).run();
          results.student_assignments.push(studentAssignmentId);
        }
      }
      for (const volunteer of volunteers.results) {
        try {
          const existing = await env["evergreen0-db"].prepare(`
            SELECT id FROM survey_assignments 
            WHERE assigned_to_user_id = ? 
              AND survey_template_id = ?
              AND status != 'completed'
          `).bind(volunteer.user_id, preSurveyTemplate.id).first();
          if (existing) {
            results.already_assigned++;
            continue;
          }
          const assignmentId = crypto.randomUUID();
          await env["evergreen0-db"].prepare(`
            INSERT INTO survey_assignments (
              id, survey_template_id, assigned_to_user_id, assigned_to_pilot_id, assigned_by_user_id,
              due_date, status, created_at, updated_at, completed_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL)
          `).bind(
            assignmentId,
            preSurveyTemplate.id,
            volunteer.user_id,
            pilot_id,
            adminUser.id,
            dueDateStr,
            "assigned"
          ).run();
          results.assigned++;
          results.assignments.push(assignmentId);
        } catch (error) {
          results.errors++;
          console.error(`Error assigning survey to volunteer ${volunteer.user_id}:`, error);
        }
      }
      return new Response(JSON.stringify({
        message: `Pre-surveys assigned successfully`,
        ...results,
        due_date: dueDateStr
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error in /api/survey-assignments/bulk-assign-pre:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.startsWith("/api/survey-assignments/") && method === "PUT") {
    const pathParts = path.split("/");
    const assignmentId = pathParts[pathParts.length - 1];
    if (assignmentId.includes("?") || assignmentId === "submit-response") {
      return null;
    }
    try {
      const auth = await authenticateAndAuthorize(req, env, ["admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const body = await req.json();
      const assignment = await env["evergreen0-db"].prepare(`
        SELECT id, status FROM survey_assignments WHERE id = ?
      `).bind(assignmentId).first();
      if (!assignment) {
        return new Response(JSON.stringify({ error: "Assignment not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      const currentStatus = assignment.status;
      const newStatus = body.status;
      if (newStatus) {
        if (currentStatus === "completed" && newStatus !== "completed") {
          return new Response(JSON.stringify({
            error: "Cannot modify completed survey"
          }), { status: 400, headers: { "Content-Type": "application/json" } });
        }
      }
      const updates = [];
      const params = [];
      if (body.due_date) {
        updates.push("due_date = ?");
        params.push(body.due_date);
      }
      if (body.status) {
        updates.push("status = ?");
        params.push(body.status);
      }
      if (body.completed_at) {
        updates.push("completed_at = ?");
        params.push(body.completed_at);
      }
      if (updates.length === 0) {
        return new Response(JSON.stringify({
          error: "No updates provided"
        }), { status: 400, headers: { "Content-Type": "application/json" } });
      }
      updates.push("updated_at = CURRENT_TIMESTAMP");
      params.push(assignmentId);
      await env["evergreen0-db"].prepare(`
        UPDATE survey_assignments 
        SET ${updates.join(", ")}
        WHERE id = ?
      `).bind(...params).run();
      return new Response(JSON.stringify({
        message: "Assignment updated successfully"
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error in PUT /api/survey-assignments/:id:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/survey-assignments/auto-assign-on-join" && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["admin", "coordinator"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user: adminUser } = auth;
      const body = await req.json();
      const { volunteer_id, pilot_id } = body;
      if (!volunteer_id || !pilot_id) {
        return new Response(JSON.stringify({
          error: "volunteer_id and pilot_id are required"
        }), { status: 400, headers: { "Content-Type": "application/json" } });
      }
      const preSurveyTemplate = await env["evergreen0-db"].prepare(`
        SELECT id FROM survey_templates 
        WHERE pilot_id = ? 
          AND survey_type = 'volunteer' 
          AND survey_period = 'pre_pilot'
          AND deleted_at IS NULL
        LIMIT 1
      `).bind(pilot_id).first();
      if (!preSurveyTemplate) {
        return new Response(JSON.stringify({
          error: "No pre-survey template found for this pilot"
        }), { status: 404, headers: { "Content-Type": "application/json" } });
      }
      const existingAssignment = await env["evergreen0-db"].prepare(`
        SELECT id FROM survey_assignments 
        WHERE assigned_to_user_id = ? 
          AND survey_template_id = ?
          AND status != 'completed'
      `).bind(volunteer_id, preSurveyTemplate.id).first();
      if (existingAssignment) {
        return new Response(JSON.stringify({
          message: "Pre-survey already assigned to this volunteer",
          assignment_id: existingAssignment.id
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      const dueDate = /* @__PURE__ */ new Date();
      dueDate.setDate(dueDate.getDate() + 7);
      const assignmentId = crypto.randomUUID();
      await env["evergreen0-db"].prepare(`
        INSERT INTO survey_assignments (
          id, survey_template_id, assigned_to_user_id, assigned_by_user_id,
          due_date, status, created_at, updated_at, completed_at
        ) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL)
      `).bind(
        assignmentId,
        preSurveyTemplate.id,
        volunteer_id,
        adminUser.id,
        dueDate.toISOString().split("T")[0],
        "assigned"
      ).run();
      return new Response(JSON.stringify({
        message: "Pre-survey auto-assigned successfully on pilot join",
        assignment_id: assignmentId,
        due_date: dueDate.toISOString().split("T")[0]
      }), {
        status: 201,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error in /api/survey-assignments/auto-assign-on-join:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/survey-assignments/start" && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["volunteer"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const body = await req.json();
      const { assignment_id } = body;
      if (!assignment_id) {
        return new Response(JSON.stringify({
          error: "assignment_id is required"
        }), { status: 400, headers: { "Content-Type": "application/json" } });
      }
      const assignment = await env["evergreen0-db"].prepare(`
        SELECT id, status, survey_template_id, assigned_to_user_id, assigned_to_pilot_id
        FROM survey_assignments 
        WHERE id = ?
      `).bind(assignment_id).first();
      if (!assignment) {
        return new Response(JSON.stringify({
          error: "Assignment not found"
        }), { status: 404, headers: { "Content-Type": "application/json" } });
      }
      const assgn = assignment;
      if (assgn.assigned_to_user_id === user.id) {
      } else if (assgn.assigned_to_pilot_id) {
        const volunteerPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first();
        if (!volunteerPilot || volunteerPilot.pilot_id !== assgn.assigned_to_pilot_id) {
          return new Response(JSON.stringify({
            error: "Not authorized to start this survey"
          }), { status: 403, headers: { "Content-Type": "application/json" } });
        }
      } else {
        return new Response(JSON.stringify({
          error: "Not authorized to start this survey"
        }), { status: 403, headers: { "Content-Type": "application/json" } });
      }
      if (assgn.status === "completed") {
        return new Response(JSON.stringify({
          error: "Cannot start completed survey"
        }), { status: 400, headers: { "Content-Type": "application/json" } });
      }
      await env["evergreen0-db"].prepare(`
        UPDATE survey_assignments 
        SET status = 'in_progress', updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).bind(assignment_id).run();
      return new Response(JSON.stringify({
        message: "Survey marked as in progress",
        assignment_id,
        status: "in_progress"
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error in /api/survey-assignments/start:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/survey-assignments/student-responses" && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["volunteer"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const userPilot = await env["evergreen0-db"].prepare(`
        SELECT pilot_id FROM user_pilots WHERE user_id = ?
      `).bind(user.id).first();
      if (!userPilot) {
        return new Response(JSON.stringify({
          message: "Volunteer not assigned to any pilot",
          responses: []
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      const responses = await env["evergreen0-db"].prepare(`
        SELECT 
          sr.id,
          sr.assignment_id,
          sr.submitted_at,
          sa.survey_template_id,
          sa.status as assignment_status,
          sa.completed_at,
          st.name as survey_name,
          st.description as survey_description,
          st.survey_period
        FROM student_survey_responses sr
        JOIN survey_assignments sa ON sr.assignment_id = sa.id
        JOIN survey_templates st ON sa.survey_template_id = st.id
        WHERE sr.submitted_by = ?
          AND sr.pilot_id = ?
        ORDER BY sr.submitted_at DESC
      `).bind(user.id, userPilot.pilot_id).all();
      return new Response(JSON.stringify(responses.results), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error in /api/survey-assignments/student-responses:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/survey-assignments/bulk-activate" && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["admin", "coordinator"]);
      if (auth.errorResponse) return auth.errorResponse;
      const body = await req.json();
      const { assignment_ids } = body;
      if (!assignment_ids || !Array.isArray(assignment_ids) || assignment_ids.length === 0) {
        return new Response(JSON.stringify({
          error: "assignment_ids array is required"
        }), { status: 400, headers: { "Content-Type": "application/json" } });
      }
      const placeholders = assignment_ids.map(() => "?").join(",");
      const params = ["assigned", ...assignment_ids];
      await env["evergreen0-db"].prepare(`
        UPDATE survey_assignments 
        SET status = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id IN (${placeholders})
          AND status = 'pending'
      `).bind(...params).run();
      const updated = await env["evergreen0-db"].prepare(`
        SELECT changes() as count
      `).first();
      return new Response(JSON.stringify({
        message: "Assignments activated successfully",
        activated_count: updated.count,
        total_requested: assignment_ids.length
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error in /api/survey-assignments/bulk-activate:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/survey-assignments/admin/overview" && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const overview = await env["evergreen0-db"].prepare(`
        SELECT 
          st.survey_type,
          sa.status,
          COUNT(*) as count,
          AVG(julianday(sa.due_date) - julianday(sa.created_at)) as avg_days_until_due,
          SUM(CASE WHEN sa.completed_at IS NOT NULL THEN 1 ELSE 0 END) as completed_count
        FROM survey_assignments sa
        JOIN survey_templates st ON sa.survey_template_id = st.id
        WHERE st.deleted_at IS NULL
        GROUP BY st.survey_type, sa.status
        ORDER BY st.survey_type, sa.status
      `).all();
      return new Response(JSON.stringify(overview.results), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error in /api/survey-assignments/admin/overview:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  return null;
}
__name(handleSurveyAssignmentRoutes, "handleSurveyAssignmentRoutes");

// backend/src/routes/phase6/pilot.routes.ts
init_modules_watch_stub();
init_jwt();
async function handlePilotRoutes(req, env) {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return new Response(JSON.stringify({ error: "Authorization header required" }), {
      status: 401,
      headers: { "Content-Type": "application/json" }
    });
  }
  const token = authHeader.substring(7);
  const authResult = await verifyAndGetUser(token, env.JWT_SECRET, env["evergreen0-db"]);
  if (!authResult.success) {
    return new Response(JSON.stringify({ error: authResult.error || "Authentication failed" }), {
      status: 401,
      headers: { "Content-Type": "application/json" }
    });
  }
  const user = authResult.user;
  function requireRole(requiredRoles) {
    return requiredRoles.some((role) => user.roles.includes(role));
  }
  __name(requireRole, "requireRole");
  if (path === "/api/pilots" && method === "GET") {
    if (!requireRole(["admin"])) {
      return new Response(JSON.stringify({ error: "Admin access required" }), {
        status: 403,
        headers: { "Content-Type": "application/json" }
      });
    }
    try {
      const pilots = await env["evergreen0-db"].prepare(`
          SELECT 
            id, name, description, start_date, end_date, status,
            created_by, created_at, updated_at, deleted_at
          FROM pilots 
          WHERE deleted_at IS NULL
          ORDER BY created_at DESC
        `).all();
      return new Response(JSON.stringify({
        success: true,
        data: pilots.results,
        count: pilots.results.length,
        message: pilots.results.length > 0 ? "Pilots retrieved successfully" : "No pilots found"
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error fetching pilots:", error);
      return new Response(JSON.stringify({
        success: false,
        error: "Failed to fetch pilots"
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/pilots" && method === "POST") {
    if (!requireRole(["admin"])) {
      return new Response(JSON.stringify({ error: "Admin access required" }), {
        status: 403,
        headers: { "Content-Type": "application/json" }
      });
    }
    try {
      const body = await req.json();
      if (!body.name || !body.start_date || !body.end_date) {
        return new Response(JSON.stringify({
          success: false,
          error: "Missing required fields: name, start_date, end_date"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(body.start_date) || !dateRegex.test(body.end_date)) {
        return new Response(JSON.stringify({
          success: false,
          error: "Invalid date format. Use YYYY-MM-DD"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (new Date(body.end_date) <= new Date(body.start_date)) {
        return new Response(JSON.stringify({
          success: false,
          error: "End date must be after start date"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const pilotId = crypto.randomUUID();
      const result = await env["evergreen0-db"].prepare(`
          INSERT INTO pilots (
            id, name, description, start_date, end_date, status,
            created_by, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `).bind(
        pilotId,
        body.name,
        body.description || "",
        body.start_date,
        body.end_date,
        body.status || "draft",
        user.id
        // Set created_by to the current user's ID
      ).run();
      const createdPilot = await env["evergreen0-db"].prepare("SELECT * FROM pilots WHERE id = ?").bind(pilotId).first();
      return new Response(JSON.stringify({
        success: true,
        data: createdPilot,
        message: "Pilot created successfully"
      }), {
        status: 201,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error creating pilot:", error);
      return new Response(JSON.stringify({
        success: false,
        error: "Failed to create pilot"
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/pilots\/[^\/]+$/) && method === "GET") {
    if (!requireRole(["admin"])) {
      return new Response(JSON.stringify({ error: "Admin access required" }), {
        status: 403,
        headers: { "Content-Type": "application/json" }
      });
    }
    const id = path.split("/").pop();
    try {
      const pilot = await env["evergreen0-db"].prepare(`
          SELECT 
            id, name, description, start_date, end_date, status,
            created_by, created_at, updated_at, deleted_at
          FROM pilots 
          WHERE id = ? AND deleted_at IS NULL
        `).bind(id).first();
      if (!pilot) {
        return new Response(JSON.stringify({
          success: false,
          error: "Pilot not found"
        }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      return new Response(JSON.stringify({
        success: true,
        data: pilot,
        message: "Pilot retrieved successfully"
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error fetching pilot:", error);
      return new Response(JSON.stringify({
        success: false,
        error: "Failed to fetch pilot"
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/pilots\/[^\/]+$/) && method === "PUT") {
    if (!requireRole(["admin"])) {
      return new Response(JSON.stringify({ error: "Admin access required" }), {
        status: 403,
        headers: { "Content-Type": "application/json" }
      });
    }
    const id = path.split("/").pop();
    try {
      const body = await req.json();
      const existing = await env["evergreen0-db"].prepare("SELECT id FROM pilots WHERE id = ? AND deleted_at IS NULL").bind(id).first();
      if (!existing) {
        return new Response(JSON.stringify({
          success: false,
          error: "Pilot not found"
        }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (body.status && !["draft", "active", "closed"].includes(body.status)) {
        return new Response(JSON.stringify({
          success: false,
          error: "Invalid status. Must be: draft, active, or closed"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const updates = [];
      const params = [];
      if (body.name !== void 0) {
        updates.push("name = ?");
        params.push(body.name);
      }
      if (body.description !== void 0) {
        updates.push("description = ?");
        params.push(body.description);
      }
      if (body.start_date !== void 0) {
        updates.push("start_date = ?");
        params.push(body.start_date);
      }
      if (body.end_date !== void 0) {
        updates.push("end_date = ?");
        params.push(body.end_date);
      }
      if (body.status !== void 0) {
        updates.push("status = ?");
        params.push(body.status);
      }
      updates.push("updated_at = datetime('now')");
      params.push(id);
      const query = `
        UPDATE pilots 
        SET ${updates.join(", ")}
        WHERE id = ? AND deleted_at IS NULL
      `;
      await env["evergreen0-db"].prepare(query).bind(...params).run();
      const updatedPilot = await env["evergreen0-db"].prepare("SELECT * FROM pilots WHERE id = ?").bind(id).first();
      return new Response(JSON.stringify({
        success: true,
        data: updatedPilot,
        message: "Pilot updated successfully"
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error updating pilot:", error);
      return new Response(JSON.stringify({
        success: false,
        error: "Failed to update pilot"
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/pilots\/[^\/]+$/) && method === "DELETE") {
    if (!requireRole(["admin"])) {
      return new Response(JSON.stringify({ error: "Admin access required" }), {
        status: 403,
        headers: { "Content-Type": "application/json" }
      });
    }
    const id = path.split("/").pop();
    try {
      const existing = await env["evergreen0-db"].prepare("SELECT id FROM pilots WHERE id = ? AND deleted_at IS NULL").bind(id).first();
      if (!existing) {
        return new Response(JSON.stringify({
          success: false,
          error: "Pilot not found"
        }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      await env["evergreen0-db"].prepare(`
          UPDATE pilots 
          SET deleted_at = datetime('now'), updated_at = datetime('now')
          WHERE id = ?
        `).bind(id).run();
      return new Response(JSON.stringify({
        success: true,
        message: "Pilot deleted successfully"
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error deleting pilot:", error);
      return new Response(JSON.stringify({
        success: false,
        error: "Failed to delete pilot"
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  return null;
}
__name(handlePilotRoutes, "handlePilotRoutes");

// backend/src/routes/phase6/activity-template.routes.ts
init_modules_watch_stub();
init_auth_helper();
async function handleActivityTemplateRoutes(req, env) {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;
  if (path === "/api/activity-templates" && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      const templates = await env["evergreen0-db"].prepare(`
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
        `).all();
      const transformedTemplates = templates.results.map((template) => ({
        id: template.id,
        name: template.name,
        purpose: template.purpose,
        duration_minutes: template.duration_minutes,
        materials_needed: template.materials_needed,
        facilitator_notes: template.facilitator_notes,
        created_at: template.created_at,
        components: template.component_ids ? template.component_ids.split(",").map((id, index) => ({
          id,
          name: template.component_names.split(",")[index]
        })) : []
      }));
      return new Response(JSON.stringify(transformedTemplates), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/activity-templates\/[^\/]+$/) && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      const id = path.split("/").pop();
      const template = await env["evergreen0-db"].prepare(`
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
        `).bind(id).all();
      if (template.results.length === 0) {
        return new Response(JSON.stringify({ error: "Template not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      const components = template.results.filter((row) => row.component_id).map((row) => ({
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
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  return null;
}
__name(handleActivityTemplateRoutes, "handleActivityTemplateRoutes");

// backend/src/routes/phase6/activity.routes.ts
init_modules_watch_stub();
init_auth_helper();
async function handlePhase6ActivityRoutes(req, env) {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;
  function getStartOfWeek(dateString) {
    const date = new Date(dateString);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(date.setDate(diff));
    return monday.toISOString().split("T")[0];
  }
  __name(getStartOfWeek, "getStartOfWeek");
  function getEndOfWeek(dateString) {
    const date = new Date(dateString);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? 0 : 7);
    const sunday = new Date(date.setDate(diff));
    return sunday.toISOString().split("T")[0];
  }
  __name(getEndOfWeek, "getEndOfWeek");
  if (path === "/api/activities/assign" && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["coordinator", "admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const body = await req.json();
      const requiredFields = ["activity_template_id", "school_id", "volunteer_id", "scheduled_date"];
      const missingFields = requiredFields.filter((field) => !body[field]);
      if (missingFields.length > 0) {
        return new Response(JSON.stringify({
          success: false,
          error: `Missing required fields: ${missingFields.join(", ")}`
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(body.scheduled_date)) {
        return new Response(JSON.stringify({
          success: false,
          error: "Invalid date format. Use YYYY-MM-DD"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const weekStart = getStartOfWeek(body.scheduled_date);
      const weekEnd = getEndOfWeek(body.scheduled_date);
      const existingActivity = await env["evergreen0-db"].prepare(`
          SELECT id, title, scheduled_date 
          FROM activities 
          WHERE volunteer_id = ? 
            AND scheduled_date BETWEEN ? AND ?
            AND deleted_at IS NULL
          LIMIT 1
        `).bind(body.volunteer_id, weekStart, weekEnd).first();
      if (existingActivity) {
        return new Response(JSON.stringify({
          success: false,
          error: "Volunteer already assigned an activity for this week",
          details: {
            volunteer_id: body.volunteer_id,
            existing_activity_id: existingActivity.id,
            existing_activity_title: existingActivity.title,
            week_of: weekStart
          }
        }), {
          status: 409,
          headers: { "Content-Type": "application/json" }
        });
      }
      const template = await env["evergreen0-db"].prepare("SELECT name, pilot_id FROM activity_templates WHERE id = ?").bind(body.activity_template_id).first();
      if (!template) {
        return new Response(JSON.stringify({
          success: false,
          error: "Activity template not found"
        }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      const volunteerPilot = await env["evergreen0-db"].prepare(`
          SELECT up.pilot_id 
          FROM user_pilots up 
          WHERE up.user_id = ? AND up.pilot_id = ?
          LIMIT 1
        `).bind(body.volunteer_id, template.pilot_id).first();
      if (!volunteerPilot) {
        return new Response(JSON.stringify({
          success: false,
          error: "Volunteer is not assigned to the same pilot as the activity template"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const schoolPilot = await env["evergreen0-db"].prepare(`
          SELECT sp.pilot_id 
          FROM school_pilots sp 
          WHERE sp.school_id = ? AND sp.pilot_id = ?
          LIMIT 1
        `).bind(body.school_id, template.pilot_id).first();
      if (!schoolPilot) {
        return new Response(JSON.stringify({
          success: false,
          error: "School is not assigned to the same pilot as the activity template"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const activityId = crypto.randomUUID();
      const now = (/* @__PURE__ */ new Date()).toISOString();
      await env["evergreen0-db"].prepare(`
          INSERT INTO activities (
            id, volunteer_id, school_id, title, description,
            scheduled_date, status, pilot_id, activity_template_id,
            assigned_by, assigned_at, assignment_notes, 
            student_quotes, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
        activityId,
        body.volunteer_id,
        body.school_id,
        template.name,
        // Use template name as title
        body.description || "",
        body.scheduled_date,
        "draft",
        // Start as draft
        template.pilot_id,
        // Use pilot_id from template
        body.activity_template_id,
        user.id,
        // assigned_by = current user (coordinator)
        now,
        // assigned_at
        body.assignment_notes || "",
        "",
        // student_quotes (empty initially)
        now,
        // created_at
        now
        // updated_at
      ).run();
      const createdActivity = await env["evergreen0-db"].prepare(`
          SELECT 
            a.*,
            u.full_name as volunteer_name,
            s.name as school_name,
            p.name as pilot_name,
            at.name as activity_template_name,
            ab.full_name as assigned_by_name
          FROM activities a
          LEFT JOIN users u ON a.volunteer_id = u.id
          LEFT JOIN schools s ON a.school_id = s.id
          LEFT JOIN pilots p ON a.pilot_id = p.id
          LEFT JOIN activity_templates at ON a.activity_template_id = at.id
          LEFT JOIN users ab ON a.assigned_by = ab.id
          WHERE a.id = ?
        `).bind(activityId).first();
      return new Response(JSON.stringify({
        success: true,
        data: createdActivity,
        message: "Activity assigned successfully"
      }), {
        status: 201,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error assigning activity:", error);
      return new Response(JSON.stringify({
        success: false,
        error: "Failed to assign activity: " + error.message
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/activities" && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const searchParams = url.searchParams;
      const status = searchParams.get("status");
      const pilotId = searchParams.get("pilot_id");
      const schoolId = searchParams.get("school_id");
      const volunteerId = searchParams.get("volunteer_id");
      const startDate = searchParams.get("start_date");
      const endDate = searchParams.get("end_date");
      let query = `
        SELECT 
          a.*,
          u.full_name as volunteer_name,
          u.email as volunteer_email,
          s.name as school_name,
          p.name as pilot_name,
          at.name as activity_template_name,
          ab.full_name as assigned_by_name
        FROM activities a
        LEFT JOIN users u ON a.volunteer_id = u.id
        LEFT JOIN schools s ON a.school_id = s.id
        LEFT JOIN pilots p ON a.pilot_id = p.id
        LEFT JOIN activity_templates at ON a.activity_template_id = at.id
        LEFT JOIN users ab ON a.assigned_by = ab.id
        WHERE a.deleted_at IS NULL
      `;
      const params = [];
      if (user.roles.includes("volunteer")) {
        query += " AND a.volunteer_id = ?";
        params.push(user.id);
      } else if (user.roles.includes("coordinator") && !user.roles.includes("admin")) {
        const userPilot = await env["evergreen0-db"].prepare("SELECT pilot_id FROM user_pilots WHERE user_id = ? LIMIT 1").bind(user.id).first();
        if (userPilot) {
          query += " AND a.pilot_id = ?";
          params.push(userPilot.pilot_id);
        } else {
          query += " AND 1 = 0";
        }
      }
      if (status) {
        query += " AND a.status = ?";
        params.push(status);
      }
      if (pilotId) {
        query += " AND a.pilot_id = ?";
        params.push(pilotId);
      }
      if (schoolId) {
        query += " AND a.school_id = ?";
        params.push(schoolId);
      }
      if (volunteerId && (user.roles.includes("coordinator") || user.roles.includes("admin"))) {
        query += " AND a.volunteer_id = ?";
        params.push(volunteerId);
      }
      if (startDate) {
        query += " AND a.scheduled_date >= ?";
        params.push(startDate);
      }
      if (endDate) {
        query += " AND a.scheduled_date <= ?";
        params.push(endDate);
      }
      query += " ORDER BY a.scheduled_date DESC, a.created_at DESC";
      const activities = await env["evergreen0-db"].prepare(query).bind(...params).all();
      return new Response(JSON.stringify({
        success: true,
        data: activities.results,
        count: activities.results.length,
        filters: {
          status,
          pilot_id: pilotId,
          school_id: schoolId,
          volunteer_id: volunteerId,
          start_date: startDate,
          end_date: endDate
        },
        message: "Activities retrieved successfully"
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error fetching activities:", error);
      return new Response(JSON.stringify({
        success: false,
        error: "Failed to fetch activities: " + error.message
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/activities\/[^\/]+$/) && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const id = path.split("/").pop();
      const activity = await env["evergreen0-db"].prepare(`
          SELECT 
            a.*,
            u.full_name as volunteer_name,
            s.name as school_name,
            p.name as pilot_name,
            at.name as activity_template_name,
            ab.full_name as assigned_by_name
          FROM activities a
          LEFT JOIN users u ON a.volunteer_id = u.id
          LEFT JOIN schools s ON a.school_id = s.id
          LEFT JOIN pilots p ON a.pilot_id = p.id
          LEFT JOIN activity_templates at ON a.activity_template_id = at.id
          LEFT JOIN users ab ON a.assigned_by = ab.id
          WHERE a.id = ? AND a.deleted_at IS NULL
        `).bind(id).first();
      if (!activity) {
        return new Response(JSON.stringify({
          success: false,
          error: "Activity not found"
        }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (user.roles.includes("volunteer") && !user.roles.includes("coordinator") && !user.roles.includes("admin")) {
        if (activity.volunteer_id !== user.id) {
          return new Response(JSON.stringify({
            success: false,
            error: "Access denied to this activity"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      if (user.roles.includes("coordinator") && !user.roles.includes("admin")) {
        const userPilot = await env["evergreen0-db"].prepare("SELECT pilot_id FROM user_pilots WHERE user_id = ? LIMIT 1").bind(user.id).first();
        if (!userPilot || userPilot.pilot_id !== activity.pilot_id) {
          return new Response(JSON.stringify({
            success: false,
            error: "Access denied to this activity"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      return new Response(JSON.stringify({
        success: true,
        data: activity,
        message: "Activity retrieved successfully"
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error fetching activity:", error);
      return new Response(JSON.stringify({
        success: false,
        error: "Failed to fetch activity: " + error.message
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/activities\/[^\/]+$/) && method === "PUT") {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const id = path.split("/").pop();
      const body = await req.json();
      const existingActivity = await env["evergreen0-db"].prepare("SELECT * FROM activities WHERE id = ? AND deleted_at IS NULL").bind(id).first();
      if (!existingActivity) {
        return new Response(JSON.stringify({
          success: false,
          error: "Activity not found"
        }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (body.engagement_level !== void 0) {
        const validLevels = ["low", "medium", "high"];
        if (typeof body.engagement_level === "string" && !validLevels.includes(body.engagement_level)) {
          return new Response(JSON.stringify({
            success: false,
            error: "engagement_level must be one of: low, medium, high"
          }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      const isVolunteer = user.roles.includes("volunteer") && !user.roles.includes("coordinator") && !user.roles.includes("admin");
      const isCoordinator = user.roles.includes("coordinator");
      const isAdmin = user.roles.includes("admin");
      if (isVolunteer) {
        if (existingActivity.volunteer_id !== user.id) {
          return new Response(JSON.stringify({
            success: false,
            error: "Access denied to update this activity"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
        const allowedFields = [
          "actual_date",
          "number_of_participants",
          "engagement_level",
          "volunteer_notes",
          "student_quotes"
        ];
        const invalidFields = Object.keys(body).filter((key) => !allowedFields.includes(key));
        if (invalidFields.length > 0) {
          return new Response(JSON.stringify({
            success: false,
            error: `Volunteer cannot update fields: ${invalidFields.join(", ")}`
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      if (isCoordinator && !isAdmin) {
        const userPilot = await env["evergreen0-db"].prepare("SELECT pilot_id FROM user_pilots WHERE user_id = ? LIMIT 1").bind(user.id).first();
        if (!userPilot || userPilot.pilot_id !== existingActivity.pilot_id) {
          return new Response(JSON.stringify({
            success: false,
            error: "Access denied to update this activity"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
        const coordinatorAllowedFields = [
          "coordinator_feedback",
          "status"
        ];
        const invalidFields = Object.keys(body).filter((key) => !coordinatorAllowedFields.includes(key));
        if (invalidFields.length > 0 && !isAdmin) {
          return new Response(JSON.stringify({
            success: false,
            error: `Coordinator cannot update fields: ${invalidFields.join(", ")}`
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      const updates = [];
      const params = [];
      const allowedUpdates = [
        "actual_date",
        "number_of_participants",
        "engagement_level",
        "volunteer_notes",
        "student_quotes",
        "coordinator_feedback",
        "status"
      ];
      Object.keys(body).forEach((key) => {
        if (allowedUpdates.includes(key) && body[key] !== void 0) {
          updates.push(`${key} = ?`);
          params.push(body[key]);
        }
      });
      if (updates.length === 0) {
        return new Response(JSON.stringify({
          success: false,
          error: "No valid fields to update"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      updates.push("updated_at = ?");
      params.push((/* @__PURE__ */ new Date()).toISOString());
      params.push(id);
      const query = `
        UPDATE activities 
        SET ${updates.join(", ")}
        WHERE id = ? AND deleted_at IS NULL
      `;
      await env["evergreen0-db"].prepare(query).bind(...params).run();
      const updatedActivity = await env["evergreen0-db"].prepare(`
          SELECT 
            a.*,
            u.full_name as volunteer_name,
            s.name as school_name,
            p.name as pilot_name,
            at.name as activity_template_name,
            ab.full_name as assigned_by_name
          FROM activities a
          LEFT JOIN users u ON a.volunteer_id = u.id
          LEFT JOIN schools s ON a.school_id = s.id
          LEFT JOIN pilots p ON a.pilot_id = p.id
          LEFT JOIN activity_templates at ON a.activity_template_id = at.id
          LEFT JOIN users ab ON a.assigned_by = ab.id
          WHERE a.id = ?
        `).bind(id).first();
      return new Response(JSON.stringify({
        success: true,
        data: updatedActivity,
        message: "Activity updated successfully"
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error updating activity:", error);
      return new Response(JSON.stringify({
        success: false,
        error: "Failed to update activity: " + error.message
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/activities\/[^\/]+\/submit$/) && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const id = path.split("/")[3];
      const existingActivity = await env["evergreen0-db"].prepare("SELECT * FROM activities WHERE id = ? AND deleted_at IS NULL").bind(id).first();
      if (!existingActivity) {
        return new Response(JSON.stringify({
          success: false,
          error: "Activity not found"
        }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (user.roles.includes("volunteer") && !user.roles.includes("coordinator") && !user.roles.includes("admin")) {
        if (existingActivity.volunteer_id !== user.id) {
          return new Response(JSON.stringify({
            success: false,
            error: "Access denied to submit this activity"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      if (user.roles.includes("coordinator") && !user.roles.includes("admin")) {
        const userPilot = await env["evergreen0-db"].prepare("SELECT pilot_id FROM user_pilots WHERE user_id = ? LIMIT 1").bind(user.id).first();
        if (!userPilot || userPilot.pilot_id !== existingActivity.pilot_id) {
          return new Response(JSON.stringify({
            success: false,
            error: "Access denied to submit this activity"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      if (existingActivity.status !== "draft") {
        return new Response(JSON.stringify({
          success: false,
          error: `Activity cannot be submitted. Current status: ${existingActivity.status}. Only draft activities can be submitted.`
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      await env["evergreen0-db"].prepare(`
          UPDATE activities 
          SET status = ?, updated_at = ?
          WHERE id = ?
        `).bind("pending", (/* @__PURE__ */ new Date()).toISOString(), id).run();
      const updatedActivity = await env["evergreen0-db"].prepare(`
          SELECT 
            a.*,
            u.full_name as volunteer_name,
            s.name as school_name,
            p.name as pilot_name,
            at.name as activity_template_name,
            ab.full_name as assigned_by_name
          FROM activities a
          LEFT JOIN users u ON a.volunteer_id = u.id
          LEFT JOIN schools s ON a.school_id = s.id
          LEFT JOIN pilots p ON a.pilot_id = p.id
          LEFT JOIN activity_templates at ON a.activity_template_id = at.id
          LEFT JOIN users ab ON a.assigned_by = ab.id
          WHERE a.id = ?
        `).bind(id).first();
      return new Response(JSON.stringify({
        success: true,
        data: updatedActivity,
        message: "Activity submitted for approval successfully"
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error submitting activity:", error);
      return new Response(JSON.stringify({
        success: false,
        error: "Failed to submit activity: " + error.message
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/activities\/[^\/]+$/) && method === "DELETE") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["coordinator", "admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const id = path.split("/").pop();
      const existingActivity = await env["evergreen0-db"].prepare("SELECT * FROM activities WHERE id = ? AND deleted_at IS NULL").bind(id).first();
      if (!existingActivity) {
        return new Response(JSON.stringify({
          success: false,
          error: "Activity not found"
        }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (user.roles.includes("coordinator") && !user.roles.includes("admin")) {
        const userPilot = await env["evergreen0-db"].prepare("SELECT pilot_id FROM user_pilots WHERE user_id = ? LIMIT 1").bind(user.id).first();
        if (!userPilot || userPilot.pilot_id !== existingActivity.pilot_id) {
          return new Response(JSON.stringify({
            success: false,
            error: "Access denied to delete this activity"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      await env["evergreen0-db"].prepare(`
          UPDATE activities 
          SET deleted_at = ?, updated_at = ?
          WHERE id = ?
        `).bind((/* @__PURE__ */ new Date()).toISOString(), (/* @__PURE__ */ new Date()).toISOString(), id).run();
      return new Response(JSON.stringify({
        success: true,
        message: "Activity deleted successfully"
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      console.error("Error deleting activity:", error);
      return new Response(JSON.stringify({
        success: false,
        error: "Failed to delete activity: " + error.message
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  return null;
}
__name(handlePhase6ActivityRoutes, "handlePhase6ActivityRoutes");

// backend/src/routes/phase6/survey-template.routes.ts
init_modules_watch_stub();
init_auth_helper();
async function handleSurveyTemplateRoutes(req, env) {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;
  if (path === "/api/survey-templates" && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["admin", "coordinator"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      let query = `
        SELECT 
          st.id,
          st.pilot_id,
          st.name,
          st.survey_type,
          st.survey_period,
          st.version,
          st.change_reason,
          st.created_by,
          st.created_at,
          p.name as pilot_name,
          u.full_name as creator_name,
          COUNT(sq.id) as question_count
        FROM survey_templates st
        LEFT JOIN pilots p ON st.pilot_id = p.id
        LEFT JOIN users u ON st.created_by = u.id
        LEFT JOIN survey_questions sq ON st.id = sq.survey_template_id AND sq.deleted_at IS NULL
        WHERE st.deleted_at IS NULL
      `;
      const params = [];
      if (user.roles.includes("coordinator") && !user.roles.includes("admin")) {
        const userPilot = await env["evergreen0-db"].prepare("SELECT pilot_id FROM user_pilots WHERE user_id = ?").bind(user.id).first();
        if (!userPilot) {
          return new Response(JSON.stringify({ error: "Coordinator not assigned to any pilot" }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
        query += " AND st.pilot_id = ?";
        params.push(userPilot.pilot_id);
      }
      query += " GROUP BY st.id, st.pilot_id, st.name, st.survey_type, st.survey_period, st.version, st.change_reason, st.created_by, st.created_at, p.name, u.full_name ORDER BY st.created_at DESC";
      const templates = await env["evergreen0-db"].prepare(query).bind(...params).all();
      return new Response(JSON.stringify(templates.results), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/survey-templates\/type\/[^\/]+$/) && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const pathParts = path.split("/");
      const surveyType = pathParts[pathParts.length - 1];
      if (!surveyType) {
        return new Response(JSON.stringify({
          error: "Survey type is required"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const validTypes = ["student", "volunteer", "activity_monitoring"];
      if (!validTypes.includes(surveyType)) {
        return new Response(JSON.stringify({
          error: `Invalid survey type. Must be one of: ${validTypes.join(", ")}`
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      let query = `
        SELECT 
          st.id,
          st.pilot_id,
          st.name,
          st.survey_type,
          st.survey_period,
          st.version,
          st.change_reason,
          st.created_by,
          st.created_at,
          p.name as pilot_name,
          u.full_name as creator_name,
          COUNT(sq.id) as question_count
        FROM survey_templates st
        LEFT JOIN pilots p ON st.pilot_id = p.id
        LEFT JOIN users u ON st.created_by = u.id
        LEFT JOIN survey_questions sq ON st.id = sq.survey_template_id AND sq.deleted_at IS NULL
        WHERE st.deleted_at IS NULL AND st.survey_type = ?
      `;
      const params = [surveyType];
      if (user.roles.includes("volunteer")) {
        const userPilot = await env["evergreen0-db"].prepare("SELECT pilot_id FROM user_pilots WHERE user_id = ?").bind(user.id).first();
        if (!userPilot) {
          return new Response(JSON.stringify({
            error: "Volunteer not assigned to any pilot"
          }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
        query += " AND st.pilot_id = ?";
        params.push(userPilot.pilot_id);
        const urlObj = new URL(req.url);
        const surveyPeriod = urlObj.searchParams.get("survey_period");
        if (surveyPeriod) {
          query += " AND st.survey_period = ?";
          params.push(surveyPeriod);
        }
      } else if (user.roles.includes("coordinator") && !user.roles.includes("admin")) {
        const userPilot = await env["evergreen0-db"].prepare("SELECT pilot_id FROM user_pilots WHERE user_id = ?").bind(user.id).first();
        if (!userPilot) {
          return new Response(JSON.stringify({
            error: "Coordinator not assigned to any pilot"
          }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
        query += " AND st.pilot_id = ?";
        params.push(userPilot.pilot_id);
      }
      query += " GROUP BY st.id, st.pilot_id, st.name, st.survey_type, st.survey_period, st.version, st.change_reason, st.created_by, st.created_at, p.name, u.full_name ORDER BY st.created_at DESC";
      const templates = await env["evergreen0-db"].prepare(query).bind(...params).all();
      return new Response(JSON.stringify(templates.results), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/survey-templates\/[^\/]+$/) && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["admin", "coordinator"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const pathParts = path.split("/");
      const id = pathParts[pathParts.length - 1];
      if (!id) {
        return new Response(JSON.stringify({
          error: "Template ID is required"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const template = await env["evergreen0-db"].prepare(`
          SELECT 
            st.*,
            p.name as pilot_name,
            u.full_name as creator_name
          FROM survey_templates st
          LEFT JOIN pilots p ON st.pilot_id = p.id
          LEFT JOIN users u ON st.created_by = u.id
          WHERE st.id = ? AND st.deleted_at IS NULL
        `).bind(id).first();
      if (!template) {
        return new Response(JSON.stringify({ error: "Survey template not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (user.roles.includes("coordinator") && !user.roles.includes("admin")) {
        const userPilot = await env["evergreen0-db"].prepare("SELECT pilot_id FROM user_pilots WHERE user_id = ?").bind(user.id).first();
        if (!userPilot || userPilot.pilot_id !== template.pilot_id) {
          return new Response(JSON.stringify({ error: "Not authorized to view this template" }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      const questions = await env["evergreen0-db"].prepare(`
          SELECT 
            id,
            component_id,
            question_text,
            question_type,
            order_index,
            is_required,
            created_at
          FROM survey_questions 
          WHERE survey_template_id = ? AND deleted_at IS NULL
          ORDER BY order_index
        `).bind(id).all();
      const response = {
        ...template,
        questions: questions.results
      };
      return new Response(JSON.stringify(response), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/survey-templates\/answer\/[^\/]+$/) && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const pathParts = path.split("/");
      const id = pathParts[pathParts.length - 1];
      if (!id) {
        return new Response(JSON.stringify({
          error: "Template ID is required"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const template = await env["evergreen0-db"].prepare(`
          SELECT 
            st.*,
            p.name as pilot_name
          FROM survey_templates st
          LEFT JOIN pilots p ON st.pilot_id = p.id
          WHERE st.id = ? AND st.deleted_at IS NULL
        `).bind(id).first();
      if (!template) {
        return new Response(JSON.stringify({ error: "Survey template not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (template.survey_type === "volunteer") {
        if (!user.roles.includes("volunteer")) {
          return new Response(JSON.stringify({
            error: "Not authorized to answer this survey type"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
        const userPilot = await env["evergreen0-db"].prepare("SELECT pilot_id FROM user_pilots WHERE user_id = ?").bind(user.id).first();
        if (!userPilot || userPilot.pilot_id !== template.pilot_id) {
          return new Response(JSON.stringify({
            error: "Not authorized to answer surveys for this pilot"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      } else if (template.survey_type === "student") {
        if (!user.roles.includes("coordinator") && !user.roles.includes("admin")) {
          return new Response(JSON.stringify({
            error: "Not authorized to answer this survey type"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
        if (user.roles.includes("coordinator") && !user.roles.includes("admin")) {
          const userPilot = await env["evergreen0-db"].prepare("SELECT pilot_id FROM user_pilots WHERE user_id = ?").bind(user.id).first();
          if (!userPilot || userPilot.pilot_id !== template.pilot_id) {
            return new Response(JSON.stringify({
              error: "Not authorized to answer surveys for this pilot"
            }), {
              status: 403,
              headers: { "Content-Type": "application/json" }
            });
          }
        }
      } else if (template.survey_type === "activity_monitoring") {
        if (!user.roles.includes("volunteer")) {
          return new Response(JSON.stringify({
            error: "Not authorized to answer this survey type"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      const questions = await env["evergreen0-db"].prepare(`
          SELECT 
            id,
            component_id,
            question_text,
            question_type,
            order_index,
            is_required,
            created_at
          FROM survey_questions 
          WHERE survey_template_id = ? AND deleted_at IS NULL
          ORDER BY order_index
      `).bind(id).all();
      const response = {
        ...template,
        questions: questions.results
      };
      return new Response(JSON.stringify(response), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/survey-templates" && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const body = await req.json();
      const requiredFields = ["pilot_id", "name", "survey_period", "survey_type"];
      const missingFields = requiredFields.filter((field) => !body[field]);
      if (missingFields.length > 0) {
        return new Response(JSON.stringify({
          error: `Missing required fields: ${missingFields.join(", ")}`
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const validPeriods = ["pre_activity", "post_activity", "mid_pilot", "end_pilot"];
      if (!validPeriods.includes(body.survey_period)) {
        return new Response(JSON.stringify({
          error: `Invalid survey_period. Must be one of: ${validPeriods.join(", ")}`
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const validTypes = ["student", "volunteer", "activity_monitoring"];
      if (!validTypes.includes(body.survey_type)) {
        return new Response(JSON.stringify({
          error: `Invalid survey_type. Must be one of: ${validTypes.join(", ")}`
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const templateId = crypto.randomUUID();
      await env["evergreen0-db"].prepare(`
          INSERT INTO survey_templates (
            id, pilot_id, name, survey_type, survey_period, version, 
            change_reason, created_by, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        `).bind(
        templateId,
        body.pilot_id,
        body.name,
        body.survey_type,
        body.survey_period,
        body.version || 1,
        body.change_reason || "Initial version",
        user.id
      ).run();
      if (body.questions && Array.isArray(body.questions)) {
        for (const question of body.questions) {
          const questionId = crypto.randomUUID();
          await env["evergreen0-db"].prepare(`
              INSERT INTO survey_questions (
                id, survey_template_id, component_id, question_text,
                question_type, order_index, is_required, created_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
            `).bind(
            questionId,
            templateId,
            question.component_id || null,
            question.question_text,
            question.question_type || "text",
            question.order_index || 0,
            question.is_required !== void 0 ? question.is_required ? 1 : 0 : 1
          ).run();
        }
      }
      const createdTemplate = await env["evergreen0-db"].prepare(`
          SELECT 
            st.*,
            p.name as pilot_name,
            u.full_name as creator_name
          FROM survey_templates st
          LEFT JOIN pilots p ON st.pilot_id = p.id
          LEFT JOIN users u ON st.created_by = u.id
          WHERE st.id = ?
        `).bind(templateId).first();
      const questions = await env["evergreen0-db"].prepare("SELECT * FROM survey_questions WHERE survey_template_id = ?").bind(templateId).all();
      const response = {
        ...createdTemplate,
        questions: questions.results
      };
      return new Response(JSON.stringify(response), {
        status: 201,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  return null;
}
__name(handleSurveyTemplateRoutes, "handleSurveyTemplateRoutes");

// backend/src/routes/phase6/survey-response.routes.ts
init_modules_watch_stub();
init_auth_helper();
async function handleSurveyResponseRoutes(req, env) {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;
  if (path === "/api/survey-responses/volunteer" && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["volunteer"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const body = await req.json();
      const { assignment_id, survey_template_id, pilot_id, responses } = body;
      if (!assignment_id || !survey_template_id || !pilot_id || !responses) {
        return new Response(JSON.stringify({
          error: "assignment_id, survey_template_id, pilot_id, and responses are required"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const assignment = await env["evergreen0-db"].prepare(`
        SELECT * FROM survey_assignments 
        WHERE id = ? AND assigned_to_user_id = ? AND status != 'completed'
      `).bind(assignment_id, user.id).first();
      if (!assignment) {
        return new Response(JSON.stringify({
          error: "Assignment not found, not assigned to you, or already completed"
        }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (assignment.survey_template_id !== survey_template_id) {
        return new Response(JSON.stringify({
          error: "Survey template does not match assignment"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const existingResponse = await env["evergreen0-db"].prepare(`
        SELECT * FROM volunteer_survey_responses 
        WHERE assignment_id = ?
      `).bind(assignment_id).first();
      if (existingResponse) {
        return new Response(JSON.stringify({
          error: "Survey already submitted for this assignment"
        }), {
          status: 409,
          headers: { "Content-Type": "application/json" }
        });
      }
      const userPilot = await env["evergreen0-db"].prepare(`
        SELECT pilot_id FROM user_pilots WHERE user_id = ?
      `).bind(user.id).first();
      if (!userPilot || userPilot.pilot_id !== pilot_id) {
        return new Response(JSON.stringify({
          error: "Not authorized to submit surveys for this pilot"
        }), {
          status: 403,
          headers: { "Content-Type": "application/json" }
        });
      }
      const responseId = crypto.randomUUID();
      await env["evergreen0-db"].prepare(`
        INSERT INTO volunteer_survey_responses 
        (id, volunteer_id, pilot_id, survey_template_id, assignment_id, submitted_at)
        VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `).bind(responseId, user.id, pilot_id, survey_template_id, assignment_id).run();
      for (const [questionId, answer] of Object.entries(responses)) {
        await env["evergreen0-db"].prepare(`
          INSERT INTO volunteer_survey_answers 
          (id, survey_response_id, question_id, answer, created_at)
          VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
        `).bind(crypto.randomUUID(), responseId, questionId, JSON.stringify(answer)).run();
      }
      await env["evergreen0-db"].prepare(`
        UPDATE survey_assignments 
        SET status = 'completed', updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).bind(assignment_id).run();
      return new Response(JSON.stringify({
        message: "Volunteer survey submitted successfully",
        response_id: responseId,
        assignment_id
      }), {
        status: 201,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/survey-responses/student" && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["volunteer", "coordinator", "admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const body = await req.json();
      const { assignment_id, pilot_id, survey_template_id, total_students, responses, is_aggregated = true } = body;
      if (!pilot_id || !survey_template_id || !responses || total_students === void 0) {
        return new Response(JSON.stringify({
          error: "pilot_id, survey_template_id, responses, and total_students are required"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const template = await env["evergreen0-db"].prepare(`
        SELECT * FROM survey_templates 
        WHERE id = ? AND survey_type = 'student' AND deleted_at IS NULL
      `).bind(survey_template_id).first();
      if (!template) {
        return new Response(JSON.stringify({
          error: "Survey template not found or not for students"
        }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (assignment_id) {
        const assignment = await env["evergreen0-db"].prepare(`
          SELECT * FROM survey_assignments 
          WHERE id = ? AND assigned_to_pilot_id = ? AND status != 'completed'
        `).bind(assignment_id, pilot_id).first();
        if (!assignment) {
          return new Response(JSON.stringify({
            error: "Assignment not found or already completed"
          }), {
            status: 404,
            headers: { "Content-Type": "application/json" }
          });
        }
        if (assignment.survey_template_id !== survey_template_id) {
          return new Response(JSON.stringify({
            error: "Survey template does not match assignment"
          }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      if (user.roles.includes("volunteer")) {
        const userPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first();
        if (!userPilot || userPilot.pilot_id !== pilot_id) {
          return new Response(JSON.stringify({
            error: "Not authorized to submit surveys for this pilot"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
        if (assignment_id) {
          const existingResponse = await env["evergreen0-db"].prepare(`
            SELECT * FROM student_survey_responses 
            WHERE assignment_id = ? AND submitted_by = ?
          `).bind(assignment_id, user.id).first();
          if (existingResponse) {
            return new Response(JSON.stringify({
              error: "You have already submitted this student survey"
            }), {
              status: 409,
              headers: { "Content-Type": "application/json" }
            });
          }
        }
      } else if (user.roles.includes("coordinator") && !user.roles.includes("admin")) {
        const userPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first();
        if (!userPilot || userPilot.pilot_id !== pilot_id) {
          return new Response(JSON.stringify({
            error: "Not authorized to submit surveys for this pilot"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      const responseId = crypto.randomUUID();
      await env["evergreen0-db"].prepare(`
        INSERT INTO student_survey_responses 
        (id, pilot_id, survey_template_id, submitted_by, total_students, assignment_id, submitted_at, is_aggregated)
        VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?)
      `).bind(
        responseId,
        pilot_id,
        survey_template_id,
        user.id,
        total_students,
        assignment_id || null,
        is_aggregated ? 1 : 0
      ).run();
      for (const [questionId, answer] of Object.entries(responses)) {
        await env["evergreen0-db"].prepare(`
          INSERT INTO student_survey_answers 
          (id, survey_response_id, question_id, answer, created_at)
          VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
        `).bind(crypto.randomUUID(), responseId, questionId, JSON.stringify(answer)).run();
      }
      if (assignment_id) {
        await env["evergreen0-db"].prepare(`
          UPDATE survey_assignments 
          SET status = 'completed', updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).bind(assignment_id).run();
      }
      return new Response(JSON.stringify({
        message: "Student survey submitted successfully",
        responseId,
        pilot_id,
        is_aggregated
      }), {
        status: 201,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/survey-responses\/activity\/[^\/]+$/) && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["volunteer"]);
      if (auth.errorResponse) return auth.errorResponse;
      const activityId = path.split("/").pop();
      const { user } = auth;
      const body = await req.json();
      const { survey_template_id, total_students, responses } = body;
      if (!survey_template_id || total_students === void 0 || !responses) {
        return new Response(JSON.stringify({
          error: "survey_template_id, total_students, and responses are required"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const template = await env["evergreen0-db"].prepare(`
        SELECT * FROM survey_templates 
        WHERE id = ? AND survey_type = 'activity_monitoring' AND deleted_at IS NULL
      `).bind(survey_template_id).first();
      if (!template) {
        return new Response(JSON.stringify({
          error: "Survey template not found or not for activity monitoring"
        }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      const activity = await env["evergreen0-db"].prepare(`
        SELECT * FROM activities 
        WHERE id = ? AND volunteer_id = ? AND deleted_at IS NULL
      `).bind(activityId, user.id).first();
      if (!activity) {
        return new Response(JSON.stringify({ error: "Activity not found or not authorized" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      const userPilot = await env["evergreen0-db"].prepare(`
        SELECT pilot_id FROM user_pilots WHERE user_id = ?
      `).bind(user.id).first();
      if (!userPilot || userPilot.pilot_id !== template.pilot_id) {
        return new Response(JSON.stringify({
          error: "Not authorized to use this survey template for this pilot"
        }), {
          status: 403,
          headers: { "Content-Type": "application/json" }
        });
      }
      const existingSurvey = await env["evergreen0-db"].prepare(`
        SELECT * FROM activity_survey_responses 
        WHERE activity_id = ?
      `).bind(activityId).first();
      if (existingSurvey) {
        return new Response(JSON.stringify({ error: "Survey already submitted for this activity" }), {
          status: 409,
          headers: { "Content-Type": "application/json" }
        });
      }
      const responseId = crypto.randomUUID();
      const result = await env["evergreen0-db"].prepare(`
        INSERT INTO activity_survey_responses 
        (id, activity_id, survey_template_id, submitted_by, total_students, created_at)
        VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `).bind(responseId, activityId, survey_template_id, user.id, total_students).run();
      if (result.success) {
        for (const [questionId, answer] of Object.entries(responses)) {
          await env["evergreen0-db"].prepare(`
            INSERT INTO activity_survey_answers 
            (id, survey_response_id, question_id, answer, created_at)
            VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
          `).bind(crypto.randomUUID(), responseId, questionId, JSON.stringify(answer)).run();
        }
        return new Response(JSON.stringify({
          message: "Activity survey submitted successfully",
          responseId,
          activityId
        }), {
          status: 201,
          headers: { "Content-Type": "application/json" }
        });
      } else {
        return new Response(JSON.stringify({ error: "Failed to submit survey" }), {
          status: 500,
          headers: { "Content-Type": "application/json" }
        });
      }
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/survey-responses\/volunteer\/assignment\/[^\/]+$/) && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      const assignmentId = path.split("/").pop();
      const { user } = auth;
      const assignment = await env["evergreen0-db"].prepare(`
        SELECT * FROM survey_assignments WHERE id = ?
      `).bind(assignmentId).first();
      if (!assignment) {
        return new Response(JSON.stringify({ error: "Assignment not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      const isAssignedToUser = assignment.assigned_to_user_id === user.id;
      const isAdmin = user.roles.includes("admin");
      const isCoordinator = user.roles.includes("coordinator");
      if (!isAssignedToUser && !isAdmin) {
        if (isCoordinator) {
          const template = await env["evergreen0-db"].prepare(`
            SELECT pilot_id FROM survey_templates WHERE id = ?
          `).bind(assignment.survey_template_id).first();
          if (!template) {
            return new Response(JSON.stringify({ error: "Survey template not found" }), {
              status: 404,
              headers: { "Content-Type": "application/json" }
            });
          }
          const userPilot = await env["evergreen0-db"].prepare(`
            SELECT pilot_id FROM user_pilots WHERE user_id = ?
          `).bind(user.id).first();
          if (!userPilot || userPilot.pilot_id !== template.pilot_id) {
            return new Response(JSON.stringify({
              error: "Not authorized to view this survey response"
            }), {
              status: 403,
              headers: { "Content-Type": "application/json" }
            });
          }
        } else {
          return new Response(JSON.stringify({
            error: "Not authorized to view this survey response"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      const surveyResponse = await env["evergreen0-db"].prepare(`
        SELECT vsr.*, u.full_name as volunteer_name, p.name as pilot_name
        FROM volunteer_survey_responses vsr
        LEFT JOIN users u ON vsr.volunteer_id = u.id
        LEFT JOIN pilots p ON vsr.pilot_id = p.id
        WHERE vsr.assignment_id = ?
      `).bind(assignmentId).first();
      if (!surveyResponse) {
        return new Response(JSON.stringify({
          message: "No survey response found for this assignment",
          assignment_id: assignmentId
        }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      }
      const answers = await env["evergreen0-db"].prepare(`
        SELECT question_id, answer 
        FROM volunteer_survey_answers 
        WHERE survey_response_id = ?
      `).bind(surveyResponse.id).all();
      return new Response(JSON.stringify({
        surveyResponse: {
          ...surveyResponse,
          responses: answers.results.reduce((acc, curr) => {
            acc[curr.question_id] = JSON.parse(curr.answer);
            return acc;
          }, {})
        }
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/survey-responses\/student\/assignment\/[^\/]+$/) && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      const assignmentId = path.split("/").pop();
      const { user } = auth;
      const assignment = await env["evergreen0-db"].prepare(`
        SELECT * FROM survey_assignments WHERE id = ?
      `).bind(assignmentId).first();
      if (!assignment) {
        return new Response(JSON.stringify({ error: "Assignment not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      const isAdmin = user.roles.includes("admin");
      const isCoordinator = user.roles.includes("coordinator");
      const isVolunteer = user.roles.includes("volunteer");
      const template = await env["evergreen0-db"].prepare(`
        SELECT pilot_id, survey_type FROM survey_templates WHERE id = ?
      `).bind(assignment.survey_template_id).first();
      if (!template) {
        return new Response(JSON.stringify({ error: "Survey template not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      const userPilot = await env["evergreen0-db"].prepare(`
        SELECT pilot_id FROM user_pilots WHERE user_id = ?
      `).bind(user.id).first();
      const hasPilotAccess = userPilot && userPilot.pilot_id === template.pilot_id;
      if (!isAdmin && !hasPilotAccess) {
        return new Response(JSON.stringify({
          error: "Not authorized to view this survey response"
        }), {
          status: 403,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (isVolunteer && !isCoordinator && !isAdmin) {
        const response = await env["evergreen0-db"].prepare(`
          SELECT submitted_by FROM student_survey_responses WHERE assignment_id = ?
        `).bind(assignmentId).first();
        if (!response || response.submitted_by !== user.id) {
          return new Response(JSON.stringify({
            error: "Not authorized to view this survey response"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      const surveyResponse = await env["evergreen0-db"].prepare(`
        SELECT ssr.*, u.full_name as submitted_by_name, p.name as pilot_name
        FROM student_survey_responses ssr
        LEFT JOIN users u ON ssr.submitted_by = u.id
        LEFT JOIN pilots p ON ssr.pilot_id = p.id
        WHERE ssr.assignment_id = ?
      `).bind(assignmentId).first();
      if (!surveyResponse) {
        return new Response(JSON.stringify({
          message: "No survey response found for this assignment",
          assignment_id: assignmentId
        }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      }
      const answers = await env["evergreen0-db"].prepare(`
        SELECT question_id, answer 
        FROM student_survey_answers 
        WHERE survey_response_id = ?
      `).bind(surveyResponse.id).all();
      return new Response(JSON.stringify({
        surveyResponse: {
          ...surveyResponse,
          responses: answers.results.reduce((acc, curr) => {
            acc[curr.question_id] = JSON.parse(curr.answer);
            return acc;
          }, {})
        }
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/survey-responses\/activity\/[^\/]+$/) && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      const activityId = path.split("/").pop();
      const { user } = auth;
      const activity = await env["evergreen0-db"].prepare(`
        SELECT * FROM activities 
        WHERE id = ? AND deleted_at IS NULL
      `).bind(activityId).first();
      if (!activity) {
        return new Response(JSON.stringify({ error: "Activity not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      const isVolunteerOwner = activity.volunteer_id === user.id;
      const isCoordinator = user.roles.includes("coordinator") || user.roles.includes("admin");
      if (!isVolunteerOwner && !isCoordinator) {
        if (user.roles.includes("coordinator")) {
          const userPilot = await env["evergreen0-db"].prepare(`
            SELECT pilot_id FROM user_pilots WHERE user_id = ?
          `).bind(user.id).first();
          if (!userPilot || userPilot.pilot_id !== activity.pilot_id) {
            return new Response(JSON.stringify({
              error: "Not authorized to view survey responses for this activity"
            }), {
              status: 403,
              headers: { "Content-Type": "application/json" }
            });
          }
        } else {
          return new Response(JSON.stringify({
            error: "Not authorized to view survey responses for this activity"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      const surveyResponse = await env["evergreen0-db"].prepare(`
        SELECT asr.*, u.full_name as submitted_by_name
        FROM activity_survey_responses asr
        LEFT JOIN users u ON asr.submitted_by = u.id
        WHERE asr.activity_id = ?
      `).bind(activityId).first();
      if (!surveyResponse) {
        return new Response(JSON.stringify({
          message: "No survey response found for this activity",
          activityId
        }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      }
      const answers = await env["evergreen0-db"].prepare(`
        SELECT question_id, answer 
        FROM activity_survey_answers 
        WHERE survey_response_id = ?
      `).bind(surveyResponse.id).all();
      return new Response(JSON.stringify({
        surveyResponse: {
          ...surveyResponse,
          responses: answers.results.reduce((acc, curr) => {
            acc[curr.question_id] = JSON.parse(curr.answer);
            return acc;
          }, {})
        }
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/survey-responses\/student\/[^\/]+$/) && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["coordinator", "admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const responseId = path.split("/").pop();
      const { user } = auth;
      const surveyResponse = await env["evergreen0-db"].prepare(`
        SELECT ssr.*, u.full_name as submitted_by_name, p.name as pilot_name
        FROM student_survey_responses ssr
        LEFT JOIN users u ON ssr.submitted_by = u.id
        LEFT JOIN pilots p ON ssr.pilot_id = p.id
        WHERE ssr.id = ?
      `).bind(responseId).first();
      if (!surveyResponse) {
        return new Response(JSON.stringify({ error: "Student survey response not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (user.roles.includes("coordinator")) {
        const userPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first();
        if (!userPilot || userPilot.pilot_id !== surveyResponse.pilot_id) {
          return new Response(JSON.stringify({
            error: "Not authorized to view this student survey response"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      const answers = await env["evergreen0-db"].prepare(`
        SELECT question_id, answer 
        FROM student_survey_answers 
        WHERE survey_response_id = ?
      `).bind(responseId).all();
      return new Response(JSON.stringify({
        surveyResponse: {
          ...surveyResponse,
          responses: answers.results.reduce((acc, curr) => {
            acc[curr.question_id] = JSON.parse(curr.answer);
            return acc;
          }, {})
        }
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path.match(/^\/api\/survey-responses\/volunteer\/[^\/]+$/) && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env);
      if (auth.errorResponse) return auth.errorResponse;
      const responseId = path.split("/").pop();
      const { user } = auth;
      const surveyResponse = await env["evergreen0-db"].prepare(`
        SELECT vsr.*, u.full_name as volunteer_name, p.name as pilot_name
        FROM volunteer_survey_responses vsr
        LEFT JOIN users u ON vsr.volunteer_id = u.id
        LEFT JOIN pilots p ON vsr.pilot_id = p.id
        WHERE vsr.id = ?
      `).bind(responseId).first();
      if (!surveyResponse) {
        return new Response(JSON.stringify({ error: "Volunteer survey response not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" }
        });
      }
      const isVolunteerOwner = surveyResponse.volunteer_id === user.id;
      const isAdmin = user.roles.includes("admin");
      const isCoordinator = user.roles.includes("coordinator");
      if (!isVolunteerOwner && !isAdmin) {
        if (isCoordinator) {
          const userPilot = await env["evergreen0-db"].prepare(`
            SELECT pilot_id FROM user_pilots WHERE user_id = ?
          `).bind(user.id).first();
          if (!userPilot || userPilot.pilot_id !== surveyResponse.pilot_id) {
            return new Response(JSON.stringify({
              error: "Not authorized to view this volunteer survey response"
            }), {
              status: 403,
              headers: { "Content-Type": "application/json" }
            });
          }
        } else {
          return new Response(JSON.stringify({
            error: "Not authorized to view this volunteer survey response"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      const answers = await env["evergreen0-db"].prepare(`
        SELECT question_id, answer 
        FROM volunteer_survey_answers 
        WHERE survey_response_id = ?
      `).bind(responseId).all();
      return new Response(JSON.stringify({
        surveyResponse: {
          ...surveyResponse,
          responses: answers.results.reduce((acc, curr) => {
            acc[curr.question_id] = JSON.parse(curr.answer);
            return acc;
          }, {})
        }
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  return null;
}
__name(handleSurveyResponseRoutes, "handleSurveyResponseRoutes");

// backend/src/routes/phase6/export.routes.ts
init_modules_watch_stub();
init_auth_helper();
async function handleExportRoutes(req, env) {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;
  const searchParams = url.searchParams;
  if (path === "/api/exports/activities" && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["coordinator", "admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const pilotId = searchParams.get("pilot_id");
      const format = searchParams.get("format") || "json";
      const startDate = searchParams.get("start_date");
      const endDate = searchParams.get("end_date");
      const status = searchParams.get("status");
      let conditions = ["a.deleted_at IS NULL"];
      let params = [];
      if (user.roles.includes("coordinator") && !user.roles.includes("admin")) {
        const userPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first();
        if (!userPilot) {
          return new Response(JSON.stringify({ error: "No pilot assigned to coordinator" }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
        conditions.push("a.pilot_id = ?");
        params.push(userPilot.pilot_id);
      } else if (pilotId && user.roles.includes("admin")) {
        conditions.push("a.pilot_id = ?");
        params.push(pilotId);
      }
      if (startDate) {
        conditions.push("DATE(a.scheduled_date) >= ?");
        params.push(startDate);
      }
      if (endDate) {
        conditions.push("DATE(a.scheduled_date) <= ?");
        params.push(endDate);
      }
      if (status) {
        conditions.push("a.status = ?");
        params.push(status);
      }
      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
      const activities = await env["evergreen0-db"].prepare(`
        SELECT 
          a.id,
          a.title,
          a.description,
          a.status,
          a.scheduled_date,
          a.actual_date,
          a.number_of_participants,
          a.engagement_level,
          a.coordinator_feedback,
          a.volunteer_notes,
          a.created_at,
          a.updated_at,
          u.full_name as volunteer_name,
          u.email as volunteer_email,
          s.name as school_name,
          s.address as school_address,
          p.name as pilot_name,
          at.name as activity_template_name
        FROM activities a
        LEFT JOIN users u ON a.volunteer_id = u.id
        LEFT JOIN schools s ON a.school_id = s.id
        LEFT JOIN pilots p ON a.pilot_id = p.id
        LEFT JOIN activity_templates at ON a.activity_template_id = at.id
        ${whereClause}
        ORDER BY a.scheduled_date DESC
      `).bind(...params).all();
      const activityIds = activities.results.map((a) => a.id);
      let surveyData = {};
      if (activityIds.length > 0) {
        const placeholders = activityIds.map(() => "?").join(",");
        const surveys = await env["evergreen0-db"].prepare(`
          SELECT 
            asr.activity_id,
            asr.total_students,
            asr.submitted_at,
            COUNT(DISTINCT asa.id) as question_count
          FROM activity_survey_responses asr
          LEFT JOIN activity_survey_answers asa ON asr.id = asa.survey_response_id
          WHERE asr.activity_id IN (${placeholders})
          GROUP BY asr.activity_id, asr.total_students, asr.submitted_at
        `).bind(...activityIds).all();
        surveyData = surveys.results.reduce((acc, curr) => {
          acc[curr.activity_id] = curr;
          return acc;
        }, {});
      }
      const data = activities.results.map((activity) => ({
        ...activity,
        has_survey: !!surveyData[activity.id],
        survey_data: surveyData[activity.id] || null
      }));
      if (format === "csv") {
        const headers = [
          "ID",
          "Title",
          "Status",
          "Scheduled Date",
          "Actual Date",
          "Volunteer Name",
          "School Name",
          "Pilot Name",
          "Participants",
          "Engagement Level",
          "Created At",
          "Has Survey"
        ];
        const csvRows = data.map((activity) => [
          activity.id,
          `"${activity.title.replace(/"/g, '""')}"`,
          activity.status,
          activity.scheduled_date,
          activity.actual_date,
          `"${activity.volunteer_name || ""}"`,
          `"${activity.school_name || ""}"`,
          `"${activity.pilot_name || ""}"`,
          activity.number_of_participants || "",
          activity.engagement_level || "",
          activity.created_at,
          activity.has_survey ? "Yes" : "No"
        ].join(","));
        const csvContent = [headers.join(","), ...csvRows].join("\n");
        return new Response(csvContent, {
          status: 200,
          headers: {
            "Content-Type": "text/csv",
            "Content-Disposition": `attachment; filename="activities_export_${Date.now()}.csv"`
          }
        });
      } else {
        return new Response(JSON.stringify({
          metadata: {
            export_date: (/* @__PURE__ */ new Date()).toISOString(),
            total_records: data.length,
            filters: {
              pilot_id: pilotId,
              start_date: startDate,
              end_date: endDate,
              status
            }
          },
          data
        }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      }
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/exports/surveys" && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["coordinator", "admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const pilotId = searchParams.get("pilot_id");
      const format = searchParams.get("format") || "json";
      const surveyType = searchParams.get("type") || "all";
      const startDate = searchParams.get("start_date");
      const endDate = searchParams.get("end_date");
      let results = {};
      let pilotCondition = "";
      let pilotParams = [];
      if (user.roles.includes("coordinator") && !user.roles.includes("admin")) {
        const userPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first();
        if (!userPilot) {
          return new Response(JSON.stringify({ error: "No pilot assigned to coordinator" }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
        pilotCondition = "WHERE pilot_id = ?";
        pilotParams.push(userPilot.pilot_id);
      } else if (pilotId && user.roles.includes("admin")) {
        pilotCondition = "WHERE pilot_id = ?";
        pilotParams.push(pilotId);
      }
      if (surveyType === "all" || surveyType === "activity") {
        let activityConditions = ["a.deleted_at IS NULL"];
        let activityParams = [...pilotParams];
        if (pilotCondition.includes("WHERE")) {
          activityConditions.push(`a.pilot_id = ?`);
        }
        if (startDate) {
          activityConditions.push("DATE(asr.submitted_at) >= ?");
          activityParams.push(startDate);
        }
        if (endDate) {
          activityConditions.push("DATE(asr.submitted_at) <= ?");
          activityParams.push(endDate);
        }
        const whereClause = activityConditions.length > 0 ? `WHERE ${activityConditions.join(" AND ")}` : "";
        const activitySurveys = await env["evergreen0-db"].prepare(`
          SELECT 
            asr.id,
            asr.activity_id,
            a.title as activity_title,
            asr.total_students,
            asr.submitted_at,
            u.full_name as volunteer_name,
            p.name as pilot_name,
            s.name as school_name,
            COUNT(DISTINCT asa.id) as question_count
          FROM activity_survey_responses asr
          LEFT JOIN activities a ON asr.activity_id = a.id
          LEFT JOIN users u ON asr.submitted_by = u.id
          LEFT JOIN pilots p ON a.pilot_id = p.id
          LEFT JOIN schools s ON a.school_id = s.id
          LEFT JOIN activity_survey_answers asa ON asr.id = asa.survey_response_id
          ${whereClause}
          GROUP BY asr.id, asr.activity_id, a.title, asr.total_students, 
                   asr.submitted_at, u.full_name, p.name, s.name
          ORDER BY asr.submitted_at DESC
        `).bind(...activityParams).all();
        results.activitySurveys = activitySurveys.results;
      }
      if (surveyType === "all" || surveyType === "student") {
        let studentConditions = [];
        let studentParams = [...pilotParams];
        if (pilotCondition.includes("WHERE")) {
          studentConditions.push(`pilot_id = ?`);
        }
        if (startDate) {
          studentConditions.push("DATE(submitted_at) >= ?");
          studentParams.push(startDate);
        }
        if (endDate) {
          studentConditions.push("DATE(submitted_at) <= ?");
          studentParams.push(endDate);
        }
        const whereClause = studentConditions.length > 0 ? `WHERE ${studentConditions.join(" AND ")}` : "";
        const studentSurveys = await env["evergreen0-db"].prepare(`
          SELECT 
            ssr.id,
            ssr.pilot_id,
            p.name as pilot_name,
            ssr.total_students,
            ssr.submitted_at,
            u.full_name as submitted_by_name,
            a.title as activity_title,
            COUNT(DISTINCT ssa.id) as question_count
          FROM student_survey_responses ssr
          LEFT JOIN pilots p ON ssr.pilot_id = p.id
          LEFT JOIN users u ON ssr.submitted_by = u.id
          LEFT JOIN activities a ON ssr.activity_id = a.id
          LEFT JOIN student_survey_answers ssa ON ssr.id = ssa.survey_response_id
          ${whereClause}
          GROUP BY ssr.id, ssr.pilot_id, p.name, ssr.total_students, 
                   ssr.submitted_at, u.full_name, a.title
          ORDER BY ssr.submitted_at DESC
        `).bind(...studentParams).all();
        results.studentSurveys = studentSurveys.results;
      }
      if (surveyType === "all" || surveyType === "volunteer") {
        let volunteerConditions = [];
        let volunteerParams = [...pilotParams];
        if (pilotCondition.includes("WHERE")) {
          volunteerConditions.push(`pilot_id = ?`);
        }
        if (startDate) {
          volunteerConditions.push("DATE(submitted_at) >= ?");
          volunteerParams.push(startDate);
        }
        if (endDate) {
          volunteerConditions.push("DATE(submitted_at) <= ?");
          volunteerParams.push(endDate);
        }
        const whereClause = volunteerConditions.length > 0 ? `WHERE ${volunteerConditions.join(" AND ")}` : "";
        const volunteerSurveys = await env["evergreen0-db"].prepare(`
          SELECT 
            vsr.id,
            vsr.pilot_id,
            p.name as pilot_name,
            vsr.submitted_at,
            u.full_name as volunteer_name,
            u.email as volunteer_email,
            COUNT(DISTINCT vsa.id) as question_count
          FROM volunteer_survey_responses vsr
          LEFT JOIN pilots p ON vsr.pilot_id = p.id
          LEFT JOIN users u ON vsr.volunteer_id = u.id
          LEFT JOIN volunteer_survey_answers vsa ON vsr.id = vsa.survey_response_id
          ${whereClause}
          GROUP BY vsr.id, vsr.pilot_id, p.name, vsr.submitted_at, 
                   u.full_name, u.email
          ORDER BY vsr.submitted_at DESC
        `).bind(...volunteerParams).all();
        results.volunteerSurveys = volunteerSurveys.results;
      }
      if (format === "csv") {
        let csvContent = "";
        if ((surveyType === "all" || surveyType === "activity") && results.activitySurveys) {
          const headers = [
            "Survey Type",
            "ID",
            "Activity Title",
            "Volunteer Name",
            "Pilot Name",
            "School Name",
            "Total Students",
            "Questions",
            "Submitted At"
          ];
          const csvRows = results.activitySurveys.map((survey) => [
            "Activity Survey",
            survey.id,
            `"${survey.activity_title.replace(/"/g, '""')}"`,
            `"${survey.volunteer_name || ""}"`,
            `"${survey.pilot_name || ""}"`,
            `"${survey.school_name || ""}"`,
            survey.total_students,
            survey.question_count,
            survey.submitted_at
          ].join(","));
          csvContent += [headers.join(","), ...csvRows].join("\n") + "\n\n";
        }
        if ((surveyType === "all" || surveyType === "student") && results.studentSurveys) {
          const headers = [
            "Survey Type",
            "ID",
            "Pilot Name",
            "Submitted By",
            "Activity Title",
            "Total Students",
            "Questions",
            "Submitted At"
          ];
          const csvRows = results.studentSurveys.map((survey) => [
            "Student Survey",
            survey.id,
            `"${survey.pilot_name || ""}"`,
            `"${survey.submitted_by_name || ""}"`,
            `"${survey.activity_title || ""}"`,
            survey.total_students,
            survey.question_count,
            survey.submitted_at
          ].join(","));
          csvContent += [headers.join(","), ...csvRows].join("\n") + "\n\n";
        }
        if ((surveyType === "all" || surveyType === "volunteer") && results.volunteerSurveys) {
          const headers = [
            "Survey Type",
            "ID",
            "Pilot Name",
            "Volunteer Name",
            "Volunteer Email",
            "Questions",
            "Submitted At"
          ];
          const csvRows = results.volunteerSurveys.map((survey) => [
            "Volunteer Survey",
            survey.id,
            `"${survey.pilot_name || ""}"`,
            `"${survey.volunteer_name || ""}"`,
            `"${survey.volunteer_email || ""}"`,
            survey.question_count,
            survey.submitted_at
          ].join(","));
          csvContent += [headers.join(","), ...csvRows].join("\n");
        }
        return new Response(csvContent, {
          status: 200,
          headers: {
            "Content-Type": "text/csv",
            "Content-Disposition": `attachment; filename="surveys_export_${Date.now()}.csv"`
          }
        });
      } else {
        return new Response(JSON.stringify({
          metadata: {
            export_date: (/* @__PURE__ */ new Date()).toISOString(),
            survey_type: surveyType,
            filters: {
              pilot_id: pilotId,
              start_date: startDate,
              end_date: endDate
            }
          },
          data: results
        }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      }
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/exports/users" && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const format = searchParams.get("format") || "json";
      const role = searchParams.get("role");
      let conditions = ["u.deleted_at IS NULL"];
      let params = [];
      if (role) {
        conditions.push("ur.role = ?");
        params.push(role);
      }
      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
      const users = await env["evergreen0-db"].prepare(`
        SELECT 
          u.id,
          u.full_name,
          u.email,
          u.phone,
          u.created_at,
          u.updated_at,
          GROUP_CONCAT(DISTINCT ur.role) as roles,
          GROUP_CONCAT(DISTINCT p.name) as pilot_names
        FROM users u
        LEFT JOIN user_roles ur ON u.id = ur.user_id
        LEFT JOIN user_pilots up ON u.id = up.user_id
        LEFT JOIN pilots p ON up.pilot_id = p.id
        ${whereClause}
        GROUP BY u.id, u.full_name, u.email, u.phone, u.created_at, u.updated_at
        ORDER BY u.created_at DESC
      `).bind(...params).all();
      if (format === "csv") {
        const headers = [
          "ID",
          "Full Name",
          "Email",
          "Phone",
          "Roles",
          "Pilots",
          "Created At"
        ];
        const csvRows = users.results.map((user) => [
          user.id,
          `"${user.full_name.replace(/"/g, '""')}"`,
          `"${user.email}"`,
          `"${user.phone || ""}"`,
          `"${user.roles || ""}"`,
          `"${user.pilot_names || ""}"`,
          user.created_at
        ].join(","));
        const csvContent = [headers.join(","), ...csvRows].join("\n");
        return new Response(csvContent, {
          status: 200,
          headers: {
            "Content-Type": "text/csv",
            "Content-Disposition": `attachment; filename="users_export_${Date.now()}.csv"`
          }
        });
      } else {
        return new Response(JSON.stringify({
          metadata: {
            export_date: (/* @__PURE__ */ new Date()).toISOString(),
            total_records: users.results.length,
            filters: { role }
          },
          data: users.results
        }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      }
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/exports/schools" && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["coordinator", "admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const format = searchParams.get("format") || "json";
      const pilotId = searchParams.get("pilot_id");
      let conditions = ["s.deleted_at IS NULL"];
      let params = [];
      if (user.roles.includes("coordinator") && !user.roles.includes("admin")) {
        const userPilot = await env["evergreen0-db"].prepare(`
          SELECT pilot_id FROM user_pilots WHERE user_id = ?
        `).bind(user.id).first();
        if (!userPilot) {
          return new Response(JSON.stringify({ error: "No pilot assigned to coordinator" }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
        conditions.push("sp.pilot_id = ?");
        params.push(userPilot.pilot_id);
      } else if (pilotId && user.roles.includes("admin")) {
        conditions.push("sp.pilot_id = ?");
        params.push(pilotId);
      }
      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
      const schools = await env["evergreen0-db"].prepare(`
        SELECT 
          s.id,
          s.name,
          s.address,
          s.contact_person,
          s.contact_email,
          s.contact_phone,
          s.created_at,
          s.updated_at,
          GROUP_CONCAT(DISTINCT p.name) as pilot_names
        FROM schools s
        LEFT JOIN school_pilots sp ON s.id = sp.school_id
        LEFT JOIN pilots p ON sp.pilot_id = p.id
        ${whereClause}
        GROUP BY s.id, s.name, s.address, s.contact_person, 
                 s.contact_email, s.contact_phone, s.created_at, s.updated_at
        ORDER BY s.name
      `).bind(...params).all();
      if (format === "csv") {
        const headers = [
          "ID",
          "Name",
          "Address",
          "Contact Person",
          "Contact Email",
          "Contact Phone",
          "Pilots",
          "Created At"
        ];
        const csvRows = schools.results.map((school) => [
          school.id,
          `"${school.name.replace(/"/g, '""')}"`,
          `"${school.address.replace(/"/g, '""')}"`,
          `"${school.contact_person || ""}"`,
          `"${school.contact_email || ""}"`,
          `"${school.contact_phone || ""}"`,
          `"${school.pilot_names || ""}"`,
          school.created_at
        ].join(","));
        const csvContent = [headers.join(","), ...csvRows].join("\n");
        return new Response(csvContent, {
          status: 200,
          headers: {
            "Content-Type": "text/csv",
            "Content-Disposition": `attachment; filename="schools_export_${Date.now()}.csv"`
          }
        });
      } else {
        return new Response(JSON.stringify({
          metadata: {
            export_date: (/* @__PURE__ */ new Date()).toISOString(),
            total_records: schools.results.length,
            filters: { pilot_id: pilotId }
          },
          data: schools.results
        }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      }
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/exports/pilots" && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const format = searchParams.get("format") || "json";
      const status = searchParams.get("status");
      let conditions = ["p.deleted_at IS NULL"];
      let params = [];
      if (status) {
        conditions.push("p.status = ?");
        params.push(status);
      }
      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
      const pilots = await env["evergreen0-db"].prepare(`
        SELECT 
          p.id,
          p.name,
          p.description,
          p.status,
          p.start_date,
          p.end_date,
          p.created_at,
          p.updated_at,
          COUNT(DISTINCT up.user_id) as coordinator_count,
          COUNT(DISTINCT sp.school_id) as school_count,
          COUNT(DISTINCT a.id) as activity_count
        FROM pilots p
        LEFT JOIN user_pilots up ON p.id = up.pilot_id
        LEFT JOIN school_pilots sp ON p.id = sp.pilot_id
        LEFT JOIN activities a ON p.id = a.pilot_id AND a.deleted_at IS NULL
        ${whereClause}
        GROUP BY p.id, p.name, p.description, p.status, p.start_date, 
                 p.end_date, p.created_at, p.updated_at
        ORDER BY p.created_at DESC
      `).bind(...params).all();
      if (format === "csv") {
        const headers = [
          "ID",
          "Name",
          "Description",
          "Status",
          "Start Date",
          "End Date",
          "Coordinators",
          "Schools",
          "Activities",
          "Created At"
        ];
        const csvRows = pilots.results.map((pilot) => [
          pilot.id,
          `"${pilot.name.replace(/"/g, '""')}"`,
          `"${pilot.description.replace(/"/g, '""')}"`,
          pilot.status,
          pilot.start_date,
          pilot.end_date,
          pilot.coordinator_count,
          pilot.school_count,
          pilot.activity_count,
          pilot.created_at
        ].join(","));
        const csvContent = [headers.join(","), ...csvRows].join("\n");
        return new Response(csvContent, {
          status: 200,
          headers: {
            "Content-Type": "text/csv",
            "Content-Disposition": `attachment; filename="pilots_export_${Date.now()}.csv"`
          }
        });
      } else {
        return new Response(JSON.stringify({
          metadata: {
            export_date: (/* @__PURE__ */ new Date()).toISOString(),
            total_records: pilots.results.length,
            filters: { status }
          },
          data: pilots.results
        }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      }
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/exports/activity-templates" && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["coordinator", "admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const format = searchParams.get("format") || "json";
      const category = searchParams.get("category");
      let conditions = ["at.deleted_at IS NULL"];
      let params = [];
      if (category) {
        conditions.push("at.category = ?");
        params.push(category);
      }
      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
      const templates = await env["evergreen0-db"].prepare(`
        SELECT 
          at.id,
          at.name,
          at.description,
          at.category,
          at.duration_minutes,
          at.materials_needed,
          at.target_audience,
          at.learning_objectives,
          at.created_at,
          at.updated_at,
          COUNT(DISTINCT a.id) as usage_count
        FROM activity_templates at
        LEFT JOIN activities a ON at.id = a.activity_template_id AND a.deleted_at IS NULL
        ${whereClause}
        GROUP BY at.id, at.name, at.description, at.category, at.duration_minutes,
                 at.materials_needed, at.target_audience, at.learning_objectives,
                 at.created_at, at.updated_at
        ORDER BY at.name
      `).bind(...params).all();
      if (format === "csv") {
        const headers = [
          "ID",
          "Name",
          "Description",
          "Category",
          "Duration (minutes)",
          "Target Audience",
          "Usage Count",
          "Created At"
        ];
        const csvRows = templates.results.map((template) => [
          template.id,
          `"${template.name.replace(/"/g, '""')}"`,
          `"${template.description.replace(/"/g, '""')}"`,
          template.category,
          template.duration_minutes,
          `"${template.target_audience || ""}"`,
          template.usage_count,
          template.created_at
        ].join(","));
        const csvContent = [headers.join(","), ...csvRows].join("\n");
        return new Response(csvContent, {
          status: 200,
          headers: {
            "Content-Type": "text/csv",
            "Content-Disposition": `attachment; filename="activity_templates_export_${Date.now()}.csv"`
          }
        });
      } else {
        return new Response(JSON.stringify({
          metadata: {
            export_date: (/* @__PURE__ */ new Date()).toISOString(),
            total_records: templates.results.length,
            filters: { category }
          },
          data: templates.results
        }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      }
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/exports/all" && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const format = searchParams.get("format") || "json";
      const pilotId = searchParams.get("pilot_id");
      const startDate = searchParams.get("start_date");
      const endDate = searchParams.get("end_date");
      const tables = [
        "users",
        "pilots",
        "schools",
        "activity_templates",
        "activities",
        "activity_survey_responses",
        "student_survey_responses",
        "volunteer_survey_responses"
      ];
      const exportData = {};
      for (const table of tables) {
        let conditions = [`${table}.deleted_at IS NULL`];
        let params = [];
        if (startDate && table !== "activity_templates") {
          conditions.push(`DATE(${table}.created_at) >= ?`);
          params.push(startDate);
        }
        if (endDate && table !== "activity_templates") {
          conditions.push(`DATE(${table}.created_at) <= ?`);
          params.push(endDate);
        }
        if (pilotId && ["activities", "activity_survey_responses", "student_survey_responses", "volunteer_survey_responses"].includes(table)) {
          conditions.push(`${table}.pilot_id = ?`);
          params.push(pilotId);
        }
        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
        const data = await env["evergreen0-db"].prepare(`
          SELECT * FROM ${table} ${whereClause} ORDER BY created_at DESC LIMIT 1000
        `).bind(...params).all();
        exportData[table] = data.results;
      }
      if (format === "csv") {
        return new Response(JSON.stringify({
          metadata: {
            export_date: (/* @__PURE__ */ new Date()).toISOString(),
            note: "For full CSV export with multiple tables, please export each table individually or implement zip export",
            filters: {
              pilot_id: pilotId,
              start_date: startDate,
              end_date: endDate
            }
          },
          data: exportData
        }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      } else {
        return new Response(JSON.stringify({
          metadata: {
            export_date: (/* @__PURE__ */ new Date()).toISOString(),
            total_records: Object.values(exportData).reduce((sum, arr) => sum + arr.length, 0),
            filters: {
              pilot_id: pilotId,
              start_date: startDate,
              end_date: endDate
            }
          },
          data: exportData
        }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      }
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  return null;
}
__name(handleExportRoutes, "handleExportRoutes");

// backend/src/routes/phase6/school.routes.ts
init_modules_watch_stub();
init_auth_helper();
async function handleSchoolRoutes(req, env) {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;
  if (path === "/api/schools" && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["admin", "coordinator", "volunteer"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const searchParams = url.searchParams;
      const pilotId = searchParams.get("pilot_id");
      let query = `
        SELECT 
          s.id,
          s.name,
          s.province,
          s.district,
          s.address,
          s.city,
          s.state,
          s.pilot_id,
          s.created_at,
          s.updated_at,
          p.name as pilot_name
        FROM schools s
        LEFT JOIN pilots p ON s.pilot_id = p.id
        WHERE s.deleted_at IS NULL
      `;
      const params = [];
      if (user.roles.includes("coordinator") && !user.roles.includes("admin")) {
        const userPilot = await env["evergreen0-db"].prepare("SELECT pilot_id FROM user_pilots WHERE user_id = ?").bind(user.id).first();
        if (userPilot) {
          query += " AND s.pilot_id = ?";
          params.push(userPilot.pilot_id);
        }
      } else if (pilotId) {
        query += " AND s.pilot_id = ?";
        params.push(pilotId);
      }
      query += " ORDER BY s.name";
      const schools = await env["evergreen0-db"].prepare(query).bind(...params).all();
      return new Response(JSON.stringify({
        success: true,
        data: schools.results,
        count: schools.results.length,
        message: schools.results.length > 0 ? "Schools retrieved successfully" : "No schools found"
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({
        success: false,
        error: error.message || "Failed to fetch schools"
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/schools" && method === "POST") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["admin", "coordinator"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const body = await req.json();
      const { name, province, district, address, pilot_id } = body;
      if (!name || !pilot_id) {
        return new Response(JSON.stringify({
          success: false,
          // FIX: Add success field
          error: "Name and pilot_id are required"
        }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      if (user.roles.includes("coordinator") && !user.roles.includes("admin")) {
        const userPilot = await env["evergreen0-db"].prepare("SELECT pilot_id FROM user_pilots WHERE user_id = ?").bind(user.id).first();
        if (!userPilot || userPilot.pilot_id !== pilot_id) {
          return new Response(JSON.stringify({
            success: false,
            // FIX: Add success field
            error: "Coordinator can only create schools for their own pilot"
          }), {
            status: 403,
            headers: { "Content-Type": "application/json" }
          });
        }
      }
      const schoolId = crypto.randomUUID();
      await env["evergreen0-db"].prepare(`
          INSERT INTO schools (id, name, province, district, address, pilot_id, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `).bind(schoolId, name, province || null, district || null, address || null, pilot_id).run();
      const school = await env["evergreen0-db"].prepare("SELECT * FROM schools WHERE id = ?").bind(schoolId).first();
      return new Response(JSON.stringify({
        success: true,
        data: school,
        message: "School created successfully"
      }), {
        status: 201,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({
        success: false,
        error: error.message || "Failed to create school"
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  return null;
}
__name(handleSchoolRoutes, "handleSchoolRoutes");

// backend/src/routes/phase6/dashboard.routes.ts
init_modules_watch_stub();
init_auth_helper();
async function handleDashboardRoutes(req, env) {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;
  if (path === "/api/dashboard/volunteer" && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["volunteer"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const userPilot = await env["evergreen0-db"].prepare(`
        SELECT p.id as pilot_id, p.name as pilot_name
        FROM user_pilots up
        LEFT JOIN pilots p ON up.pilot_id = p.id
        WHERE up.user_id = ?
      `).bind(user.id).first();
      const activityStats = await env["evergreen0-db"].prepare(`
        SELECT 
          COUNT(*) as total_activities,
          SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as draft_count,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_count,
          SUM(CASE WHEN status = 'in_edit' THEN 1 ELSE 0 END) as in_edit_count,
          SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved_count,
          SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected_count,
          SUM(CASE WHEN scheduled_date >= DATE('now') THEN 1 ELSE 0 END) as upcoming_count,
          SUM(CASE WHEN scheduled_date < DATE('now') AND status = 'approved' THEN 1 ELSE 0 END) as completed_count
        FROM activities 
        WHERE volunteer_id = ? AND deleted_at IS NULL
      `).bind(user.id).first();
      const recentActivities = await env["evergreen0-db"].prepare(`
        SELECT 
          a.id, a.title, a.status, a.scheduled_date, a.actual_date,
          s.name as school_name,
          p.name as pilot_name
        FROM activities a
        LEFT JOIN schools s ON a.school_id = s.id
        LEFT JOIN pilots p ON a.pilot_id = p.id
        WHERE a.volunteer_id = ? AND a.deleted_at IS NULL
        ORDER BY a.updated_at DESC
        LIMIT 10
      `).bind(user.id).all();
      const upcomingActivities = await env["evergreen0-db"].prepare(`
        SELECT 
          a.id, a.title, a.status, a.scheduled_date,
          s.name as school_name
        FROM activities a
        LEFT JOIN schools s ON a.school_id = s.id
        WHERE a.volunteer_id = ? 
          AND a.deleted_at IS NULL
          AND a.scheduled_date >= DATE('now')
          AND a.scheduled_date <= DATE('now', '+7 days')
        ORDER BY a.scheduled_date
        LIMIT 5
      `).bind(user.id).all();
      const surveyStats = await env["evergreen0-db"].prepare(`
        SELECT 
          COUNT(DISTINCT a.id) as total_activities,
          COUNT(DISTINCT asr.activity_id) as surveyed_activities
        FROM activities a
        LEFT JOIN activity_survey_responses asr ON a.id = asr.activity_id
        WHERE a.volunteer_id = ? 
          AND a.deleted_at IS NULL
          AND a.status = 'approved'
      `).bind(user.id).first();
      return new Response(JSON.stringify({
        user: {
          id: user.id,
          full_name: user.full_name,
          email: user.email,
          pilot: userPilot
        },
        statistics: {
          activities: activityStats,
          surveys: {
            completed: surveyStats.surveyed_activities || 0,
            total: surveyStats.total_activities || 0,
            completion_rate: surveyStats.total_activities > 0 ? Math.round(surveyStats.surveyed_activities / surveyStats.total_activities * 100) : 0
          }
        },
        recentActivities: recentActivities.results,
        upcomingActivities: upcomingActivities.results,
        summary: {
          message: `You have ${activityStats.upcoming_count} upcoming activities and ${activityStats.completed_count} completed activities.`,
          pendingApproval: activityStats.pending_count > 0 ? `You have ${activityStats.pending_count} activities pending approval.` : null,
          needsAttention: activityStats.in_edit_count > 0 ? `You have ${activityStats.in_edit_count} activities that need edits.` : null
        }
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/dashboard/coordinator" && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["coordinator"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const userPilot = await env["evergreen0-db"].prepare(`
        SELECT p.* 
        FROM user_pilots up
        LEFT JOIN pilots p ON up.pilot_id = p.id
        WHERE up.user_id = ?
      `).bind(user.id).first();
      if (!userPilot) {
        return new Response(JSON.stringify({ error: "No pilot assigned to coordinator" }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }
      const pendingApprovals = await env["evergreen0-db"].prepare(`
        SELECT COUNT(*) as count
        FROM activities 
        WHERE pilot_id = ? 
          AND status IN ('pending', 'in_edit')
          AND deleted_at IS NULL
      `).bind(userPilot.id).first();
      const activityStatusStats = await env["evergreen0-db"].prepare(`
        SELECT 
          status,
          COUNT(*) as count
        FROM activities 
        WHERE pilot_id = ? AND deleted_at IS NULL
        GROUP BY status
      `).bind(userPilot.id).all();
      const volunteerStats = await env["evergreen0-db"].prepare(`
        SELECT 
          COUNT(DISTINCT u.id) as total_volunteers,
          COUNT(DISTINCT a.volunteer_id) as active_volunteers,
          COUNT(DISTINCT CASE WHEN a.scheduled_date >= DATE('now', '-30 days') THEN a.volunteer_id END) as recent_volunteers
        FROM user_pilots up
        LEFT JOIN users u ON up.user_id = u.id
        LEFT JOIN user_roles ur ON u.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        LEFT JOIN activities a ON u.id = a.volunteer_id AND a.deleted_at IS NULL
        WHERE up.pilot_id = ? AND r.name = 'volunteer'
      `).bind(userPilot.id).first();
      const recentPending = await env["evergreen0-db"].prepare(`
        SELECT 
          a.id, a.title, a.status, a.scheduled_date, a.created_at,
          u.full_name as volunteer_name,
          s.name as school_name
        FROM activities a
        LEFT JOIN users u ON a.volunteer_id = u.id
        LEFT JOIN schools s ON a.school_id = s.id
        WHERE a.pilot_id = ? 
          AND a.status IN ('pending', 'in_edit')
          AND a.deleted_at IS NULL
        ORDER BY a.updated_at DESC
        LIMIT 10
      `).bind(userPilot.id).all();
      const surveyStats = await env["evergreen0-db"].prepare(`
        SELECT 
          COUNT(DISTINCT a.id) as total_approved_activities,
          COUNT(DISTINCT asr.activity_id) as surveyed_activities,
          COUNT(DISTINCT CASE WHEN a.actual_date >= DATE('now', '-30 days') THEN a.id END) as recent_activities,
          COUNT(DISTINCT CASE WHEN a.actual_date >= DATE('now', '-30 days') THEN asr.activity_id END) as recent_surveyed
        FROM activities a
        LEFT JOIN activity_survey_responses asr ON a.id = asr.activity_id
        WHERE a.pilot_id = ? 
          AND a.deleted_at IS NULL
          AND a.status = 'approved'
      `).bind(userPilot.id).first();
      const studentSurveyStats = await env["evergreen0-db"].prepare(`
        SELECT 
          COUNT(*) as total_surveys,
          SUM(total_students) as total_students,
          MAX(submitted_at) as last_submission
        FROM student_survey_responses
        WHERE pilot_id = ?
      `).bind(userPilot.id).first();
      return new Response(JSON.stringify({
        pilot: userPilot,
        statistics: {
          pendingApprovals: pendingApprovals.count || 0,
          activityStatus: activityStatusStats.results.reduce((acc, curr) => {
            acc[curr.status] = curr.count;
            return acc;
          }, {}),
          volunteers: volunteerStats,
          surveys: {
            activitySurveys: {
              completed: surveyStats.surveyed_activities || 0,
              total: surveyStats.total_approved_activities || 0,
              completion_rate: surveyStats.total_approved_activities > 0 ? Math.round(surveyStats.surveyed_activities / surveyStats.total_approved_activities * 100) : 0,
              recent_completion_rate: surveyStats.recent_activities > 0 ? Math.round(surveyStats.recent_surveyed / surveyStats.recent_activities * 100) : 0
            },
            studentSurveys: studentSurveyStats
          }
        },
        recentPendingActivities: recentPending.results,
        alerts: [
          pendingApprovals.count > 0 ? { type: "warning", message: `${pendingApprovals.count} activities pending review` } : null,
          surveyStats.total_approved_activities > 0 && surveyStats.surveyed_activities / surveyStats.total_approved_activities < 0.7 ? { type: "info", message: "Activity survey completion rate is below 70%" } : null
        ].filter(Boolean)
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  if (path === "/api/dashboard/admin" && method === "GET") {
    try {
      const auth = await authenticateAndAuthorize(req, env, ["admin"]);
      if (auth.errorResponse) return auth.errorResponse;
      const { user } = auth;
      const systemStats = await env["evergreen0-db"].prepare(`
        SELECT 
          -- Pilots
          (SELECT COUNT(*) FROM pilots WHERE deleted_at IS NULL) as total_pilots,
          (SELECT COUNT(*) FROM pilots WHERE status = 'active' AND deleted_at IS NULL) as active_pilots,
          
          -- Users
          (SELECT COUNT(DISTINCT u.id) FROM users u 
           LEFT JOIN user_roles ur ON u.id = ur.user_id
           LEFT JOIN roles r ON ur.role_id = r.id
           WHERE r.name IN ('volunteer', 'coordinator', 'admin')) as total_users,
          
          -- Activities
          (SELECT COUNT(*) FROM activities WHERE deleted_at IS NULL) as total_activities,
          (SELECT COUNT(*) FROM activities WHERE status = 'approved' AND deleted_at IS NULL) as approved_activities,
          (SELECT COUNT(*) FROM activities WHERE scheduled_date >= DATE('now') AND deleted_at IS NULL) as upcoming_activities,
          
          -- Schools
          (SELECT COUNT(*) FROM schools WHERE deleted_at IS NULL) as total_schools,
          
          -- Surveys
          (SELECT COUNT(*) FROM activity_survey_responses) as activity_surveys,
          (SELECT COUNT(*) FROM student_survey_responses) as student_surveys,
          (SELECT COUNT(*) FROM volunteer_survey_responses) as volunteer_surveys
      `).first();
      const pilotStats = await env["evergreen0-db"].prepare(`
        SELECT 
          p.id, p.name, p.status,
          COUNT(DISTINCT up.user_id) as user_count,
          COUNT(DISTINCT a.id) as activity_count,
          COUNT(DISTINCT CASE WHEN a.status = 'approved' THEN a.id END) as approved_activities,
          COUNT(DISTINCT s.id) as school_count
        FROM pilots p
        LEFT JOIN user_pilots up ON p.id = up.pilot_id
        LEFT JOIN activities a ON p.id = a.pilot_id AND a.deleted_at IS NULL
        LEFT JOIN schools s ON p.id = s.pilot_id AND s.deleted_at IS NULL
        WHERE p.deleted_at IS NULL
        GROUP BY p.id, p.name, p.status
        ORDER BY p.name
      `).all();
      const recentActivity = await env["evergreen0-db"].prepare(`
        SELECT 
          'activity_created' as type,
          a.id as entity_id,
          a.title as entity_name,
          u.full_name as user_name,
          a.created_at as timestamp
        FROM activities a
        LEFT JOIN users u ON a.volunteer_id = u.id
        WHERE a.deleted_at IS NULL
        UNION ALL
        SELECT 
          'survey_submitted' as type,
          asr.id as entity_id,
          'Activity Survey' as entity_name,
          u.full_name as user_name,
          asr.created_at as timestamp
        FROM activity_survey_responses asr
        LEFT JOIN users u ON asr.submitted_by = u.id
        UNION ALL
        SELECT 
          'user_registered' as type,
          u.id as entity_id,
          u.email as entity_name,
          u.full_name as user_name,
          u.created_at as timestamp
        FROM users u
        WHERE u.created_at >= DATE('now', '-7 days')
        ORDER BY timestamp DESC
        LIMIT 20
      `).all();
      const userDistribution = await env["evergreen0-db"].prepare(`
        SELECT 
          r.name as role,
          COUNT(DISTINCT u.id) as user_count
        FROM users u
        LEFT JOIN user_roles ur ON u.id = ur.user_id
        LEFT JOIN roles r ON ur.role_id = r.id
        WHERE r.name IS NOT NULL
        GROUP BY r.name
        ORDER BY user_count DESC
      `).all();
      const activityDistribution = await env["evergreen0-db"].prepare(`
        SELECT 
          status,
          COUNT(*) as count
        FROM activities 
        WHERE deleted_at IS NULL
        GROUP BY status
        ORDER BY count DESC
      `).all();
      return new Response(JSON.stringify({
        user: {
          id: user.id,
          full_name: user.full_name,
          email: user.email,
          role: "admin"
        },
        systemStatistics: systemStats,
        pilots: {
          summary: pilotStats.results,
          total: systemStats.total_pilots,
          active: systemStats.active_pilots
        },
        users: {
          distribution: userDistribution.results,
          total: systemStats.total_users
        },
        activities: {
          distribution: activityDistribution.results,
          total: systemStats.total_activities,
          approved: systemStats.approved_activities,
          upcoming: systemStats.upcoming_activities
        },
        surveys: {
          activity: systemStats.activity_surveys,
          student: systemStats.student_surveys,
          volunteer: systemStats.volunteer_surveys,
          total: systemStats.activity_surveys + systemStats.student_surveys + systemStats.volunteer_surveys
        },
        schools: {
          total: systemStats.total_schools
        },
        recentActivity: recentActivity.results,
        summary: {
          systemHealth: systemStats.total_pilots > 0 ? "operational" : "no_pilots",
          message: `System is running with ${systemStats.total_pilots} pilots, ${systemStats.total_users} users, and ${systemStats.total_activities} activities.`
        }
      }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  return null;
}
__name(handleDashboardRoutes, "handleDashboardRoutes");

// backend/src/index.ts
function withCors(response) {
  const newHeaders = new Headers(response.headers);
  newHeaders.set("Access-Control-Allow-Origin", "*");
  newHeaders.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS, PATCH");
  newHeaders.set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-File-Id");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: newHeaders
  });
}
__name(withCors, "withCors");
var src_default = {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;
    console.log(`[${(/* @__PURE__ */ new Date()).toISOString()}] ${req.method} ${path}`);
    if (req.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS, PATCH",
          "Access-Control-Allow-Headers": "Content-Type, Authorization, X-File-Id"
        }
      });
    }
    if (path.startsWith("/api/media") || path.match(/^\/api\/activities\/[^\/]+\/media\/?$/)) {
      const { handleMediaRoutes: handleMediaRoutes2 } = await Promise.resolve().then(() => (init_media_routes(), media_routes_exports));
      console.log(`Routing to handleMediaRoutes: ${path}`);
      const response = await handleMediaRoutes2(req, env);
      return response ? withCors(response) : withCors(new Response("Media route not found", { status: 404 }));
    }
    if (path.startsWith("/api/schools")) {
      const response = await handleSchoolRoutes(req, env);
      return response ? withCors(response) : withCors(new Response("School route not found", { status: 404 }));
    }
    if (path.startsWith("/api/auth")) {
      const response = await handleAuthRoutes(req, env);
      return response ? withCors(response) : withCors(new Response("Auth route not found", { status: 404 }));
    }
    const protectedResponse = await protectedRoutes(req, env);
    if (protectedResponse) return withCors(protectedResponse);
    if (path.startsWith("/api/photos") && !path.includes("/media")) {
      try {
        const { handlePhotoRoutes: handlePhotoRoutes2 } = await Promise.resolve().then(() => (init_photo_routes(), photo_routes_exports));
        console.log(`Routing to handlePhotoRoutes: ${path}`);
        const response = await handlePhotoRoutes2(req, env);
        return response ? withCors(response) : withCors(new Response("Photo route not found", { status: 404 }));
      } catch (error) {
        console.error("Error loading photo routes:", error);
        return withCors(new Response("Photo route handler not available", { status: 500 }));
      }
    }
    if (path.startsWith("/api/pilots")) {
      const response = await handlePilotRoutes(req, env);
      return response ? withCors(response) : withCors(new Response("Pilot route not found", { status: 404 }));
    }
    if (path.startsWith("/api/activity-templates")) {
      const response = await handleActivityTemplateRoutes(req, env);
      return response ? withCors(response) : withCors(new Response("Activity template route not found", { status: 404 }));
    }
    if (path.startsWith("/api/survey-templates")) {
      const response = await handleSurveyTemplateRoutes(req, env);
      return response ? withCors(response) : withCors(new Response("Survey template route not found", { status: 404 }));
    }
    if (path.startsWith("/api/survey-assignments")) {
      const response = await handleSurveyAssignmentRoutes(req, env);
      return response ? withCors(response) : withCors(new Response("Survey assignment route not found", { status: 404 }));
    }
    if (path.startsWith("/api/survey-responses")) {
      const response = await handleSurveyResponseRoutes(req, env);
      return response ? withCors(response) : withCors(new Response("Survey response route not found", { status: 404 }));
    }
    if (path.startsWith("/api/exports")) {
      const response = await handleExportRoutes(req, env);
      return response ? withCors(response) : withCors(new Response("Export route not found", { status: 404 }));
    }
    if (path.startsWith("/api/dashboard")) {
      const response = await handleDashboardRoutes(req, env);
      return response ? withCors(response) : withCors(new Response("Dashboard route not found", { status: 404 }));
    }
    if (path.startsWith("/api/activities")) {
      const phase6Response = await handlePhase6ActivityRoutes(req, env);
      if (phase6Response) return withCors(phase6Response);
      if (path.match(/^\/api\/activities\/[^\/]+\/submit$/)) {
        const approvalResponse = await handleApprovalRoutes(req, env);
        if (approvalResponse) return withCors(approvalResponse);
      }
      const legacyResponse = await handleActivityRoutes(req, env);
      return legacyResponse ? withCors(legacyResponse) : withCors(new Response("Activity route not found", { status: 404 }));
    }
    if (path.startsWith("/api/users")) {
      const response = await handleUserRoutes(req, env);
      return response ? withCors(response) : withCors(new Response("User route not found", { status: 404 }));
    }
    if (path.startsWith("/api/approvals")) {
      const response = await handleApprovalRoutes(req, env);
      return response ? withCors(response) : withCors(new Response("Approval route not found", { status: 404 }));
    }
    if (path.startsWith("/api/reports")) {
      const response = await handleReportRoutes(req, env);
      return response ? withCors(response) : withCors(new Response("Report route not found", { status: 404 }));
    }
    if (path.startsWith("/api/comments")) {
      const response = await handleCommentRoutes(req, env);
      return response ? withCors(response) : withCors(new Response("Comment route not found", { status: 404 }));
    }
    return withCors(new Response("Route not found", { status: 404 }));
  }
};

// ../AppData/Roaming/npm/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
init_modules_watch_stub();
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../AppData/Roaming/npm/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
init_modules_watch_stub();
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    return Response.json(error, {
      status: 500,
      headers: { "MF-Experimental-Error-Stack": "true" }
    });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-OBxnWA/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = src_default;

// ../AppData/Roaming/npm/node_modules/wrangler/templates/middleware/common.ts
init_modules_watch_stub();
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-OBxnWA/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
