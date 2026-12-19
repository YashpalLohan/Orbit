import { randomBytes } from 'node:crypto';
import { auth } from '@/auth';
import { prisma } from '@teamflow/db';
import { createWorkspaceSchema, slugifyWorkspaceName, validationError } from '@teamflow/shared';
import { apiError } from '@/lib/api-response';
import { isRateLimited, requestIp } from '@/lib/rate-limit';

export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return apiError(401, 'UNAUTHENTICATED', 'Sign in to view your workspaces.');
  const workspaces = await prisma.workspace.findMany({
    where: { members: { some: { userId } } },
    include: { _count: { select: { members: true, projects: true } } },
    orderBy: { createdAt: 'asc' },
  });
  return Response.json({ workspaces });
}

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return apiError(401, 'UNAUTHENTICATED', 'Sign in to create a workspace.');
  if (isRateLimited(`workspace-create:${userId}:${requestIp(request)}`, 10, 60_000)) return apiError(429, 'RATE_LIMITED', 'Too many workspace changes. Try again shortly.');

  let body: unknown;
  try { body = await request.json(); } catch { return apiError(400, 'INVALID_JSON', 'The request body must be valid JSON.'); }
  const parsed = createWorkspaceSchema.safeParse(body);
  if (!parsed.success) return Response.json(validationError(parsed.error), { status: 400 });

  const baseSlug = slugifyWorkspaceName(parsed.data.name) || 'workspace';
  let slug = baseSlug;
  for (let attempt = 0; await prisma.workspace.findUnique({ where: { slug }, select: { id: true } }); attempt += 1) {
    if (attempt >= 5) return apiError(409, 'SLUG_COLLISION', 'Could not reserve a workspace address. Please try again.');
    slug = `${baseSlug}-${randomBytes(2).toString('hex')}`;
  }

  const workspace = await prisma.$transaction(async (transaction) => {
    const created = await transaction.workspace.create({ data: { name: parsed.data.name, slug } });
    await transaction.workspaceMember.create({ data: { workspaceId: created.id, userId, role: 'OWNER' } });
    return created;
  });
  return Response.json({ workspace }, { status: 201 });
}

