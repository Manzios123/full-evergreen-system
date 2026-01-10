import { Env } from "../env"

export async function requireRole(
  env: Env,
  userId: string,
  role: string
) {
  const result = await env.DB.prepare(
    `SELECT 1 FROM user_roles WHERE user_id = ? AND role = ?`
  )
    .bind(userId, role)
    .first()

  if (!result) {
    throw new Response("Forbidden", { status: 403 })
  }
}
