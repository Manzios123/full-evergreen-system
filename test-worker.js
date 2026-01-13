addEventListener('fetch', event => {
  event.respondWith(handleRequest(event.request));
});

async function handleRequest(request) {
  // Handle CORS preflight requests
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': 'http://localhost:3000',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Max-Age': '86400',
      }
    });
  }

  // Your existing routes
  const url = new URL(request.url);
  
  // Health endpoint
  if (url.pathname === '/api/health') {
    return new Response(JSON.stringify({ status: 'ok', time: new Date().toISOString() }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': 'http://localhost:3000',
        'Access-Control-Allow-Credentials': 'true',
      }
    });
  }
  
  // Login endpoint
  if (url.pathname === '/api/auth/login' && request.method === 'POST') {
    try {
      const body = await request.json();
      
      // Check credentials (simplified - replace with your actual auth)
      if (body.email === 'admin@evergreen.test' && body.password === 'test1234') {
        const token = 'test-jwt-token-' + Date.now();
        return new Response(JSON.stringify({
          success: true,
          token: token,
          user: {
            id: 'user_admin_001',
            email: 'admin@evergreen.test',
            name: 'User Admin',
            roles: ['admin']
          }
        }), {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': 'http://localhost:3000',
            'Access-Control-Allow-Credentials': 'true',
          }
        });
      } else {
        return new Response(JSON.stringify({
          error: 'Invalid credentials',
          message: 'Invalid email or password'
        }), {
          status: 401,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': 'http://localhost:3000',
            'Access-Control-Allow-Credentials': 'true',
          }
        });
      }
    } catch (error) {
      return new Response(JSON.stringify({
        error: 'Internal server error',
        message: error.message
      }), {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': 'http://localhost:3000',
          'Access-Control-Allow-Credentials': 'true',
        }
      });
    }
  }
  
  // Default response for unknown routes
  return new Response(JSON.stringify({
    error: 'Not found',
    message: 'Route not found'
  }), {
    status: 404,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': 'http://localhost:3000',
      'Access-Control-Allow-Credentials': 'true',
    }
  });
}
