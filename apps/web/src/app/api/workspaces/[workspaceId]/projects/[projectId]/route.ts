import { projectInputSchema, validationError } from '@teamflow/shared';
import { prisma } from '@teamflow/db';
import { apiError } from '@/lib/api-response';
import { requireWorkspacePermission } from '@/lib/workspace-access';
import { isRateLimited, requestIp } from '@/lib/rate-limit';

type Context = { params: Promise<{ workspaceId: string; projectId: string }> };
export async function GET(_request: Request, { params }: Context) {
  const { workspaceId, projectId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'project:read'); if (!access.ok) return access.response;
  const project = await prisma.project.findFirst({ where: { id: projectId, workspaceId }, include: { team: true, _count: { select: { tasks: true } } } });
  return project ? Response.json({ project }) : apiError(404, 'PROJECT_NOT_FOUND', 'This project is not available in this workspace.');
}
export async function PATCH(request: Request, { params }: Context) {
  const { workspaceId, projectId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'project:write'); if (!access.ok) return access.response;
  const existing = await prisma.project.findFirst({ where: { id: projectId, workspaceId } }); if (!existing) return apiError(404, 'PROJECT_NOT_FOUND', 'This project is not available in this workspace.');
  const limited = isRateLimited(`project-update:${access.userId}:${requestIp(request)}`, 50, 60_000); if (limited) return apiError(429, 'RATE_LIMITED', 'Please wait before changing another project.');
  const parsed = projectInputSchema.partial().safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json(validationError(parsed.error), { status: 400 });
  const { teamId, name, key, description } = parsed.data;
  if (teamId) { const team = await prisma.team.findFirst({ where: { id: teamId, workspaceId }, select: { id: true } }); if (!team) return apiError(400, 'INVALID_TEAM', 'Choose a team in this workspace.'); }
  const data = { ...(name !== undefined ? { name } : {}), ...(key !== undefined ? { key } : {}), ...(description !== undefined ? { description } : {}), ...(teamId === null ? { team: { disconnect: true } } : teamId ? { team: { connect: { id: teamId } } } : {}) };
  const project = await prisma.project.update({ where: { id: projectId }, data });
  await prisma.activityLog.create({ data: { workspaceId, actorId: access.userId, entityType: 'project', entityId: projectId, action: 'updated', metadata: { name, key, description, teamId } } });
  return Response.json({ project });
}
export async function DELETE(request: Request, { params }: Context) {
  const { workspaceId, projectId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'project:write'); if (!access.ok) return access.response;
  const limited = isRateLimited(`project-archive:${access.userId}:${requestIp(request)}`, 30, 60_000); if (limited) return apiError(429, 'RATE_LIMITED', 'Please wait before changing another project.');
  const project = await prisma.project.findFirst({ where: { id: projectId, workspaceId } }); if (!project) return apiError(404, 'PROJECT_NOT_FOUND', 'This project is not available in this workspace.');
  if (new URL(request.url).searchParams.get('permanent') === '1') {
    await prisma.$transaction(async (tx) => {
      await tx.activityLog.create({ data: { workspaceId, actorId: access.userId, entityType: 'project', entityId: projectId, action: 'deleted', metadata: { name: project.name, key: project.key } } });
      await tx.project.delete({ where: { id: projectId } });
    });
    return Response.json({ success: true });
  }
  const archived = await prisma.project.update({ where: { id: projectId }, data: { status: project.status === 'ARCHIVED' ? 'ACTIVE' : 'ARCHIVED' } });
  await prisma.activityLog.create({ data: { workspaceId, actorId: access.userId, entityType: 'project', entityId: projectId, action: archived.status === 'ARCHIVED' ? 'archived' : 'restored', metadata: {} } });
  return Response.json({ project: archived });
}

