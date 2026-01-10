import { verifyJwt } from '../utils/jwt';

export async function protectedRoutes(req: Request, env: any) {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { 'Content-Type': 'application/json' } });
  }

  const token = authHeader.split(' ')[1];
  const payload = verifyJwt(token, env.JWT_SECRET);
  if (!payload) {
    return new Response(JSON.stringify({ error: 'Invalid token' }), { status: 401, headers: { 'Content-Type': 'application/json' } });
  }

  // Attach user info to env for downstream routes if needed
  (env as any).user = payload;

  return null; // allow the next handler to continue
}
