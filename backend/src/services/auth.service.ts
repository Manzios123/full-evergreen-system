import { verifyPassword } from "../utils/password";
import { signJwt } from "../utils/jwt";
import { nanoid } from "nanoid";

type Env = {
  evergreen0_db: D1Database;
  JWT_SECRET: string;
};

export async function loginUser(
  env: Env,
  email: string,
  password: string
) {
  const user = await env.evergreen0_db
    .prepare(
      `SELECT id, email, password_hash, role, is_active
       FROM users WHERE email = ?`
    )
    .bind(email)
    .first();

  if (!user || !user.is_active) {
    throw new Error("Invalid credentials");
  }

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) {
    throw new Error("Invalid credentials");
  }

  const token = await signJwt(
    { userId: user.id, role: user.role },
    env.JWT_SECRET
  );

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
    },
  };
}
