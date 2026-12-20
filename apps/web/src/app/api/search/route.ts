import { prisma } from '@teamflow/db';
import { requireSignedInUser } from '@/lib/workspace-access';

export async function GET(request: Request) {
  const access = await requireSignedInUser(); if (!access.ok) return access.response;
  const query = new URL(request.url).searchParams.get('q')?.trim() ?? '';
  if (query.length < 2 || query.length > 100) return Response.json({ projects: [], tasks: [] });
  const member = { workspace: { members: { some: { userId: access.userId } } } };
  const [projects, tasks] = await Promise.all([
    prisma.project.findMany({ where: { ...member, name: { contains: query, mode: 'insensitive' } }, select: { id: true, name: true, workspaceId: true }, take: 6, orderBy: { updatedAt: 'desc' } }),
    prisma.task.findMany({ where: { ...member, parentId: null, title: { contains: query, mode: 'insensitive' } }, select: { id: true, title: true, projectId: true, workspaceId: true, project: { select: { name: true } } }, take: 8, orderBy: { updatedAt: 'desc' } }),
  ]);
  return Response.json({ projects, tasks });
}
