import { projectInputSchema, slugifyWorkspaceName, validationError } from '@teamflow/shared';
import { prisma } from '@teamflow/db';
import { apiError } from '@/lib/api-response';
import { requireWorkspacePermission } from '@/lib/workspace-access';
import { isRateLimited, requestIp } from '@/lib/rate-limit';

export async function GET(_request: Request, { params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'project:read');
  if (!access.ok) return access.response;
  const projects = await prisma.project.findMany({ where: { workspaceId }, include: { team: { select: { id: true, name: true, key: true } }, _count: { select: { tasks: true } } }, orderBy: { updatedAt: 'desc' } });
  return Response.json({ projects });
}

export async function POST(request: Request, { params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'project:write');
  if (!access.ok) return access.response;
  const limit = isRateLimited(`project:${access.userId}:${requestIp(request)}`, 30, 60_000);
  if (limit) return apiError(429, 'RATE_LIMITED', 'Please wait before creating another project.');
  const parsed = projectInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json(validationError(parsed.error), { status: 400 });
  const input = parsed.data;
  if (input.teamId) {
    const team = await prisma.team.findFirst({ where: { id: input.teamId, workspaceId }, select: { id: true } });
    if (!team) return apiError(400, 'INVALID_TEAM', 'Choose a team in this workspace.');
  }
  const base = (input.key ?? slugifyWorkspaceName(input.name).replaceAll('-', '').slice(0, 8)).toUpperCase() || 'PROJ';
  let key = base;
  for (let suffix = 2; await prisma.project.findUnique({ where: { workspaceId_key: { workspaceId, key } }, select: { id: true } }); suffix += 1) key = `${base.slice(0, 6)}${suffix}`;
  const project = await prisma.project.create({ data: { workspaceId, teamId: input.teamId ?? null, name: input.name, key, description: input.description ?? null } });
  await prisma.activityLog.create({ data: { workspaceId, actorId: access.userId, entityType: 'project', entityId: project.id, action: 'created', metadata: { name: project.name, key } } });
  return Response.json({ project }, { status: 201 });
}

