import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowRight, FolderKanban, Plus } from 'lucide-react';
import { auth } from '@/auth';
import { prisma } from '@teamflow/db';
import { Badge, Card } from '@/components/ui';
import { ProjectCreateForm } from '@/components/project-create-form';

export const dynamic = 'force-dynamic';
export default async function ProjectsPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params; const session = await auth(); if (!session?.user?.id) redirect('/login');
  const workspace = await prisma.workspace.findFirst({ where: { id: workspaceId, members: { some: { userId: session.user.id } } }, select: { id: true, name: true, members: { where: { userId: session.user.id }, select: { role: true } }, teams: { select: { id: true, name: true }, orderBy: { name: 'asc' } } } }); if (!workspace) notFound();
  const projects = await prisma.project.findMany({ where: { workspaceId }, include: { team: { select: { name: true } }, _count: { select: { tasks: true } } }, orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }] });
  const canWrite = workspace.members[0]?.role !== 'VIEWER';
  return <div className="mx-auto max-w-6xl"><div className="flex flex-wrap items-center justify-between gap-4"><div><Link href={`/app/workspaces/${workspaceId}`} className="text-xs font-semibold text-muted hover:text-ink">{workspace.name}</Link><p className="mt-2 text-xs font-bold uppercase tracking-[.15em] text-coral">Projects</p><h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-.04em]">Make progress visible.</h1><p className="mt-2 text-sm text-muted">Plan work with your team and keep the next step clear.</p></div><div className="flex items-center gap-3"><Badge variant="outline">{projects.length} projects</Badge>{canWrite ? <ProjectCreateForm workspaceId={workspaceId} teams={workspace.teams}/> : null}</div></div>
    {projects.length ? <div className="mt-5 grid gap-4 md:grid-cols-2">{projects.map((project) => <Link key={project.id} href={`/app/workspaces/${workspaceId}/projects/${project.id}`} className="group"><Card className="h-full p-5 transition hover:-translate-y-0.5 hover:border-lime/60"><div className="flex items-start justify-between gap-3"><span className="flex size-11 items-center justify-center rounded-2xl bg-lime/20"><FolderKanban size={20}/></span><Badge variant={project.status === 'ACTIVE' ? 'lime' : 'outline'}>{project.status.toLowerCase()}</Badge></div><div className="mt-4 flex items-center gap-2"><h2 className="font-display text-lg font-bold">{project.name}</h2><Badge variant="outline">{project.key}</Badge></div><p className="mt-2 line-clamp-2 min-h-10 text-sm text-muted">{project.description || 'A focused place to plan, collaborate, and ship.'}</p><div className="mt-4 flex items-center justify-between text-xs text-muted"><span>{project.team?.name ?? 'No team'} · {project._count.tasks} tasks</span><ArrowRight size={16} className="transition group-hover:translate-x-1 group-hover:text-ink"/></div></Card></Link>)}</div> : <Card className="mt-5 p-8 text-center"><span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-cream-dark"><Plus size={20}/></span><h2 className="mt-3 font-display text-lg font-bold">Your first project is one step away</h2><p className="mt-1 text-sm text-muted">Select New project to give this work a shared home.</p></Card>}
  </div>;
}
