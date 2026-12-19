import { randomBytes } from 'node:crypto';
import { prisma } from '@teamflow/db';
import { createWorkspaceSchema, slugifyWorkspaceName, validationError } from '@teamflow/shared';
import { apiError } from '@/lib/api-response';
import { isRateLimited, requestIp } from '@/lib/rate-limit';
import { requireWorkspacePermission } from '@/lib/workspace-access';

type RouteContext = { params: Promise<{ workspaceId: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { workspaceId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'workspace:read');
  if (!access.ok) return access.response;
  const workspace = await prisma.workspace.findFirst({
    where: { id: workspaceId, members: { some: { userId: access.userId } } },
    include: {
      members: { include: { user: { select: { id: true, name: true, email: true, image: true } } }, orderBy: { joinedAt: 'asc' } },
      teams: { include: { _count: { select: { members: true, projects: true } } }, orderBy: { name: 'asc' } },
      _count: { select: { projects: true } },
    },
  });
  if (!workspace) return apiError(404, 'WORKSPACE_NOT_FOUND', 'This workspace is not available to you.');
  return Response.json({ workspace, role: access.role });
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const { workspaceId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'workspace:update');
  if (!access.ok) return access.response;
  if (isRateLimited(`workspace-update:${access.userId}:${requestIp(request)}`, 30, 60_000)) return apiError(429, 'RATE_LIMITED', 'Too many workspace changes. Try again shortly.');
  let body: unknown;
  try { body = await request.json(); } catch { return apiError(400, 'INVALID_JSON', 'The request body must be valid JSON.'); }
  const parsed = createWorkspaceSchema.safeParse(body);
  if (!parsed.success) return Response.json(validationError(parsed.error), { status: 400 });

  const baseSlug = slugifyWorkspaceName(parsed.data.name) || 'workspace';
  let slug = baseSlug;
  for (let attempt = 0; ; attempt += 1) {
    const collision = await prisma.workspace.findFirst({ where: { slug, NOT: { id: workspaceId } }, select: { id: true } });
    if (!collision) break;
    if (attempt >= 4) return apiError(409, 'SLUG_COLLISION', 'Could not reserve a workspace address. Please try again.');
    slug = `${baseSlug}-${randomBytes(2).toString('hex')}`;
  }
  const workspace = await prisma.workspace.update({ where: { id: workspaceId }, data: { name: parsed.data.name, slug } });
  return Response.json({ workspace });
}

