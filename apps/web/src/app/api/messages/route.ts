import { directMessageInputSchema, validationError } from '@teamflow/shared';
import { prisma } from '@teamflow/db';
import { apiError } from '@/lib/api-response';
import { requireWorkspacePermission } from '@/lib/workspace-access';
import { isRateLimited, requestIp } from '@/lib/rate-limit';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const workspaceId = url.searchParams.get('workspaceId') ?? '';
  const participantId = url.searchParams.get('participantId') ?? '';
  if (!workspaceId || !participantId || participantId.length > 64) return apiError(400, 'INVALID_QUERY', 'Choose a workspace and teammate.');
  const access = await requireWorkspacePermission(workspaceId, 'member:read');
  if (!access.ok) return access.response;
  const participant = await prisma.workspaceMember.findUnique({ where: { workspaceId_userId: { workspaceId, userId: participantId } }, select: { userId: true } });
  if (!participant || participantId === access.userId) return apiError(404, 'PARTICIPANT_NOT_FOUND', 'This teammate is not available.');
  const where = { workspaceId, OR: [{ senderId: access.userId, recipientId: participantId }, { senderId: participantId, recipientId: access.userId }] };
  const unreadMessages = await prisma.directMessage.findMany({ where: { workspaceId, senderId: participantId, recipientId: access.userId, readAt: null }, select: { id: true } });
  await prisma.directMessage.updateMany({ where: { id: { in: unreadMessages.map(({ id }) => id) }, recipientId: access.userId, readAt: null }, data: { readAt: new Date() } });
  const messages = await prisma.directMessage.findMany({ where, take: 100, orderBy: { createdAt: 'desc' }, include: { sender: { select: { id: true, name: true, image: true } } } });
  return Response.json({ messages: messages.reverse().map((message) => ({ ...message, createdAt: message.createdAt.toISOString(), readAt: message.readAt?.toISOString() ?? null })), readMessageIds: unreadMessages.map(({ id }) => id) });
}

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return apiError(400, 'INVALID_JSON', 'The request body must be valid JSON.'); }
  const parsed = directMessageInputSchema.safeParse(body);
  if (!parsed.success) return Response.json(validationError(parsed.error), { status: 400 });
  const { workspaceId, recipientId, body: messageBody } = parsed.data;
  const access = await requireWorkspacePermission(workspaceId, 'comment:write');
  if (!access.ok) return access.response;
  if (isRateLimited(`direct-message:${access.userId}:${requestIp(request)}`, 60, 60_000)) return apiError(429, 'RATE_LIMITED', 'You’re sending messages too quickly. Try again shortly.');
  if (recipientId === access.userId) return apiError(400, 'INVALID_RECIPIENT', 'Choose another workspace member.');
  const recipient = await prisma.workspaceMember.findUnique({ where: { workspaceId_userId: { workspaceId, userId: recipientId } }, select: { userId: true } });
  if (!recipient) return apiError(404, 'PARTICIPANT_NOT_FOUND', 'This teammate is not available in this workspace.');
  const message = await prisma.directMessage.create({ data: { workspaceId, senderId: access.userId, recipientId, body: messageBody }, include: { sender: { select: { id: true, name: true, image: true } } } });
  return Response.json({ message: { ...message, createdAt: message.createdAt.toISOString(), readAt: null } }, { status: 201 });
}
