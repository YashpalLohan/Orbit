import { commentUpdateSchema, validationError } from '@teamflow/shared';
import { prisma } from '@teamflow/db';
import { apiError } from '@/lib/api-response';
import { isRateLimited, requestIp } from '@/lib/rate-limit';
import { requireWorkspacePermission } from '@/lib/workspace-access';

type Context = { params: Promise<{ workspaceId: string; projectId: string; taskId: string; commentId: string }> };
export async function PATCH(request: Request, { params }: Context) {
  const { workspaceId, projectId, taskId, commentId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'comment:write'); if (!access.ok) return access.response;
  if (isRateLimited(`comment-update:${access.userId}:${requestIp(request)}`, 80, 60_000)) return apiError(429, 'RATE_LIMITED', 'Please wait before editing another comment.');
  const parsed = commentUpdateSchema.safeParse(await request.json().catch(() => null)); if (!parsed.success) return Response.json(validationError(parsed.error), { status: 400 });
  const comment = await prisma.comment.findFirst({ where: { id: commentId, workspaceId, projectId, taskId, authorId: access.userId }, select: { id: true } });
  if (!comment) return apiError(404, 'COMMENT_NOT_FOUND', 'Only your comments in this task can be edited.');
  const updated = await prisma.comment.update({ where: { id: commentId }, data: { body: parsed.data.body }, include: { author: { select: { id: true, name: true, image: true } } } });
  await prisma.activityLog.create({ data: { workspaceId, actorId: access.userId, entityType: 'comment', entityId: commentId, action: 'edited', metadata: { taskId, projectId } } });
  return Response.json({ comment: updated });
}

export async function DELETE(request: Request, { params }: Context) {
  const { workspaceId, projectId, taskId, commentId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'comment:write'); if (!access.ok) return access.response;
  if (isRateLimited(`comment-delete:${access.userId}:${requestIp(request)}`, 50, 60_000)) return apiError(429, 'RATE_LIMITED', 'Please wait before deleting another comment.');
  const comment = await prisma.comment.findFirst({ where: { id: commentId, workspaceId, projectId, taskId, authorId: access.userId }, select: { id: true } });
  if (!comment) return apiError(404, 'COMMENT_NOT_FOUND', 'Only your comments in this task can be deleted.');
  await prisma.activityLog.create({ data: { workspaceId, actorId: access.userId, entityType: 'comment', entityId: commentId, action: 'deleted', metadata: { taskId, projectId } } });
  await prisma.comment.delete({ where: { id: commentId } });
  return Response.json({ deleted: true });
}
