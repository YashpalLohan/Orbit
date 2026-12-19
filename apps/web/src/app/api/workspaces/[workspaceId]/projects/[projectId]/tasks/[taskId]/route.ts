import { taskUpdateSchema, validationError } from '@teamflow/shared';
import { prisma } from '@teamflow/db';
import { apiError } from '@/lib/api-response';
import { requireWorkspacePermission } from '@/lib/workspace-access';
import { isRateLimited, requestIp } from '@/lib/rate-limit';

type Context = { params: Promise<{ workspaceId: string; projectId: string; taskId: string }> };
export async function PATCH(request: Request, { params }: Context) {
  const { workspaceId, projectId, taskId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'task:write'); if (!access.ok) return access.response;
  const limit = isRateLimited(`task-update:${access.userId}:${requestIp(request)}`, 120, 60_000); if (limit) return apiError(429, 'RATE_LIMITED', 'Please wait before changing another task.');
  const task = await prisma.task.findFirst({ where: { id: taskId, workspaceId, projectId }, select: { id: true, parentId: true, assigneeId: true, title: true } }); if (!task) return apiError(404, 'TASK_NOT_FOUND', 'This task is not available in this project.');
  const parsed = taskUpdateSchema.safeParse(await request.json().catch(() => null)); if (!parsed.success) return Response.json(validationError(parsed.error), { status: 400 });
  const input = parsed.data;
  if (input.parentId !== undefined && input.parentId !== task.parentId) {
    if (input.parentId === taskId) return apiError(400, 'INVALID_PARENT', 'A task cannot be its own parent.');
    if (input.parentId) { const parent = await prisma.task.findFirst({ where: { id: input.parentId, workspaceId, projectId }, select: { id: true, parentId: true } }); if (!parent || parent.parentId) return apiError(400, 'INVALID_PARENT', 'Subtasks can be nested one level deep.'); }
  }
  if (input.assigneeId) { const member = await prisma.workspaceMember.findUnique({ where: { workspaceId_userId: { workspaceId, userId: input.assigneeId } }, select: { userId: true } }); if (!member) return apiError(400, 'INVALID_ASSIGNEE', 'Choose someone in this workspace.'); }
  const data = {
    ...(input.title !== undefined ? { title: input.title } : {}), ...(input.status !== undefined ? { status: input.status } : {}), ...(input.priority !== undefined ? { priority: input.priority } : {}),
    ...(input.assigneeId === null ? { assignee: { disconnect: true } } : input.assigneeId ? { assignee: { connect: { id: input.assigneeId } } } : {}),
    ...(input.parentId === null ? { parent: { disconnect: true } } : input.parentId ? { parent: { connect: { id: input.parentId } } } : {}),
    ...(input.dueDate !== undefined ? { dueDate: input.dueDate ? new Date(input.dueDate) : null } : {}),
    ...(input.position !== undefined ? { position: input.position } : {}),
  };
  const updated = await prisma.task.update({ where: { id: taskId }, data, include: { assignee: { select: { id: true, name: true, email: true, image: true } }, _count: { select: { comments: true } } } });
  await prisma.activityLog.create({ data: { workspaceId, actorId: access.userId, entityType: 'task', entityId: taskId, action: 'updated', metadata: input } });
  const notifications = input.assigneeId && input.assigneeId !== task.assigneeId && input.assigneeId !== access.userId ? [await prisma.notification.create({ data: { userId: input.assigneeId, type: 'ASSIGNMENT', payload: { workspaceId, projectId, taskId, taskTitle: updated.title, actorId: access.userId } }, select: { id: true, userId: true } })] : [];
  return Response.json({ task: updated, notifications });
}
export async function DELETE(request: Request, { params }: Context) {
  const { workspaceId, projectId, taskId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'task:write'); if (!access.ok) return access.response;
  const limit = isRateLimited(`task-delete:${access.userId}:${requestIp(request)}`, 60, 60_000); if (limit) return apiError(429, 'RATE_LIMITED', 'Please wait before removing another task.');
  const task = await prisma.task.findFirst({ where: { id: taskId, workspaceId, projectId }, select: { id: true, title: true } }); if (!task) return apiError(404, 'TASK_NOT_FOUND', 'This task is not available in this project.');
  await prisma.activityLog.create({ data: { workspaceId, actorId: access.userId, entityType: 'task', entityId: taskId, action: 'deleted', metadata: { title: task.title } } });
  await prisma.task.delete({ where: { id: taskId } });
  await prisma.yDocument.deleteMany({ where: { name: `task:${taskId}` } });
  return Response.json({ deleted: true });
}

