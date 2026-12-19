export const workspaceRoles = ['OWNER', 'ADMIN', 'MEMBER', 'VIEWER'] as const;
export type WorkspaceRole = (typeof workspaceRoles)[number];

export const permissions = [
  'workspace:read',
  'workspace:update',
  'member:read',
  'member:manage',
  'project:read',
  'project:write',
  'task:read',
  'task:write',
  'comment:read',
  'comment:write',
  'attachment:write',
  'analytics:read',
] as const;
export type Permission = (typeof permissions)[number];

const rolePermissions: Record<WorkspaceRole, ReadonlySet<Permission>> = {
  OWNER: new Set(permissions),
  ADMIN: new Set(permissions.filter((permission) => permission !== 'workspace:update')),
  MEMBER: new Set(['workspace:read', 'member:read', 'project:read', 'project:write', 'task:read', 'task:write', 'comment:read', 'comment:write', 'attachment:write', 'analytics:read']),
  VIEWER: new Set(['workspace:read', 'member:read', 'project:read', 'task:read', 'comment:read', 'analytics:read']),
};

export interface WorkspaceGrant {
  userId: string;
  workspaceId: string;
  role: WorkspaceRole;
}

export function can(role: WorkspaceRole, permission: Permission): boolean {
  return rolePermissions[role].has(permission);
}

export function hasWorkspacePermission(
  userId: string,
  workspaceId: string,
  grants: readonly WorkspaceGrant[],
  permission: Permission,
): boolean {
  const grant = grants.find((item) => item.userId === userId && item.workspaceId === workspaceId);
  return grant ? can(grant.role, permission) : false;
}

export function slugifyWorkspaceName(name: string): string {
  return name.normalize('NFKD').trim().toLowerCase().replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
}
