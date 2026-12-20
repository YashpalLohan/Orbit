import { updateTeamSchema, validationError } from '@teamflow/shared';
import { prisma } from '@teamflow/db';
import { apiError } from '@/lib/api-response';
import { isRateLimited, requestIp } from '@/lib/rate-limit';
import { requireWorkspacePermission } from '@/lib/workspace-access';

type RouteContext = { params: Promise<{ workspaceId: string; teamId: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const { workspaceId, teamId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'member:manage');
  if (!access.ok) return access.response;
  if (isRateLimited(`team-update:${access.userId}:${requestIp(request)}`, 30, 60_000)) return apiError(429, 'RATE_LIMITED', 'Too many team changes. Try again shortly.');
  let body: unknown;
  try { body = await request.json(); } catch { return apiError(400, 'INVALID_JSON', 'The request body must be valid JSON.'); }
  const parsed = updateTeamSchema.safeParse(body);
  if (!parsed.success) return Response.json(validationError(parsed.error), { status: 400 });

  const team = await prisma.team.findFirst({ where: { id: teamId, workspaceId }, select: { id: true } });
  if (!team) return apiError(404, 'TEAM_NOT_FOUND', 'This team is not available in this workspace.');

  const [members, projects] = await Promise.all([
    prisma.workspaceMember.findMany({ where: { workspaceId, userId: { in: parsed.data.userIds } }, select: { userId: true } }),
    prisma.project.findMany({ where: { workspaceId, id: { in: parsed.data.projectIds } }, select: { id: true } }),
  ]);
  if (members.length !== parsed.data.userIds.length) return apiError(400, 'INVALID_TEAM_MEMBER', 'Every team member must already belong to this workspace.');
  if (projects.length !== parsed.data.projectIds.length) return apiError(400, 'INVALID_TEAM_PROJECT', 'Every project must belong to this workspace.');

  const updated = await prisma.$transaction(async (tx) => {
    await tx.team.update({ where: { id: teamId }, data: { name: parsed.data.name } });
    await tx.teamMember.deleteMany({ where: { teamId } });
    if (parsed.data.userIds.length) await tx.teamMember.createMany({ data: parsed.data.userIds.map((userId) => ({ teamId, userId })) });
    await tx.project.updateMany({ where: { workspaceId, teamId, ...(parsed.data.projectIds.length ? { id: { notIn: parsed.data.projectIds } } : {}) }, data: { teamId: null } });
    if (parsed.data.projectIds.length) await tx.project.updateMany({ where: { workspaceId, id: { in: parsed.data.projectIds } }, data: { teamId } });
    return tx.team.findUniqueOrThrow({ where: { id: teamId }, include: { members: { include: { user: { select: { id: true, name: true, email: true } } } }, _count: { select: { projects: true } } } });
  });
  return Response.json({ team: updated });
}

export async function DELETE(request: Request, { params }: RouteContext) {
  const { workspaceId, teamId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'member:manage');
  if (!access.ok) return access.response;
  if (isRateLimited(`team-delete:${access.userId}:${requestIp(request)}`, 10, 60_000)) return apiError(429, 'RATE_LIMITED', 'Too many team changes. Try again shortly.');
  const deleted = await prisma.team.deleteMany({ where: { id: teamId, workspaceId } });
  if (!deleted.count) return apiError(404, 'TEAM_NOT_FOUND', 'This team is not available in this workspace.');
  return Response.json({ success: true });
}
