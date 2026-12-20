import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowUpRight, Users } from 'lucide-react';
import { auth } from '@/auth';
import { prisma } from '@teamflow/db';
import { Badge, Card, EmptyState } from '@/components/ui';
import { TeamEditDialog } from '@/components/team-edit-dialog';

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
      members: { select: { userId: true, user: { select: { name: true, email: true } } }, take: 100 },
      workspace: { select: { id: true, name: true, members: { select: { userId: true, role: true, user: { select: { name: true, email: true } } }, take: 100 }, projects: { select: { id: true, name: true, teamId: true }, take: 500 } } },
      _count: { select: { members: true, projects: true } },
    },
  });
  const manageableWorkspaceIds = new Set(teams.filter((team) => team.workspace.members.some((member) => member.userId === session.user.id && (member.role === 'OWNER' || member.role === 'ADMIN'))).map((team) => team.workspace.id));
  return <div className="mx-auto max-w-6xl">
    <div className="flex items-center gap-3"><span className="flex size-11 items-center justify-center rounded-2xl bg-coral/15 text-coral"><Users size={20}/></span><div><Badge variant="outline">Across your workspaces</Badge><h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-.04em]">Teams</h1></div></div>
    <p className="mt-2 text-sm text-muted">People grouped around the work they share.</p>
    {teams.length ? <div className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(min(100%,24rem),1fr))] gap-4">{teams.map((team) => {
      const canManage = manageableWorkspaceIds.has(team.workspace.id);
      const workspaceMembers = team.workspace.members;
      const projects = team.workspace.projects;
      return <Card key={team.id} className="flex min-w-0 flex-col p-5 sm:p-6"><div className="flex items-start gap-3"><span aria-hidden="true" className="flex size-11 shrink-0 select-none items-center justify-center rounded-2xl bg-coral/15 font-display text-sm font-extrabold tracking-tight text-coral">{team.name.trim().slice(0, 2).toLocaleUpperCase()}</span><div className="min-w-0 flex-1"><h2 className="truncate font-display text-lg font-bold">{team.name}</h2><p className="mt-1 truncate text-xs text-muted">{team.workspace.name}</p></div><Badge variant="outline" className="shrink-0">{team._count.projects} {team._count.projects === 1 ? 'project' : 'projects'}</Badge></div><div className="mt-5 flex-1"><p className="text-xs font-semibold text-body">{team._count.members} {team._count.members === 1 ? 'member' : 'members'}</p><p className="mt-1 truncate text-xs text-muted">{team.members.slice(0, 5).map(({ user }) => user.name ?? user.email ?? 'Teammate').join(', ') || 'No members yet'}{team._count.members > 5 ? ` + ${team._count.members - 5} more` : ''}</p></div><div className="mt-5 flex flex-wrap items-center gap-3">{canManage ? <TeamEditDialog team={{ id: team.id, name: team.name, workspaceId: team.workspace.id, userIds: team.members.map((member) => member.userId), projectIds: projects.filter((project) => project.teamId === team.id).map((project) => project.id) }} members={workspaceMembers.map((member) => ({ id: member.userId, name: member.user.name ?? member.user.email ?? 'Workspace member' }))} projects={projects.map(({ id, name }) => ({ id, name }))}/> : null}<Link href={`/app/workspaces/${team.workspace.id}`} className="inline-flex min-h-10 items-center gap-1 text-xs font-semibold text-muted hover:text-ink">Manage in workspace <ArrowUpRight size={13}/></Link></div></Card>;
    })}</div> : <Card className="mt-6"><EmptyState title="No teams yet" description="Create a team from a workspace to bring its members together." icon={<Users size={22}/>} action={<Link href="/app/workspaces" className="inline-flex h-10 items-center rounded-full bg-ink px-4 text-sm font-semibold text-white">Open workspaces</Link>}/></Card>}
  </div>;
}
