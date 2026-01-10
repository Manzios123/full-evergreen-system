import { loginController } from "../controllers/auth.controller";

export function authRoutes(request: Request, env: any) {
  const url = new URL(request.url);

  if (request.method === "POST" && url.pathname === "/auth/login") {
    return loginController(request, env);
  }

  return null;
}
