import { prisma } from '@teamflow/db';

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const now = new Date(); const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const tasks = await prisma.task.findMany({ where: { status: { not: 'DONE' }, dueDate: { gt: now, lte: tomorrow }, assigneeId: { not: null }, project: { status: 'ACTIVE' } }, select: { id: true, title: true, dueDate: true, assigneeId: true, workspaceId: true, projectId: true } });
  let created = 0;
  for (const task of tasks) {
    if (!task.assigneeId) continue;
    const alreadySent = await prisma.notification.findFirst({ where: { userId: task.assigneeId, type: 'DUE_SOON', createdAt: { gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()) }, payload: { path: ['taskId'], equals: task.id } }, select: { id: true } });
    if (alreadySent) continue;
    await prisma.notification.create({ data: { userId: task.assigneeId, type: 'DUE_SOON', payload: { workspaceId: task.workspaceId, projectId: task.projectId, taskId: task.id, taskTitle: task.title, dueDate: task.dueDate?.toISOString() } } });
    created++;
  }
  return Response.json({ scanned: tasks.length, created });
}
