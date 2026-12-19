import { prisma } from '@teamflow/db';
import { requireSignedInUser } from '@/lib/workspace-access';

export async function GET(request: Request) {
  const access = await requireSignedInUser(); if (!access.ok) return access.response;
  const cursor = new URL(request.url).searchParams.get('cursor');
  const where = { userId: access.userId };
  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({ where, orderBy: { createdAt: 'desc' }, take: 30, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}) }),
    prisma.notification.count({ where: { ...where, readAt: null } }),
  ]);
  return Response.json({ notifications, unreadCount, nextCursor: notifications.length === 30 ? notifications.at(-1)?.id ?? null : null });
}

export async function POST() {
  const access = await requireSignedInUser(); if (!access.ok) return access.response;
  const result = await prisma.notification.updateMany({ where: { userId: access.userId, readAt: null }, data: { readAt: new Date() } });
  return Response.json({ updated: result.count });
}
