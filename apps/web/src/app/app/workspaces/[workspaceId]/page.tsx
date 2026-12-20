import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, FolderKanban, Settings2, Users } from 'lucide-react';
import { auth } from '@/auth';
import { prisma } from '@teamflow/db';
import { Badge, Card } from '@/components/ui';
import { WorkspacePeopleTools } from '@/components/workspace-people-tools';

export const dynamic = 'force-dynamic';

export default async function WorkspacePage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect('/login');
  const workspace = await prisma.workspace.findFirst({
    where: { id: workspaceId, members: { some: { userId: session.user.id } } },
    include: {
      members: { include: { user: { select: { id: true, name: true, email: true, image: true } } }, orderBy: { joinedAt: 'asc' } },
      teams: { include: { _count: { select: { members: true, projects: true } } }, orderBy: { name: 'asc' } },
      _count: { select: { projects: true } },
    },
  });
  if (!workspace) notFound();
  const role = workspace.members.find(({ userId }) => userId === session.user.id)?.role;
  if (!role) notFound();
  return <main className="min-h-screen bg-cream px-5 py-10 sm:px-8 sm:py-14"><div className="mx-auto max-w-6xl"><Link href="/app/workspaces" className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={15} />All workspaces</Link><div className="mt-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-start"><div className="min-w-0"><Badge variant="outline">Workspace · {workspace.slug}</Badge><h1 className="mt-3 break-words font-display text-3xl font-extrabold tracking-[-.04em] sm:text-4xl">{workspace.name}</h1><p className="mt-2 text-sm text-muted">A shared place to get good work done together.</p></div><div className="flex shrink-0 items-center gap-2"><Badge variant="lime">{role.toLowerCase()}</Badge><Badge variant="outline"><Users size={13} />{workspace.members.length} people</Badge></div></div><div className="mt-8 grid gap-4 sm:grid-cols-2"><Card className="flex items-center gap-4 border-transparent p-5"><span className="flex size-11 items-center justify-center rounded-2xl bg-lime/25"><FolderKanban size={19} /></span><div><p className="font-display text-xl font-extrabold">{workspace._count.projects}</p><p className="text-xs text-muted">Projects</p></div></Card><Card className="flex items-center gap-4 border-transparent p-5"><span className="flex size-11 items-center justify-center rounded-2xl bg-coral/15 text-coral"><Settings2 size={19} /></span><div><p className="font-display text-xl font-extrabold">{workspace.teams.length}</p><p className="text-xs text-muted">Teams</p></div></Card></div><div className="mt-6"><Link href={`/app/workspaces/${workspace.id}/projects`} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white transition hover:-translate-y-px hover:shadow-soft dark:bg-lime dark:text-[#172006] dark:hover:bg-lime-hover"><FolderKanban size={16}/>Open projects <ArrowLeft size={14} className="rotate-180"/></Link></div><WorkspacePeopleTools workspaceId={workspace.id} role={role} members={workspace.members.map(({ role: memberRole, user }) => ({ ...user, role: memberRole }))} teams={workspace.teams.map(({ id, key, name, _count }) => ({ id, key, name, memberCount: _count.members }))} /></div></main>;
}

