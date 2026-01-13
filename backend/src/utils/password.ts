// Simple SHA-256 password hashing for Cloudflare Workers
export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function comparePassword(password: string, storedHash: string): Promise<boolean> {
  try {
    const hash = await hashPassword(password);
    return hash.toLowerCase() === storedHash.toLowerCase();
  } catch (error) {
    console.error('Password comparison error:', error);
    return false;
  }
}
