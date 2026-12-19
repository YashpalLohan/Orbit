import { prisma } from '@teamflow/db';

export function buildCompletedOverTime(start: Date, days: number, events: readonly { createdAt: Date }[]) {
  const buckets = new Map<string, number>();
  for (let index = 0; index < days; index++) { const date = new Date(start); date.setUTCDate(start.getUTCDate() + index); buckets.set(date.toISOString().slice(0, 10), 0); }
  for (const event of events) { const key = event.createdAt.toISOString().slice(0, 10); if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1); }
  return [...buckets].map(([date, count]) => ({ date, count }));
}

export async function getAnalytics(workspaceId: string, projectId: string | undefined, days: number) {
  const start = new Date(); start.setUTCHours(0, 0, 0, 0); start.setUTCDate(start.getUTCDate() - (days - 1));
  const scope = { workspaceId, ...(projectId ? { projectId } : {}), parentId: null };
  const scopedTaskIds = projectId ? (await prisma.task.findMany({ where: { workspaceId, projectId, parentId: null }, select: { id: true } })).map(({ id }) => id) : undefined;
  const [statusRows, assigneeRows, overdueCount, completedEvents] = await Promise.all([
    prisma.task.groupBy({ by: ['status'], where: scope, _count: { _all: true } }),
    prisma.task.groupBy({ by: ['assigneeId'], where: { ...scope, status: { not: 'DONE' } }, _count: { _all: true } }),
    prisma.task.count({ where: { ...scope, status: { not: 'DONE' }, dueDate: { lt: new Date() } } }),
    prisma.activityLog.findMany({ where: { workspaceId, entityType: 'task', action: 'updated', ...(scopedTaskIds ? { entityId: { in: scopedTaskIds } } : {}), createdAt: { gte: start }, AND: [{ metadata: { path: ['status'], equals: 'DONE' } }] }, select: { entityId: true, createdAt: true } }),
  ]);
  const taskIds = [...new Set(completedEvents.map(({ entityId }) => entityId))];
  const completedTasks = taskIds.length ? await prisma.task.findMany({ where: { id: { in: taskIds }, workspaceId, ...(projectId ? { projectId } : {}) }, select: { id: true, createdAt: true } }) : [];
  const createdById = new Map(completedTasks.map((task) => [task.id, task.createdAt]));
  const averageCycleDays = completedEvents.length ? completedEvents.reduce((sum, event) => sum + Math.max(0, event.createdAt.getTime() - (createdById.get(event.entityId)?.getTime() ?? event.createdAt.getTime())) / 86_400_000, 0) / completedEvents.length : 0;
  const completedOverTime = buildCompletedOverTime(start, days, completedEvents);
  const userIds = assigneeRows.flatMap(({ assigneeId }) => assigneeId ? [assigneeId] : []);
  const users = userIds.length ? await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true, email: true } }) : [];
  const userById = new Map(users.map((user) => [user.id, user.name ?? user.email ?? 'Teammate']));
  const statuses = ['BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'] as const;
  return {
    days,
    completedTotal: completedEvents.length,
    overdueCount,
    averageCycleDays: Math.round(averageCycleDays * 10) / 10,
    completedOverTime,
    statusDistribution: statuses.map((status) => ({ status, count: statusRows.find((row) => row.status === status)?._count._all ?? 0 })),
    workload: assigneeRows.map(({ assigneeId, _count }) => ({ assignee: assigneeId ? userById.get(assigneeId) ?? 'Teammate' : 'Unassigned', count: _count._all })).sort((a, b) => b.count - a.count),
    weeklyVelocity: completedOverTime.reduce<Array<{ week: string; count: number }>>((weeks, { date, count }) => { const weekStart = new Date(`${date}T00:00:00.000Z`); weekStart.setUTCDate(weekStart.getUTCDate() - ((weekStart.getUTCDay() + 6) % 7)); const key = weekStart.toISOString().slice(0, 10); const found = weeks.find((week) => week.week === key); if (found) found.count += count; else weeks.push({ week: key, count }); return weeks; }, []),
  };
}
