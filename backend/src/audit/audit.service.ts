import { randomUUID } from "crypto"

export async function logAudit(
  env: any,
  actorId: string,
  action: string,
  entityType?: string,
  entityId?: string
) {
  await env.DB.prepare(`
    INSERT INTO audit_logs (
      id, actor_id, action, entity_type, entity_id
    ) VALUES (?, ?, ?, ?, ?)
  `)
    .bind(
      randomUUID(),
      actorId,
      action,
      entityType ?? null,
      entityId ?? null
    )
    .run()
}
