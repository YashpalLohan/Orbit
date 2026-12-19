import { prisma } from '@teamflow/db';
import { apiError } from '@/lib/api-response';
import { requireWorkspacePermission } from '@/lib/workspace-access';

type Context = { params: Promise<{ workspaceId: string; projectId: string; taskId: string }> };
export async function GET(request: Request, { params }: Context) {
  const { workspaceId, projectId, taskId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'comment:read'); if (!access.ok) return access.response;
  const task = await prisma.task.findFirst({ where: { id: taskId, projectId, workspaceId }, select: { id: true } });
  if (!task) return apiError(404, 'TASK_NOT_FOUND', 'This task is not available in this workspace.');
  const cursor = new URL(request.url).searchParams.get('cursor');
  const activity = await prisma.activityLog.findMany({ where: { workspaceId, OR: [{ entityType: 'task', entityId: taskId }, { entityType: 'comment', metadata: { path: ['taskId'], equals: taskId } }] }, include: { actor: { select: { id: true, name: true } } }, orderBy: { createdAt: 'desc' }, take: 30, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}) });
  return Response.json({ activity, nextCursor: activity.length === 30 ? activity.at(-1)?.id ?? null : null });
}
