import { createHash } from 'node:crypto';
import { acceptInviteSchema, validationError } from '@teamflow/shared';
import { prisma, type Prisma } from '@teamflow/db';
import { apiError } from '@/lib/api-response';
import { requireSignedInUser } from '@/lib/workspace-access';
import { isRateLimited, requestIp } from '@/lib/rate-limit';

const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');

export async function POST(request: Request) {
  const user = await requireSignedInUser();
  if (!user.ok) return user.response;
  if (isRateLimited(`invite-accept:${user.userId}:${requestIp(request)}`, 12, 60_000)) return apiError(429, 'RATE_LIMITED', 'Too many invite attempts. Try again shortly.');
  let body: unknown;
  try { body = await request.json(); } catch { return apiError(400, 'INVALID_JSON', 'The request body must be valid JSON.'); }
  const parsed = acceptInviteSchema.safeParse(body);
  if (!parsed.success) return Response.json(validationError(parsed.error), { status: 400 });
  const invite = await prisma.invite.findUnique({ where: { token: tokenHash(parsed.data.token) } });
  if (!invite || invite.acceptedAt || invite.expiresAt <= new Date()) return apiError(404, 'INVITE_UNAVAILABLE', 'This invite link is invalid or has expired.');
  if (invite.email && invite.email.toLowerCase() !== user.email?.toLowerCase()) return apiError(403, 'INVITE_EMAIL_MISMATCH', 'Sign in with the email address this invite was sent to.');

  const outcome = await prisma.$transaction(async (transaction: Prisma.TransactionClient) => {
    const consumed = await transaction.invite.updateMany({
      where: { id: invite.id, acceptedAt: null, expiresAt: { gt: new Date() } },
      data: { acceptedAt: new Date() },
    });
    if (consumed.count !== 1) return null;
    await transaction.workspaceMember.upsert({
      where: { workspaceId_userId: { workspaceId: invite.workspaceId, userId: user.userId } },
      update: {},
      create: { workspaceId: invite.workspaceId, userId: user.userId, role: invite.role },
    });
    return transaction.workspace.findUnique({ where: { id: invite.workspaceId }, select: { id: true, name: true, slug: true } });
  });
  if (!outcome) return apiError(404, 'INVITE_UNAVAILABLE', 'This invite link is invalid or has expired.');
  return Response.json({ workspace: outcome });
}
