import { signJWT } from '../utils/jwt';

export async function handleAuthRoutes(
  req: Request,
  env: any
): Promise<Response | null> {

  const url = new URL(req.url);
  const path = url.pathname;

  // LOGIN
  if (req.method === 'POST' && path === '/api/auth/login') {
    const body = await req.json();
    const { email, password } = body;

    // ⚠️ TEMP: mock user (replace with DB later)
    if (email !== 'owner@evergreen.test' || password !== 'test1234') {
      return new Response(
        JSON.stringify({ error: 'Invalid credentials' }),
        { status: 401 }
      );
    }

    const user = {
      id: 1,
      email,
      role: 'owner'
    };

    const token = await signJWT(
      {
        userId: user.id,
        role: user.role
      },
      env.JWT_SECRET
    );

    return Response.json({
      status: 'ok',
      token,
      user
    });
  }

  return null;
}
