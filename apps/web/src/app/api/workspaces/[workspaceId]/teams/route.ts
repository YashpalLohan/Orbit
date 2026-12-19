import { randomBytes } from 'node:crypto';
import { createTeamSchema, slugifyWorkspaceName, validationError } from '@teamflow/shared';
import { prisma } from '@teamflow/db';
import { apiError } from '@/lib/api-response';
import { isRateLimited, requestIp } from '@/lib/rate-limit';
import { requireWorkspacePermission } from '@/lib/workspace-access';

type RouteContext = { params: Promise<{ workspaceId: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { workspaceId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'member:read');
  if (!access.ok) return access.response;
  const teams = await prisma.team.findMany({
    where: { workspaceId },
    include: { members: { include: { user: { select: { id: true, name: true, email: true } } } }, _count: { select: { projects: true } } },
    orderBy: { name: 'asc' },
  });
  return Response.json({ teams });
}

export async function POST(request: Request, { params }: RouteContext) {
  const { workspaceId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'member:manage');
  if (!access.ok) return access.response;
  if (isRateLimited(`team-create:${access.userId}:${requestIp(request)}`, 20, 60_000)) return apiError(429, 'RATE_LIMITED', 'Too many team changes. Try again shortly.');
  let body: unknown;
  try { body = await request.json(); } catch { return apiError(400, 'INVALID_JSON', 'The request body must be valid JSON.'); }
  const parsed = createTeamSchema.safeParse(body);
  if (!parsed.success) return Response.json(validationError(parsed.error), { status: 400 });

  const members = await prisma.workspaceMember.findMany({
    where: { workspaceId, userId: { in: parsed.data.userIds } },
    select: { userId: true },
  });
  if (members.length !== parsed.data.userIds.length) return apiError(400, 'INVALID_TEAM_MEMBER', 'Every team member must already belong to this workspace.');

  const baseKey = slugifyWorkspaceName(parsed.data.name).replaceAll('-', '').slice(0, 6).toUpperCase() || 'TEAM';
  let key = baseKey;
  for (let attempt = 0; ; attempt += 1) {
    const collision = await prisma.team.findFirst({ where: { workspaceId, key }, select: { id: true } });
    if (!collision) break;
    if (attempt >= 4) return apiError(409, 'TEAM_KEY_COLLISION', 'Could not reserve a team key. Try another name.');
    key = `${baseKey.slice(0, 4)}${randomBytes(1).toString('hex').toUpperCase()}`;
  }
  const team = await prisma.team.create({
    data: {
      workspaceId,
      name: parsed.data.name,
      key,
      members: { create: parsed.data.userIds.map((userId) => ({ userId })) },
    },
    include: { members: { include: { user: { select: { id: true, name: true, email: true } } } } },
  });
  return Response.json({ team }, { status: 201 });
}

