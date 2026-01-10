export async function getUserByEmail(email: string, db: any) {
  const res = await db.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
  return res || null;
}
