import { randomUUID } from "crypto"

export async function createReport(
  env: any,
  coordinatorId: string,
  start: string,
  end: string
) {
  const id = randomUUID()

  await env.DB.prepare(`
    INSERT INTO reports (
      id, coordinator_id, period_start, period_end
    ) VALUES (?, ?, ?, ?)
  `)
    .bind(id, coordinatorId, start, end)
    .run()

  return id
}
export async function sendReport(
  env: any,
  reportId: string
) {
  await env.DB.prepare(`
    UPDATE reports
    SET status = 'sent'
    WHERE id = ?
  `)
    .bind(reportId)
    .run()
}
