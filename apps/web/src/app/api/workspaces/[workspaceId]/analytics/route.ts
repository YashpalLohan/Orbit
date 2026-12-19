import { getAnalytics } from '@/lib/analytics';
import { requireWorkspacePermission } from '@/lib/workspace-access';

type Context = { params: Promise<{ workspaceId: string }> };
export async function GET(request: Request, { params }: Context) {
  const { workspaceId } = await params;
  const access = await requireWorkspacePermission(workspaceId, 'analytics:read'); if (!access.ok) return access.response;
  const days = Number(new URL(request.url).searchParams.get('days') ?? 30);
  if (![7, 30, 90].includes(days)) return Response.json({ error: { code: 'INVALID_RANGE', message: 'Choose a 7, 30, or 90 day range.' } }, { status: 400 });
  return Response.json(await getAnalytics(workspaceId, undefined, days));
}
