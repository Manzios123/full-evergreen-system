export async function handleUserRoutes(
    req: Request,
    env: any
  ): Promise<Response | null> {
    const url = new URL(req.url);
  
    if (req.method === "GET" && url.pathname === "/api/users/me") {
      const user = (env as any).user; // set by protectedRoutes
      return new Response(JSON.stringify(user), {
        headers: { "Content-Type": "application/json" },
      });
    }
  
    return null;
  }
  