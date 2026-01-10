import { Env } from "../env"

export async function requireAuth(
  request: Request,
  env: Env
): Promise<{ userId: string }> {
  const auth = request.headers.get("Authorization")
  if (!auth || !auth.startsWith("Bearer ")) {
    throw new Response("Unauthorized", { status: 401 })
  }

  const token = auth.replace("Bearer ", "")
  const [, payload] = token.split(".")
  const decoded = JSON.parse(atob(payload))

  return { userId: decoded.sub }
}
