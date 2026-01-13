export type UserRole = 'volunteer' | 'coordinator' | 'admin';

// Role hierarchy - higher number = more permissions
const roleRank: Record<UserRole, number> = {
  'volunteer': 1,
  'coordinator': 2,
  'admin': 3,
};

// Check if user has required role (based on hierarchy)
export function hasRequiredRole(
  userRole: UserRole,
  requiredRole: UserRole
): boolean {
  return roleRank[userRole] >= roleRank[requiredRole];
}

// Check if user has ANY of the specified roles
export function hasAnyRole(
  userRole: UserRole,
  allowedRoles: UserRole[]
): boolean {
  return allowedRoles.some(role => 
    userRole === role || roleRank[userRole] >= roleRank[role]
  );
}

// Check if user has ALL of the specified roles (for multiple required roles)
export function hasAllRoles(
  userRole: UserRole,
  requiredRoles: UserRole[]
): boolean {
  return requiredRoles.every(role => 
    userRole === role || roleRank[userRole] >= roleRank[role]
  );
}

// Convert string to UserRole (for type safety)
export function toUserRole(role: string): UserRole | null {
  if (role === 'volunteer' || role === 'coordinator' || role === 'admin') {
    return role as UserRole;
  }
  return null;
}