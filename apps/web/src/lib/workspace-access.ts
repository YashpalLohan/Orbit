import { can, type Permission } from '@teamflow/shared';
import { auth } from '@/auth';
import { prisma } from '@teamflow/db';
import { apiError } from '@/lib/api-response';

export type WorkspaceAccess = { ok: true; userId: string; role: 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER' } | { ok: false; response: Response };

export async function requireWorkspacePermission(workspaceId: string, permission: Permission): Promise<WorkspaceAccess> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, response: apiError(401, 'UNAUTHENTICATED', 'Sign in to continue.') };

  const membership = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
    select: { role: true },
  });
  if (!membership) return { ok: false, response: apiError(404, 'WORKSPACE_NOT_FOUND', 'This workspace is not available to you.') };
  if (!can(membership.role, permission)) return { ok: false, response: apiError(403, 'FORBIDDEN', 'Your role does not allow this action.') };
  return { ok: true, userId, role: membership.role };
}

export async function requireSignedInUser(): Promise<{ ok: true; userId: string; email: string | null } | { ok: false; response: Response }> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, response: apiError(401, 'UNAUTHENTICATED', 'Sign in to continue.') };
  return { ok: true, userId: session.user.id, email: session.user.email ?? null };
}
