var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// backend/src/utils/jwt.ts
var encoder = new TextEncoder();
function base64UrlEncode(data) {
  return btoa(String.fromCharCode(...data)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
__name(base64UrlEncode, "base64UrlEncode");
function base64UrlDecode(str) {
  str = str.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(str), (c) => c.charCodeAt(0));
}
__name(base64UrlDecode, "base64UrlDecode");
async function signJWT(payload, secret, expiresInSeconds = 60 * 60) {
  const header = {
    alg: "HS256",
    typ: "JWT"
  };
  const now = Math.floor(Date.now() / 1e3);
  const fullPayload = {
    ...payload,
    iat: now,
    exp: now + expiresInSeconds
  };
  const headerEncoded = base64UrlEncode(
    encoder.encode(JSON.stringify(header))
  );
  const payloadEncoded = base64UrlEncode(
    encoder.encode(JSON.stringify(fullPayload))
  );
  const data = `${headerEncoded}.${payloadEncoded}`;
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(data)
  );
  return `${data}.${base64UrlEncode(new Uint8Array(signature))}`;
}
__name(signJWT, "signJWT");
async function verifyJwt(token, secret) {
  try {
    const [headerB64, payloadB64, signatureB64] = token.split(".");
    if (!signatureB64) return null;
    const data = `${headerB64}.${payloadB64}`;
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      base64UrlDecode(signatureB64),
      encoder.encode(data)
    );
    if (!valid) return null;
    const payload = JSON.parse(
      new TextDecoder().decode(base64UrlDecode(payloadB64))
    );
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1e3)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}
__name(verifyJwt, "verifyJwt");

// backend/src/auth/auth.routes.ts
async function handleAuthRoutes(req, env) {
  const url = new URL(req.url);
  const path = url.pathname;
  if (req.method === "POST" && path === "/api/auth/login") {
    const body = await req.json();
    const { email, password } = body;
    if (email !== "owner@evergreen.test" || password !== "test1234") {
      return new Response(
        JSON.stringify({ error: "Invalid credentials" }),
        { status: 401 }
      );
    }
    const user = {
      id: 1,
      email,
      role: "owner"
    };
    const token = await signJWT(
      {
        userId: user.id,
        role: user.role
      },
      env.JWT_SECRET
    );
    return Response.json({
      status: "ok",
      token,
      user
    });
  }
  return null;
}
__name(handleAuthRoutes, "handleAuthRoutes");

// backend/src/routes/protected.ts
async function protectedRoutes(req, env) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } });
  }
  const token = authHeader.split(" ")[1];
  const payload = verifyJwt(token, env.JWT_SECRET);
  if (!payload) {
    return new Response(JSON.stringify({ error: "Invalid token" }), { status: 401, headers: { "Content-Type": "application/json" } });
  }
  env.user = payload;
  return null;
}
__name(protectedRoutes, "protectedRoutes");

// backend/src/users/user.routes.ts
async function handleUserRoutes(req, env) {
  const url = new URL(req.url);
  if (req.method === "GET" && url.pathname === "/api/users/me") {
    const user = env.user;
    return new Response(JSON.stringify(user), {
      headers: { "Content-Type": "application/json" }
    });
  }
  return null;
}
__name(handleUserRoutes, "handleUserRoutes");

// backend/src/activities/activity.routes.ts
async function handleActivityRoutes(req, env) {
  return null;
}
__name(handleActivityRoutes, "handleActivityRoutes");

// backend/src/approvals/approval.routes.ts
async function handleApprovalRoutes(req, env) {
  return null;
}
__name(handleApprovalRoutes, "handleApprovalRoutes");

// backend/src/reports/report.routes.ts
async function handleReportRoutes(req, env) {
  return null;
}
__name(handleReportRoutes, "handleReportRoutes");

// backend/src/comments/comment.routes.ts
async function handleCommentRoutes(req, env) {
  return null;
}
__name(handleCommentRoutes, "handleCommentRoutes");

// backend/src/index.ts
var src_default = {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;
    if (path.startsWith("/api/auth")) {
      return await handleAuthRoutes(req, env) ?? new Response("Auth route not found", { status: 404 });
    }
    const protectedResponse = await protectedRoutes(req, env);
    if (protectedResponse) return protectedResponse;
    if (path.startsWith("/api/users")) {
      return await handleUserRoutes(req, env) ?? new Response("User route not found", { status: 404 });
    }
    if (path.startsWith("/api/activities")) {
      return await handleActivityRoutes(req, env) ?? new Response("Activity route not found", { status: 404 });
    }
    if (path.startsWith("/api/approvals")) {
      return await handleApprovalRoutes(req, env) ?? new Response("Approval route not found", { status: 404 });
    }
    if (path.startsWith("/api/reports")) {
      return await handleReportRoutes(req, env) ?? new Response("Report route not found", { status: 404 });
    }
    if (path.startsWith("/api/comments")) {
      return await handleCommentRoutes(req, env) ?? new Response("Comment route not found", { status: 404 });
    }
    return new Response("Route not found", { status: 404 });
  }
};

// ../AppData/Roaming/npm/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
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

// .wrangler/tmp/bundle-PMcFRR/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = src_default;

// ../AppData/Roaming/npm/node_modules/wrangler/templates/middleware/common.ts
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

// .wrangler/tmp/bundle-PMcFRR/middleware-loader.entry.ts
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
