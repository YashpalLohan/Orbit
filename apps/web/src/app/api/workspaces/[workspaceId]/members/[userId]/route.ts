import { updateMemberRoleSchema, validationError } from '@teamflow/shared';
import { prisma } from '@teamflow/db';
import { apiError } from '@/lib/api-response';
import { requireWorkspacePermission } from '@/lib/workspace-access';
import { isRateLimited, requestIp } from '@/lib/rate-limit';

type RouteContext = { params: Promise<{ workspaceId: string; userId: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const { workspaceId, userId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'member:manage');
  if (!access.ok) return access.response;
  if (isRateLimited(`member-role:${access.userId}:${requestIp(request)}`, 30, 60_000)) return apiError(429, 'RATE_LIMITED', 'Too many member changes. Try again shortly.');
  let body: unknown;
  try { body = await request.json(); } catch { return apiError(400, 'INVALID_JSON', 'The request body must be valid JSON.'); }
  const parsed = updateMemberRoleSchema.safeParse(body);
  if (!parsed.success) return Response.json(validationError(parsed.error), { status: 400 });
  if (access.role !== 'OWNER' && parsed.data.role === 'ADMIN') return apiError(403, 'FORBIDDEN', 'Only an owner can appoint another admin.');

  const target = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
    select: { role: true },
  });
  if (!target) return apiError(404, 'MEMBER_NOT_FOUND', 'This member is not part of the workspace.');
  if (target.role === 'OWNER') return apiError(409, 'OWNER_PROTECTED', 'Workspace ownership cannot be changed from the member list.');
  const member = await prisma.workspaceMember.update({
    where: { workspaceId_userId: { workspaceId, userId } },
    data: { role: parsed.data.role },
    include: { user: { select: { id: true, name: true, email: true, image: true } } },
  });
  return Response.json({ member });
}

