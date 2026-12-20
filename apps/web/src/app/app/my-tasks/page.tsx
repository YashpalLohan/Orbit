import Link from 'next/link';
import { CalendarDays, CheckCircle2, CircleCheckBig, Clock3, ListTodo } from 'lucide-react';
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
  const inProgressCount = tasks.filter((task) => task.status === 'IN_PROGRESS').length;
  const completedCount = tasks.filter((task) => task.status === 'DONE').length;
  const openCount = tasks.length - completedCount;
  return <div className="mx-auto w-full">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex min-w-0 items-start gap-3"><span className="mt-1 flex size-10 shrink-0 items-center justify-center rounded-xl bg-lime/20"><ListTodo size={18}/></span><div className="min-w-0"><Badge variant="outline">Assigned to you</Badge><h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-.04em]">My Tasks</h1><p className="mt-1 text-sm text-muted">Your work across active projects, organized by due date.</p></div></div>
      <Badge variant="outline" className="mt-1">{tasks.length} total {tasks.length === 1 ? 'task' : 'tasks'}</Badge>
    </header>

    <section aria-label="Task summary" className="mt-6 grid gap-3 sm:grid-cols-3">
      <Card className="flex items-center gap-3 p-4"><span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-lime/20 text-lime-hover"><ListTodo size={17}/></span><div><p className="font-display text-lg font-extrabold leading-none">{openCount}</p><p className="mt-1 text-xs text-muted">Open tasks</p></div></Card>
      <Card className="flex items-center gap-3 p-4"><span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber/20 text-[#946700] dark:text-[#f5cf68]"><Clock3 size={17}/></span><div><p className="font-display text-lg font-extrabold leading-none">{inProgressCount}</p><p className="mt-1 text-xs text-muted">In progress</p></div></Card>
      <Card className="flex items-center gap-3 p-4"><span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-lime/20 text-lime-hover"><CircleCheckBig size={17}/></span><div><p className="font-display text-lg font-extrabold leading-none">{completedCount}</p><p className="mt-1 text-xs text-muted">Completed</p></div></Card>
    </section>

    <section className="mt-8"><div className="mb-3 flex flex-wrap items-end justify-between gap-2"><div><h2 className="font-display text-xl font-bold">Assigned work</h2><p className="mt-1 text-xs text-muted">Select a task to open its project.</p></div><span className="text-xs font-medium text-muted">Due date · earliest first</span></div>
      {tasks.length ? <div className="space-y-2">{tasks.map((task) => <Link key={task.id} href={`/app/workspaces/${task.workspaceId}/projects/${task.projectId}#task-${task.id}`} className="block rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"><Card className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 p-3.5 transition hover:-translate-y-0.5 hover:border-lime/60 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:gap-4 sm:p-4"><span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${task.status === 'DONE' ? 'bg-lime/20 text-lime-hover' : 'bg-cream-dark text-muted'}`}>{task.status === 'DONE' ? <CheckCircle2 size={17}/> : <ListTodo size={17}/>}</span><div className="min-w-0"><p className="truncate text-sm font-bold">{task.title}</p><p className="mt-1 truncate text-xs text-muted">{task.project.name}{task.parent ? ` · Subtask of ${task.parent.title}` : ''}</p></div><div className="col-span-2 flex min-w-0 flex-wrap items-center gap-1.5 pl-12 sm:col-span-1 sm:flex-nowrap sm:justify-end sm:gap-2 sm:pl-0"><Badge variant={task.priority === 'HIGH' || task.priority === 'URGENT' ? 'coral' : task.priority === 'LOW' ? 'outline' : 'amber'}>{task.priority.toLowerCase()}</Badge><Badge variant={task.status === 'DONE' ? 'lime' : 'outline'}>{statusLabel[task.status] ?? task.status}</Badge><span className="inline-flex min-w-24 items-center gap-1 text-xs text-muted">{task.dueDate ? <><CalendarDays size={13}/>{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(task.dueDate)}</> : 'No due date'}</span></div></Card></Link>)}</div> : <Card><EmptyState title="No tasks assigned yet" description="When a teammate assigns you work, it will be collected here." icon={<ListTodo size={22}/>}/></Card>}
    </section>
  </div>;
}
