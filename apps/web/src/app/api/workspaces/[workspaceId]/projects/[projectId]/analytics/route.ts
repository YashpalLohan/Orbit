import { prisma } from '@teamflow/db';
import { getAnalytics } from '@/lib/analytics';
import { apiError } from '@/lib/api-response';
import { requireWorkspacePermission } from '@/lib/workspace-access';

type Context = { params: Promise<{ workspaceId: string; projectId: string }> };
export async function GET(request: Request, { params }: Context) {
  const { workspaceId, projectId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'analytics:read'); if (!access.ok) return access.response;
  const project = await prisma.project.findFirst({ where: { id: projectId, workspaceId }, select: { id: true } }); if (!project) return apiError(404, 'PROJECT_NOT_FOUND', 'This project is not available in this workspace.');
  const days = Number(new URL(request.url).searchParams.get('days') ?? 30);
  if (![7, 30, 90].includes(days)) return Response.json({ error: { code: 'INVALID_RANGE', message: 'Choose a 7, 30, or 90 day range.' } }, { status: 400 });
  return Response.json(await getAnalytics(workspaceId, projectId, days));
}
