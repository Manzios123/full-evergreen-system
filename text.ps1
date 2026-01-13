# Test with CORS headers
curl -X OPTIONS "https://evergreen-backend-prod.manzisamuel876.workers.dev/api/auth/login" `
  -H "Origin: http://localhost:3000" `
  -H "Access-Control-Request-Method: POST" `
  -H "Access-Control-Request-Headers: Content-Type, Authorization" `
  -v

# Test regular request with Origin header
curl -X POST "https://evergreen-backend-prod.manzisamuel876.workers.dev/api/auth/login" `
  -H "Origin: http://localhost:3000" `
  -H "Content-Type: application/json" `
  -d '{"email":"admin@evergreen.test","password":"test1234"}' `
  -v