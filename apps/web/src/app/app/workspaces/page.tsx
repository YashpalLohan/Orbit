import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight, FolderKanban, Plus, Users } from 'lucide-react';
import { auth } from '@/auth';
import { prisma } from '@teamflow/db';
import { AvatarStack, Badge, Card, EmptyState } from '@/components/ui';
import { WorkspaceCreateForm } from '@/components/workspace-create-form';

export const dynamic = 'force-dynamic';

export default async function WorkspacesPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');
  const workspaces = await prisma.workspace.findMany({
    where: { members: { some: { userId: session.user.id } } },
    include: { members: { include: { user: { select: { name: true, email: true, image: true } } } }, _count: { select: { projects: true } } },
    orderBy: { updatedAt: 'desc' },
  });

  return <main className="min-h-screen bg-cream px-5 py-10 sm:px-8 sm:py-14"><div className="mx-auto max-w-5xl"><Link href="/" className="font-display text-sm font-extrabold tracking-tight">TeamFlow</Link><div className="mt-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[.14em] text-coral">Your team spaces</p><h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-.04em] sm:text-4xl">Choose a workspace.</h1><p className="mt-2 text-sm text-muted">Keep your projects, people, and plans together.</p></div><WorkspaceCreateForm /></div>
    {workspaces.length === 0 ? <Card className="mt-8 border-transparent"><EmptyState title="Your first workspace starts here" description="Create a shared home for your teammates and the work you want to move forward." icon={<Plus size={21} />} action={<WorkspaceCreateForm />} /></Card> : <div className="mt-8 grid gap-4 sm:grid-cols-2">{workspaces.map((workspace) => <Link key={workspace.id} href={`/app/workspaces/${workspace.id}`} className="group"><Card className="flex h-full items-center gap-4 border-transparent p-5 transition hover:-translate-y-0.5 hover:border-line sm:p-6"><span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-lime/25 text-ink"><FolderKanban size={21} /></span><div className="min-w-0 flex-1"><h2 className="truncate font-display text-lg font-bold">{workspace.name}</h2><p className="mt-1 truncate text-xs text-muted">/{workspace.slug}</p><div className="mt-3 flex items-center gap-3"><span className="flex items-center gap-1 text-xs text-muted"><Users size={13} />{workspace.members.length} {workspace.members.length === 1 ? 'person' : 'people'}</span><Badge variant="outline"><FolderKanban size={11} />{workspace._count.projects} projects</Badge></div></div><AvatarStack people={workspace.members.slice(0, 4).map(({ user }) => ({ name: user.name ?? user.email ?? 'Teammate' }))} limit={3} className="hidden sm:flex" /><ArrowRight size={17} className="shrink-0 text-muted transition group-hover:translate-x-1 group-hover:text-ink" /></Card></Link>)}</div>}
    <Card className="mt-8 border-transparent bg-paper p-5 sm:p-6"><div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-coral/15 text-coral"><Plus size={18} /></span><div><h2 className="text-sm font-bold">Create another workspace</h2><p className="mt-1 text-xs text-muted">Give a new team its own calm place to plan.</p></div></div><div className="mt-4"><WorkspaceCreateForm /></div></Card>
    </div></main>;
}
