import { taskInputSchema, validationError } from '@teamflow/shared';
import { prisma } from '@teamflow/db';
import { apiError } from '@/lib/api-response';
import { requireWorkspacePermission } from '@/lib/workspace-access';
import { isRateLimited, requestIp } from '@/lib/rate-limit';

type Context = { params: Promise<{ workspaceId: string; projectId: string }> };
export async function GET(request: Request, { params }: Context) {
  const { workspaceId, projectId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'task:read'); if (!access.ok) return access.response;
  const query = new URL(request.url).searchParams;
  const status = query.get('status');
  const search = query.get('q')?.trim().slice(0, 100);
  const assigneeId = query.get('assigneeId');
  const tasks = await prisma.task.findMany({
    where: { workspaceId, projectId, ...(status && ['BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'].includes(status) ? { status: status as 'BACKLOG' | 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE' } : {}), ...(assigneeId ? { assigneeId } : {}), ...(search ? { title: { contains: search, mode: 'insensitive' } } : {}) },
    include: { assignee: { select: { id: true, name: true, email: true, image: true } }, subtasks: { select: { id: true, title: true, status: true, position: true } }, _count: { select: { comments: true } } },
    orderBy: [{ parentId: 'asc' }, { position: 'asc' }],
  });
  return Response.json({ tasks });
}
export async function POST(request: Request, { params }: Context) {
  const { workspaceId, projectId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'task:write'); if (!access.ok) return access.response;
  const limit = isRateLimited(`task-create:${access.userId}:${requestIp(request)}`, 90, 60_000); if (limit) return apiError(429, 'RATE_LIMITED', 'Please wait before creating another task.');
  const project = await prisma.project.findFirst({ where: { id: projectId, workspaceId, status: 'ACTIVE' }, select: { id: true } }); if (!project) return apiError(404, 'PROJECT_NOT_FOUND', 'This active project is not available in this workspace.');
  const parsed = taskInputSchema.safeParse(await request.json().catch(() => null)); if (!parsed.success) return Response.json(validationError(parsed.error), { status: 400 });
  const input = parsed.data;
  if (input.parentId) { const parent = await prisma.task.findFirst({ where: { id: input.parentId, workspaceId, projectId }, select: { id: true, parentId: true } }); if (!parent || parent.parentId) return apiError(400, 'INVALID_PARENT', 'Subtasks can be nested one level deep.'); }
  if (input.assigneeId) { const member = await prisma.workspaceMember.findUnique({ where: { workspaceId_userId: { workspaceId, userId: input.assigneeId } }, select: { userId: true } }); if (!member) return apiError(400, 'INVALID_ASSIGNEE', 'Choose someone in this workspace.'); }
  const last = await prisma.task.findFirst({ where: { workspaceId, projectId, parentId: input.parentId ?? null }, orderBy: { position: 'desc' }, select: { position: true } });
  const task = await prisma.task.create({ data: { workspace: { connect: { id: workspaceId } }, project: { connect: { id: projectId } }, ...(input.parentId ? { parent: { connect: { id: input.parentId } } } : {}), title: input.title, ...(input.status ? { status: input.status } : {}), ...(input.priority ? { priority: input.priority } : {}), ...(input.assigneeId ? { assignee: { connect: { id: input.assigneeId } } } : {}), dueDate: input.dueDate ? new Date(input.dueDate) : null, position: `a${Date.now().toString(36)}${crypto.randomUUID().slice(0, 4)}` }, include: { assignee: { select: { id: true, name: true, email: true, image: true } }, _count: { select: { comments: true } } } });
  await prisma.activityLog.create({ data: { workspaceId, actorId: access.userId, entityType: 'task', entityId: task.id, action: 'created', metadata: { title: task.title, projectId } } });
  return Response.json({ task }, { status: 201 });
}

