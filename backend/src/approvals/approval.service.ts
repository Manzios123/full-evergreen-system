import { randomUUID } from "crypto"

export async function reviewActivity(
  env: any,
  coordinatorId: string,
  activityId: string,
  decision: "approved" | "rejected",
  comment?: string
) {
  await env.DB.prepare(`
    UPDATE activities
    SET status = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `)
    .bind(decision, activityId)
    .run()

  await env.DB.prepare(`
    INSERT INTO activity_approvals (
      id, activity_id, coordinator_id, decision, comment
    ) VALUES (?, ?, ?, ?, ?)
  `)
    .bind(
      randomUUID(),
      activityId,
      coordinatorId,
      decision,
      comment ?? null
    )
    .run()
}
export async function resubmitActivity(
  env: any,
  activityId: string,
  volunteerId: string,
  updates: Partial<{ title: string; description: string }>
) {
  await env.DB.prepare(`
    UPDATE activities
    SET title = COALESCE(?, title),
        description = COALESCE(?, description),
        status = 'pending',
        updated_at = CURRENT_TIMESTAMP
    WHERE id = ? AND volunteer_id = ?
  `)
    .bind(
      updates.title ?? null,
      updates.description ?? null,
      activityId,
      volunteerId
    )
    .run()
}
