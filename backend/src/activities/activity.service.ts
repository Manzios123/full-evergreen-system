import { randomUUID } from "crypto"

export async function submitActivity(
  env: any,
  volunteerId: string,
  data: Omit<Activity, "id" | "status" | "volunteerId">
) {
  const id = randomUUID()

  await env.DB.prepare(`
    INSERT INTO activities (
      id, volunteer_id, school_id, title, description, activity_date
    ) VALUES (?, ?, ?, ?, ?, ?)
  `)
    .bind(
      id,
      volunteerId,
      data.schoolId,
      data.title,
      data.description ?? null,
      data.activityDate
    )
    .run()

  return id
}
