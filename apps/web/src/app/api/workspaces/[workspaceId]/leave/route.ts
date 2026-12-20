import { prisma } from '@teamflow/db';
import { apiError } from '@/lib/api-response';
import { requireWorkspacePermission } from '@/lib/workspace-access';
import { isRateLimited, requestIp } from '@/lib/rate-limit';

type RouteContext = { params: Promise<{ workspaceId: string }> };

export async function DELETE(request: Request, { params }: RouteContext) {
  const { workspaceId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'member:read');
  if (!access.ok) return access.response;
  if (isRateLimited(`workspace-leave:${access.userId}:${requestIp(request)}`, 5, 60_000)) return apiError(429, 'RATE_LIMITED', 'Too many leave requests. Try again shortly.');
  if (access.role === 'OWNER') return apiError(409, 'OWNER_CANNOT_LEAVE', 'Transfer workspace ownership before leaving this workspace.');

  await prisma.$transaction(async (transaction) => {
    await transaction.teamMember.deleteMany({ where: { userId: access.userId, team: { workspaceId } } });
    await transaction.task.updateMany({ where: { workspaceId, assigneeId: access.userId }, data: { assigneeId: null } });
    await transaction.workspaceMember.delete({ where: { workspaceId_userId: { workspaceId, userId: access.userId } } });
    await transaction.activityLog.create({ data: { workspaceId, actorId: access.userId, entityType: 'workspace', entityId: workspaceId, action: 'member_left', metadata: {} } });
  });

  return Response.json({ left: true });
}
