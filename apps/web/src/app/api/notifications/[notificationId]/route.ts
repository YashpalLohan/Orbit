import { prisma } from '@teamflow/db';
import { requireSignedInUser } from '@/lib/workspace-access';
import { apiError } from '@/lib/api-response';

type Context = { params: Promise<{ notificationId: string }> };
export async function PATCH(_request: Request, { params }: Context) {
  const access = await requireSignedInUser(); if (!access.ok) return access.response;
  const { notificationId } = await params;
  const result = await prisma.notification.updateMany({ where: { id: notificationId, userId: access.userId }, data: { readAt: new Date() } });
  if (!result.count) return apiError(404, 'NOTIFICATION_NOT_FOUND', 'This notification is not available.');
  return Response.json({ updated: true });
}
