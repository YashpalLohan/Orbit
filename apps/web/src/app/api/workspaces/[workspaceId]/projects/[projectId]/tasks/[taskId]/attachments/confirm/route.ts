import { GetObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { prisma } from '@teamflow/db';
import { apiError } from '@/lib/api-response';
import { allowedAttachmentTypes, attachmentMaxBytes, attachmentSignatureMatches, r2, r2Bucket } from '@/lib/r2';
import { requireWorkspacePermission } from '@/lib/workspace-access';

type Context = { params: Promise<{ workspaceId: string; projectId: string; taskId: string }> };
export async function POST(request: Request, { params }: Context) {
  const { workspaceId, projectId, taskId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'attachment:write'); if (!access.ok) return access.response;
  if (!r2 || !r2Bucket) return apiError(503, 'STORAGE_UNAVAILABLE', 'File storage is not configured yet.');
  const body = await request.json().catch(() => null) as { storageKey?: unknown; name?: unknown } | null;
  const storageKey = typeof body?.storageKey === 'string' ? body.storageKey : '';
  const name = typeof body?.name === 'string' ? body.name.trim().replace(/[\\/\0-\x1f\x7f]/g, '_').slice(0, 180) : '';
  if (!storageKey.startsWith(`${workspaceId}/${taskId}/`) || !name) return apiError(400, 'INVALID_UPLOAD', 'That upload is not valid for this task.');
  const task = await prisma.task.findFirst({ where: { id: taskId, projectId, workspaceId, project: { status: 'ACTIVE' } }, select: { id: true } }); if (!task) return apiError(404, 'TASK_NOT_FOUND', 'This active task is not available in this workspace.');
  let head;
  try { head = await r2.send(new HeadObjectCommand({ Bucket: r2Bucket, Key: storageKey })); } catch { return apiError(400, 'UPLOAD_MISSING', 'Upload the file before confirming it.'); }
  const size = head.ContentLength ?? 0; const mimeType = head.ContentType?.toLowerCase() ?? '';
  if (head.Metadata?.taskflowuser !== access.userId || head.Metadata?.taskflowtask !== taskId || head.Metadata?.taskflowworkspace !== workspaceId || size < 1 || size > attachmentMaxBytes || !allowedAttachmentTypes.has(mimeType)) return apiError(400, 'INVALID_UPLOAD', 'The uploaded file did not pass validation.');
  const sample = await r2.send(new GetObjectCommand({ Bucket: r2Bucket, Key: storageKey, Range: 'bytes=0-15' }));
  const signature = await sample.Body?.transformToByteArray();
  if (!signature || !attachmentSignatureMatches(mimeType, signature)) return apiError(400, 'INVALID_UPLOAD', 'The file contents do not match the selected file type.');
  const attachment = await prisma.attachment.create({ data: { workspaceId, taskId, uploadedBy: access.userId, name, mimeType, size, storageKey } });
  await prisma.activityLog.create({ data: { workspaceId, actorId: access.userId, entityType: 'task', entityId: taskId, action: 'attachment_added', metadata: { attachmentId: attachment.id, name, size } } });
  return Response.json({ attachment }, { status: 201 });
}
