import { verifyJwt } from "../utils/jwt";

export async function requireAuth(
  request: Request,
  env: any
): Promise<{ userId: string; role: string }> {
  const authHeader = request.headers.get("Authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new Error("Unauthorized");
  }

  const token = authHeader.replace("Bearer ", "").trim();
  const payload = await verifyJwt(token, env.JWT_SECRET);

  if (!payload) {
    throw new Error("Unauthorized");
  }

  return {
    userId: payload.userId,
    role: payload.role,
  };
}
