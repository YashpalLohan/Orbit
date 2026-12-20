import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowUpRight, Users } from 'lucide-react';
import { auth } from '@/auth';
import { prisma } from '@teamflow/db';
import { Badge, Card, EmptyState } from '@/components/ui';

export const dynamic = 'force-dynamic';

export default async function TeamsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');
  const teams = await prisma.team.findMany({
    where: { workspace: { members: { some: { userId: session.user.id } } } },
    orderBy: [{ workspace: { name: 'asc' } }, { name: 'asc' }],
    take: 100,
    select: {
      id: true, name: true, key: true,
      workspace: { select: { id: true, name: true } },
      members: { select: { user: { select: { name: true, email: true } } }, take: 5 },
      _count: { select: { members: true, projects: true } },
    },
  });
  return <div className="mx-auto max-w-6xl">
    <div className="flex items-center gap-3"><span className="flex size-11 items-center justify-center rounded-2xl bg-coral/15 text-coral"><Users size={20}/></span><div><Badge variant="outline">Across your workspaces</Badge><h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-.04em]">Teams</h1></div></div>
    <p className="mt-2 text-sm text-muted">People grouped around the work they share.</p>
    {teams.length ? <div className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(min(100%,24rem),1fr))] gap-4">{teams.map((team) => <Card key={team.id} className="flex min-w-0 flex-col p-5 sm:p-6"><div className="flex items-start gap-3"><span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-coral/15 text-xs font-extrabold text-coral">{team.key}</span><div className="min-w-0 flex-1"><h2 className="truncate font-display text-lg font-bold">{team.name}</h2><p className="mt-1 truncate text-xs text-muted">{team.workspace.name}</p></div><Badge variant="outline" className="shrink-0">{team._count.projects} projects</Badge></div><div className="mt-5 flex-1"><p className="text-xs font-semibold text-body">{team._count.members} {team._count.members === 1 ? 'member' : 'members'}</p><p className="mt-1 truncate text-xs text-muted">{team.members.map(({ user }) => user.name ?? user.email ?? 'Teammate').join(', ') || 'No members yet'}{team._count.members > team.members.length ? ` + ${team._count.members - team.members.length} more` : ''}</p></div><Link href={`/app/workspaces/${team.workspace.id}`} className="mt-5 inline-flex min-h-10 items-center gap-1 self-start text-xs font-semibold text-muted hover:text-ink">Manage in workspace <ArrowUpRight size={13}/></Link></Card>)}</div> : <Card className="mt-6"><EmptyState title="No teams yet" description="Create a team from a workspace to bring its members together." icon={<Users size={22}/>} action={<Link href="/app/workspaces" className="inline-flex h-10 items-center rounded-full bg-ink px-4 text-sm font-semibold text-white">Open workspaces</Link>}/></Card>}
  </div>;
}
