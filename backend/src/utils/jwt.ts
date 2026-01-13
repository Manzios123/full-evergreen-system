import { sign, verify, decode } from '@tsndr/cloudflare-worker-jwt';

export async function signJWT(payload: any, secret: string): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60);
  const payloadWithExp = { ...payload, exp };
  
  return await sign(payloadWithExp, secret);
}

export async function verifyJWT(token: string, secret: string, env?: any): Promise<any> {
  try {
    // Check if token has valid JWT format (3 parts)
    const parts = token.split('.');
    if (parts.length !== 3) {
      console.log('Invalid JWT format: token must have 3 parts');
      return null;
    }
    
    const isValid = await verify(token, secret);
    if (!isValid) {
      console.log('Token signature is invalid');
      return null;
    }
    
    const decoded = decode(token);
    
    // Check if token is expired
    const currentTime = Math.floor(Date.now() / 1000);
    if (decoded.payload.exp && decoded.payload.exp < currentTime) {
      console.log('Token has expired');
      return null;
    }
    
    // Return the decoded payload
    return decoded.payload;
  } catch (error: any) {
    console.log('JWT verification error:', error.message);
    return null;
  }
}

/**
 * Authenticate user by checking database with email/password
 * Returns JWT token if credentials are valid
 */
export async function authenticateUser(
  email: string, 
  password: string, 
  secret: string,
  db: any
): Promise<{ success: boolean; token?: string; user?: any; error?: string }> {
  try {
    // 1. Find user by email
    const userQuery = await db.prepare(
      'SELECT id, email, full_name, password_hash, is_active FROM users WHERE email = ?'
    ).bind(email).first();
    
    if (!userQuery) {
      return { success: false, error: 'User not found' };
    }
    
    // 2. Verify password
    const hash = await hashPassword(password);
    if (hash.toLowerCase() !== userQuery.password_hash.toLowerCase()) {
      return { success: false, error: 'Invalid password' };
    }
    
    // 3. Get user roles
    const rolesQuery = await db.prepare('SELECT r.name as role FROM user_roles ur JOIN roles r ON ur.role_id = r.id WHERE ur.user_id = ?').bind(userQuery.id).all();
    
    const roles = rolesQuery.results.map((row: any) => row.role);
    
    // 4. Create JWT payload
    const payload = {
      userId: userQuery.id,
      email: userQuery.email,
      fullName: userQuery.full_name,
      roles: roles,
      isActive: userQuery.is_active === 1
    };
    
    // 5. Sign JWT token
    const token = await signJWT(payload, secret);
    
    return {
      success: true,
      token,
      user: {
        id: userQuery.id,
        email: userQuery.email,
        fullName: userQuery.full_name,
        roles: roles,
        isActive: userQuery.is_active === 1
      }
    };
    
  } catch (error: any) {
    console.error('Authentication error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Verify JWT and check database for user existence/status
 */
export async function verifyAndGetUser(
  token: string, 
  secret: string, 
  db: any
): Promise<{ success: boolean; user?: any; error?: string }> {
  try {
    // 1. Verify JWT
    const payload = await verifyJWT(token, secret);
    if (!payload) {
      return { success: false, error: 'Invalid token' };
    }
    
    // 2. Get fresh user data from database
    const userQuery = await db.prepare(
      'SELECT id, email, full_name, is_active FROM users WHERE id = ? AND is_active = 1'
    ).bind(payload.userId).first();
    
    if (!userQuery) {
      return { success: false, error: 'User not found or inactive' };
    }
    
    // 3. Get fresh roles from database
    const rolesQuery = await db.prepare('SELECT r.name as role FROM user_roles ur JOIN roles r ON ur.role_id = r.id WHERE ur.user_id = ?').bind(payload.userId).all();
    
    const roles = rolesQuery.results.map((row: any) => row.role);
    
    return {
      success: true,
      user: {
        id: userQuery.id,
        email: userQuery.email,
        fullName: userQuery.full_name,
        roles: roles,
        isActive: userQuery.is_active === 1
      }
    };
    
  } catch (error: any) {
    console.error('User verification error:', error);
    return { success: false, error: error.message };
  }
}

// Helper function: hash password (moved from password.ts for completeness)
async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}