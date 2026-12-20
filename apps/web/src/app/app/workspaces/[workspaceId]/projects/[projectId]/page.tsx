import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, CalendarDays, ChartNoAxesCombined, ListTodo, Users } from 'lucide-react';
import { auth } from '@/auth';
import { prisma } from '@teamflow/db';
import { AvatarStack, Badge, Card } from '@/components/ui';
import { ProjectArchiveButton } from '@/components/project-archive-button';
import { ProjectTeamPicker } from '@/components/project-team-picker';
import { ProjectEditDialog } from '@/components/project-edit-dialog';
import { TaskList } from '@/components/task-list';

export const dynamic = 'force-dynamic';

export default async function ProjectPage({ params }: { params: Promise<{ workspaceId: string; projectId: string }> }) {
  const { workspaceId, projectId } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect('/login');

  const project = await prisma.project.findFirst({
    where: { id: projectId, workspaceId, workspace: { members: { some: { userId: session.user.id } } } },
    include: {
      team: { include: { members: { include: { user: { select: { id: true, name: true, email: true, image: true } } } } } },
      workspace: {
        select: {
          name: true,
          teams: { select: { id: true, name: true }, orderBy: { name: 'asc' } },
          members: { include: { user: { select: { id: true, name: true, email: true, image: true } } } },
        },
      },
      tasks: { where: { parentId: null }, include: { assignee: { select: { id: true, name: true, email: true, image: true } }, subtasks: { select: { id: true, title: true, status: true, position: true } }, _count: { select: { comments: true } } }, orderBy: { position: 'asc' } },
    },
  });
  if (!project) notFound();
  const role = project.workspace.members.find(({ user }) => user.id === session.user.id)?.role;
  if (!role) notFound();
  const taskCount = project.tasks.length;
  const doneCount = project.tasks.filter((task) => task.status === 'DONE').length;
  const memberList = project.team?.members.map(({ user }) => user) ?? [];
  const overdueCount = project.tasks.filter((task) => task.dueDate && task.dueDate < new Date() && task.status !== 'DONE').length;

  return <div className="mx-auto max-w-6xl">
    <Link href={`/app/workspaces/${workspaceId}/projects`} className="inline-flex items-center gap-2 text-xs font-semibold text-muted hover:text-ink"><ArrowLeft size={14}/>All projects</Link>
    <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
      <div>
        <div className="flex flex-wrap items-center gap-2"><Badge variant="outline">{project.key}</Badge><Badge variant={project.status === 'ACTIVE' ? 'lime' : 'outline'}>{project.status.toLowerCase()}</Badge><span className="text-xs text-muted">{project.workspace.name}</span></div>
        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-[-.04em] sm:text-4xl">{project.name}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{project.description || 'A focused place to plan, collaborate, and ship.'}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2"><Link href={`/app/workspaces/${workspaceId}/projects/${projectId}/analytics`} className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-paper px-4 text-xs font-semibold hover:bg-cream-dark"><ChartNoAxesCombined size={14}/>Analytics</Link>{role !== 'VIEWER' ? <><ProjectEditDialog workspaceId={workspaceId} project={{ id: project.id, name: project.name, key: project.key, description: project.description, teamId: project.teamId }} teams={project.workspace.teams} compact/><ProjectArchiveButton workspaceId={workspaceId} projectId={projectId} archived={project.status === 'ARCHIVED'}/></> : null}</div>
    </div>
    <div className="mt-6 grid gap-3 sm:grid-cols-3">
      <Card className="flex items-center gap-3 p-4"><ListTodo size={18} className="shrink-0 text-lime-hover"/><div><p className="text-sm font-bold">{doneCount} / {taskCount}</p><p className="text-xs text-muted">Tasks completed</p></div></Card>
      <Card className="flex items-center gap-3 p-4"><CalendarDays size={18} className="shrink-0 text-coral"/><div><p className="text-sm font-bold">{overdueCount}</p><p className="text-xs text-muted">Overdue tasks</p></div></Card>
      <Card className="flex items-center gap-3 p-4"><Users size={18} className="shrink-0 text-amber"/><div className="min-w-0 flex-1"><p className="mb-1 text-xs text-muted">Project team</p><ProjectTeamPicker workspaceId={workspaceId} projectId={projectId} initialTeamId={project.teamId} teams={project.workspace.teams} canEdit={role !== 'VIEWER' && project.status === 'ACTIVE'}/></div>{memberList.length ? <AvatarStack className="ml-auto" limit={3} people={memberList.map((user) => ({ name: user.name ?? user.email ?? 'Teammate', ...(user.image ? { src: user.image } : {}) }))}/> : null}</Card>
    </div>
    <div className="mt-7"><h2 className="font-display text-xl font-bold">Task list</h2><p className="mt-1 text-xs text-muted">Filter tasks, update status, and break work into subtasks.</p></div>
    <TaskList workspaceId={workspaceId} projectId={projectId} initialTasks={project.tasks.map((task) => ({ ...task, dueDate: task.dueDate?.toISOString() ?? null, assignee: task.assignee }))} members={project.workspace.members.map(({ user }) => ({ id: user.id, name: user.name, email: user.email }))} canWrite={role !== 'VIEWER' && project.status === 'ACTIVE'} userName={session.user.name ?? session.user.email ?? 'Teammate'} userId={session.user.id}/>
  </div>;
}
