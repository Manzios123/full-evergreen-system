import { randomUUID } from "crypto"

export async function addComment(
  env: any,
  authorId: string,
  entityType: "activity" | "report",
  entityId: string,
  content: string
) {
  await env.DB.prepare(`
    INSERT INTO comments (
      id, entity_type, entity_id, author_id, content
    ) VALUES (?, ?, ?, ?, ?)
  `)
    .bind(
      randomUUID(),
      entityType,
      entityId,
      authorId,
      content
    )
    .run()
}
