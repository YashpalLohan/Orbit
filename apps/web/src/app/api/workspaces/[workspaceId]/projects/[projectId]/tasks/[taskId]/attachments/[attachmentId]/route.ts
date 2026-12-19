import { DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { prisma } from '@teamflow/db';
import { apiError } from '@/lib/api-response';
import { r2, r2Bucket } from '@/lib/r2';
import { requireWorkspacePermission } from '@/lib/workspace-access';

type Context = { params: Promise<{ workspaceId: string; projectId: string; taskId: string; attachmentId: string }> };
export async function GET(_request: Request, { params }: Context) {
  const { workspaceId, projectId, taskId, attachmentId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'task:read'); if (!access.ok) return access.response;
  if (!r2 || !r2Bucket) return apiError(503, 'STORAGE_UNAVAILABLE', 'File storage is not configured yet.');
  const attachment = await prisma.attachment.findFirst({ where: { id: attachmentId, workspaceId, taskId, task: { projectId, workspaceId } } });
  if (!attachment) return apiError(404, 'ATTACHMENT_NOT_FOUND', 'This attachment is not available in this workspace.');
  const url = await getSignedUrl(r2, new GetObjectCommand({ Bucket: r2Bucket, Key: attachment.storageKey, ResponseContentDisposition: `attachment; filename="${attachment.name.replace(/["\\\r\n]/g, '_')}"` }), { expiresIn: 300 });
  return Response.json({ url, attachment });
}

export async function DELETE(_request: Request, { params }: Context) {
  const { workspaceId, projectId, taskId, attachmentId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'attachment:write'); if (!access.ok) return access.response;
  if (!r2 || !r2Bucket) return apiError(503, 'STORAGE_UNAVAILABLE', 'File storage is not configured yet.');
  const attachment = await prisma.attachment.findFirst({ where: { id: attachmentId, workspaceId, taskId, task: { projectId, workspaceId } }, select: { id: true, storageKey: true, name: true } });
  if (!attachment) return apiError(404, 'ATTACHMENT_NOT_FOUND', 'This attachment is not available in this workspace.');
  await r2.send(new DeleteObjectCommand({ Bucket: r2Bucket, Key: attachment.storageKey }));
  await prisma.attachment.delete({ where: { id: attachment.id } });
  await prisma.activityLog.create({ data: { workspaceId, actorId: access.userId, entityType: 'task', entityId: taskId, action: 'attachment_deleted', metadata: { attachmentId, name: attachment.name } } });
  return Response.json({ deleted: true });
}
