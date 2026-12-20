import Link from 'next/link';
import { CalendarDays, CheckCircle2, ListTodo } from 'lucide-react';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { prisma } from '@teamflow/db';
import { Badge, Card, EmptyState } from '@/components/ui';

export const dynamic = 'force-dynamic';

const statusLabel: Record<string, string> = { BACKLOG: 'Backlog', TODO: 'To do', IN_PROGRESS: 'In progress', IN_REVIEW: 'In review', DONE: 'Done' };

export default async function MyTasksPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');
  const tasks = await prisma.task.findMany({
    where: { assigneeId: session.user.id, workspace: { members: { some: { userId: session.user.id } } }, project: { status: 'ACTIVE' } },
    orderBy: [{ dueDate: 'asc' }, { updatedAt: 'desc' }],
    take: 100,
    select: { id: true, title: true, status: true, priority: true, dueDate: true, projectId: true, workspaceId: true, project: { select: { name: true } }, parent: { select: { title: true } } },
  });
  return <div className="mx-auto max-w-5xl">
    <div className="flex items-center gap-3"><span className="flex size-11 items-center justify-center rounded-2xl bg-lime/20"><ListTodo size={20}/></span><div><Badge variant="outline">Assigned to you</Badge><h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-.04em]">My Tasks</h1></div></div>
    <p className="mt-2 text-sm text-muted">Your open work across projects, in due-date order.</p>
    {tasks.length ? <div className="mt-6 space-y-2">{tasks.map((task) => <Link key={task.id} href={`/app/workspaces/${task.workspaceId}/projects/${task.projectId}#task-${task.id}`} className="block"><Card className="flex flex-col gap-3 p-4 transition hover:-translate-y-0.5 hover:border-lime/60 sm:flex-row sm:items-center"><span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${task.status === 'DONE' ? 'bg-lime/20 text-lime-hover' : 'bg-cream-dark text-muted'}`}>{task.status === 'DONE' ? <CheckCircle2 size={17}/> : <ListTodo size={17}/>}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{task.title}</p><p className="mt-1 truncate text-xs text-muted">{task.project.name}{task.parent ? ` · Subtask of ${task.parent.title}` : ''}</p></div><Badge variant={task.priority === 'HIGH' ? 'coral' : task.priority === 'LOW' ? 'outline' : 'amber'}>{task.priority.toLowerCase()} priority</Badge><Badge variant={task.status === 'DONE' ? 'lime' : 'outline'}>{statusLabel[task.status] ?? task.status}</Badge><span className="inline-flex items-center gap-1 text-xs text-muted">{task.dueDate ? <><CalendarDays size={14}/>{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(task.dueDate)}</> : 'No due date'}</span></Card></Link>)}</div> : <Card className="mt-6"><EmptyState title="No tasks assigned yet" description="When a teammate assigns you work, it will be collected here." icon={<ListTodo size={22}/>}/></Card>}
  </div>;
}
