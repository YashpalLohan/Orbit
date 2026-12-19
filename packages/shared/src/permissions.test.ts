import { describe, expect, it } from 'vitest';
import { can, hasWorkspacePermission, slugifyWorkspaceName, type WorkspaceGrant } from './permissions';

describe('workspace permissions', () => {
  const grants: WorkspaceGrant[] = [
    { userId: 'alice', workspaceId: 'workspace-a', role: 'OWNER' },
    { userId: 'bob', workspaceId: 'workspace-a', role: 'MEMBER' },
    { userId: 'casey', workspaceId: 'workspace-a', role: 'VIEWER' },
  ];

  it('lets a member write tasks but keeps a viewer read-only', () => {
    expect(can('MEMBER', 'task:write')).toBe(true);
    expect(can('VIEWER', 'task:write')).toBe(false);
    expect(can('VIEWER', 'task:read')).toBe(true);
  });

  it('does not grant access to a different workspace', () => {
    expect(hasWorkspacePermission('alice', 'workspace-a', grants, 'task:write')).toBe(true);
    expect(hasWorkspacePermission('alice', 'workspace-b', grants, 'task:read')).toBe(false);
    expect(hasWorkspacePermission('outsider', 'workspace-a', grants, 'task:read')).toBe(false);
    expect(hasWorkspacePermission('bob', 'workspace-b', grants, 'workspace:update')).toBe(false);
  });

  it('normalizes workspace names into readable slugs', () => {
    expect(slugifyWorkspaceName('  Café & Northwind  ')).toBe('cafe-northwind');
  });
});
