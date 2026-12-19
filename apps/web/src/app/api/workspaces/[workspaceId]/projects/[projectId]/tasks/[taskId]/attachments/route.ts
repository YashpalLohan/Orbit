import { randomUUID } from 'node:crypto';
import { GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { prisma } from '@teamflow/db';
import { apiError } from '@/lib/api-response';
import { attachmentMaxBytes, allowedAttachmentTypes, r2, r2Bucket } from '@/lib/r2';
import { isRateLimited, requestIp } from '@/lib/rate-limit';
import { requireWorkspacePermission } from '@/lib/workspace-access';

type Context = { params: Promise<{ workspaceId: string; projectId: string; taskId: string }> };
export async function GET(_request: Request, { params }: Context) {
  const { workspaceId, projectId, taskId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'task:read'); if (!access.ok) return access.response;
  const task = await prisma.task.findFirst({ where: { id: taskId, projectId, workspaceId }, select: { id: true } }); if (!task) return apiError(404, 'TASK_NOT_FOUND', 'This task is not available in this workspace.');
  const attachments = await prisma.attachment.findMany({ where: { workspaceId, taskId }, orderBy: { createdAt: 'desc' } });
  const storage = r2;
  const withPreview = storage && r2Bucket ? await Promise.all(attachments.map(async (attachment) => ({ ...attachment, previewUrl: attachment.mimeType.startsWith('image/') ? await getSignedUrl(storage, new GetObjectCommand({ Bucket: r2Bucket, Key: attachment.storageKey }), { expiresIn: 300 }) : null }))) : attachments.map((attachment) => ({ ...attachment, previewUrl: null }));
  return Response.json({ attachments: withPreview });
}

export async function POST(request: Request, { params }: Context) {
  const { workspaceId, projectId, taskId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'attachment:write'); if (!access.ok) return access.response;
  if (isRateLimited(`attachment-upload:${access.userId}:${requestIp(request)}`, 30, 60_000)) return apiError(429, 'RATE_LIMITED', 'Please wait before uploading more files.');
  if (!r2 || !r2Bucket) return apiError(503, 'STORAGE_UNAVAILABLE', 'File storage is not configured yet.');
  const body = await request.json().catch(() => null) as { name?: unknown; mimeType?: unknown; size?: unknown } | null;
  const name = typeof body?.name === 'string' ? body.name.trim().replace(/[\\/\0-\x1f\x7f]/g, '_').slice(0, 180) : '';
  const mimeType = typeof body?.mimeType === 'string' ? body.mimeType.toLowerCase() : '';
  const size = typeof body?.size === 'number' ? body.size : -1;
  if (!name || name === '.' || name === '..' || !allowedAttachmentTypes.has(mimeType) || !Number.isInteger(size) || size < 1 || size > attachmentMaxBytes) return apiError(400, 'INVALID_FILE', 'Choose a supported file smaller than 10 MB.');
  const task = await prisma.task.findFirst({ where: { id: taskId, projectId, workspaceId, project: { status: 'ACTIVE' } }, select: { id: true } }); if (!task) return apiError(404, 'TASK_NOT_FOUND', 'This active task is not available in this workspace.');
  const storageKey = `${workspaceId}/${taskId}/${randomUUID()}`;
  const uploadUrl = await getSignedUrl(r2, new PutObjectCommand({ Bucket: r2Bucket, Key: storageKey, ContentType: mimeType, Metadata: { taskflowuser: access.userId, taskflowtask: taskId, taskflowworkspace: workspaceId } }), { expiresIn: 300 });
  return Response.json({ uploadUrl, storageKey, expiresIn: 300 }, { status: 201 });
}
