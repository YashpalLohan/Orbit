import { commentInputSchema, validationError } from '@teamflow/shared';
import { prisma } from '@teamflow/db';
import { apiError } from '@/lib/api-response';
import { isRateLimited, requestIp } from '@/lib/rate-limit';
import { requireWorkspacePermission } from '@/lib/workspace-access';

type Context = { params: Promise<{ workspaceId: string; projectId: string; taskId: string }> };
const commentInclude = { author: { select: { id: true, name: true, image: true } }, replies: { include: { author: { select: { id: true, name: true, image: true } } }, orderBy: { createdAt: 'asc' as const } } };

export async function GET(request: Request, { params }: Context) {
  const { workspaceId, projectId, taskId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'comment:read'); if (!access.ok) return access.response;
  const task = await prisma.task.findFirst({ where: { id: taskId, projectId, workspaceId }, select: { id: true } });
  if (!task) return apiError(404, 'TASK_NOT_FOUND', 'This task is not available in this workspace.');
  const query = new URL(request.url).searchParams;
  const cursor = query.get('cursor');
  const comments = await prisma.comment.findMany({ where: { workspaceId, projectId, taskId, parentId: null }, include: commentInclude, orderBy: { createdAt: 'asc' }, take: 50, ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}) });
  return Response.json({ comments, nextCursor: comments.length === 50 ? comments.at(-1)?.id ?? null : null });
}

export async function POST(request: Request, { params }: Context) {
  const { workspaceId, projectId, taskId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'comment:write'); if (!access.ok) return access.response;
  if (isRateLimited(`comment-create:${access.userId}:${requestIp(request)}`, 60, 60_000)) return apiError(429, 'RATE_LIMITED', 'Please wait before sending another comment.');
  const parsed = commentInputSchema.safeParse(await request.json().catch(() => null)); if (!parsed.success) return Response.json(validationError(parsed.error), { status: 400 });
  const task = await prisma.task.findFirst({ where: { id: taskId, workspaceId, projectId, project: { status: 'ACTIVE' } }, select: { id: true, title: true } });
  if (!task) return apiError(404, 'TASK_NOT_FOUND', 'This active task is not available in this workspace.');
  let parentAuthorId: string | null = null;
  if (parsed.data.parentId) {
    const parent = await prisma.comment.findFirst({ where: { id: parsed.data.parentId, workspaceId, projectId, taskId, parentId: null }, select: { id: true, authorId: true } });
    if (!parent) return apiError(400, 'INVALID_PARENT', 'Replies must point to a top-level comment on this task.');
    parentAuthorId = parent.authorId;
  }
  const emailMentions = [...parsed.data.body.matchAll(/@([\w.+-]+@[\w.-]+\.[A-Za-z]{2,})/g)].map((match) => match[1]!.toLowerCase());
  const members = emailMentions.length ? await prisma.workspaceMember.findMany({ where: { workspaceId, user: { email: { in: [...new Set(emailMentions)] } } }, select: { userId: true, user: { select: { email: true } } } }) : [];
  const mentionIds = [...new Set(members.filter(({ userId }) => userId !== access.userId).map(({ userId }) => userId))];
  const notificationTargets = new Map<string, 'MENTION' | 'REPLY'>();
  mentionIds.forEach((userId) => notificationTargets.set(userId, 'MENTION'));
  if (parentAuthorId && parentAuthorId !== access.userId) notificationTargets.set(parentAuthorId, 'REPLY');
  const result = await prisma.$transaction(async (transaction) => {
    const comment = await transaction.comment.create({ data: { workspaceId, projectId, taskId, authorId: access.userId, parentId: parsed.data.parentId ?? null, body: parsed.data.body, mentions: mentionIds }, include: commentInclude });
    const notifications = await Promise.all([...notificationTargets.entries()].map(([userId, type]) => transaction.notification.create({ data: { userId, type, payload: { workspaceId, projectId, taskId, taskTitle: task.title, commentId: comment.id, authorId: access.userId, excerpt: parsed.data.body.slice(0, 140) } }, select: { id: true, userId: true } })));
    await transaction.activityLog.create({ data: { workspaceId, actorId: access.userId, entityType: 'comment', entityId: comment.id, action: parsed.data.parentId ? 'replied' : 'created', metadata: { taskId, projectId, parentId: parsed.data.parentId ?? null } } });
    return { comment, notifications };
  });
  return Response.json(result, { status: 201 });
}
