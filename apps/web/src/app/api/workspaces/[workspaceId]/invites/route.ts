import { createHash, randomBytes } from 'node:crypto';
import { createInviteSchema, validationError } from '@teamflow/shared';
import { prisma } from '@teamflow/db';
import { apiError } from '@/lib/api-response';
import { requireWorkspacePermission } from '@/lib/workspace-access';
import { isRateLimited, requestIp } from '@/lib/rate-limit';

type RouteContext = { params: Promise<{ workspaceId: string }> };
const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');

export async function GET(_request: Request, { params }: RouteContext) {
  const { workspaceId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'member:manage');
  if (!access.ok) return access.response;
  const invites = await prisma.invite.findMany({
    where: { workspaceId, acceptedAt: null, expiresAt: { gt: new Date() } },
    select: { id: true, email: true, role: true, expiresAt: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  });
  return Response.json({ invites });
}

export async function POST(request: Request, { params }: RouteContext) {
  const { workspaceId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'member:manage');
  if (!access.ok) return access.response;
  if (isRateLimited(`invite-create:${access.userId}:${requestIp(request)}`, 20, 60_000)) return apiError(429, 'RATE_LIMITED', 'Too many invitations. Try again shortly.');
  let body: unknown;
  try { body = await request.json(); } catch { return apiError(400, 'INVALID_JSON', 'The request body must be valid JSON.'); }
  const parsed = createInviteSchema.safeParse(body);
  if (!parsed.success) return Response.json(validationError(parsed.error), { status: 400 });
  if (access.role !== 'OWNER' && parsed.data.role === 'ADMIN') return apiError(403, 'FORBIDDEN', 'Only an owner can invite another admin.');
  const rawToken = randomBytes(32).toString('base64url');
  const invite = await prisma.invite.create({
    data: {
      workspaceId,
      createdById: access.userId,
      token: tokenHash(rawToken),
      ...(parsed.data.email ? { email: parsed.data.email } : {}),
      role: parsed.data.role,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
    select: { id: true, email: true, role: true, expiresAt: true, createdAt: true },
  });
  const origin = process.env.AUTH_URL ?? new URL(request.url).origin;
  return Response.json({ invite, url: `${origin}/invite/${rawToken}` }, { status: 201 });
}

