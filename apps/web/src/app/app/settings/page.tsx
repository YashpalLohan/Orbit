import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowUpRight, Moon, Settings, Sun, UserRound, Users } from 'lucide-react';
import { auth } from '@/auth';
import { prisma } from '@teamflow/db';
import { Avatar, Badge, Card } from '@/components/ui';
import { ThemeToggle } from '@/components/theme-toggle';
import { WorkspaceLeaveControl } from '@/components/workspace-leave-control';
import { SignOutButton } from '@/components/sign-out-button';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');
  const workspaces = await prisma.workspace.findMany({
    where: { members: { some: { userId: session.user.id } } },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, slug: true, members: { where: { userId: session.user.id }, select: { role: true } }, _count: { select: { members: true, projects: true, teams: true } } },
  });
  return <div className="mx-auto max-w-4xl">
    <div className="flex items-center gap-3"><span className="flex size-11 items-center justify-center rounded-2xl bg-cream-dark"><Settings size={20}/></span><div><Badge variant="outline">Your account</Badge><h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-.04em]">Settings</h1></div></div>
    <p className="mt-2 text-sm text-muted">Manage your appearance and workspace access.</p>
    <div className="mt-6 grid gap-4">
      <Card className="p-5 sm:p-6"><div className="flex items-center gap-2"><UserRound size={17} className="text-muted"/><h2 className="font-display text-lg font-bold">Account</h2></div><div className="mt-4 flex flex-wrap items-center gap-3"><Avatar name={session.user.name ?? session.user.email ?? 'Teammate'} {...(session.user.image ? { src: session.user.image } : {})} className="size-11"/><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{session.user.name ?? 'ORBIT member'}</p><p className="truncate text-xs text-muted">{session.user.email}</p></div><SignOutButton /></div><p className="mt-4 text-xs text-muted">Your account profile is managed by the sign-in method connected to ORBIT.</p></Card>
      <Card className="p-5 sm:p-6"><div className="flex items-center gap-2"><Sun size={17} className="text-amber"/><Moon size={16} className="text-muted"/><h2 className="font-display text-lg font-bold">Appearance</h2></div><p className="mt-1 text-xs text-muted">Choose the light or dark workspace theme.</p><div className="mt-4"><ThemeToggle/></div></Card>
      <Card className="p-5 sm:p-6"><div className="flex items-center gap-2"><Users size={17} className="text-coral"/><h2 className="font-display text-lg font-bold">Workspaces</h2></div><p className="mt-1 text-xs text-muted">Manage workspace access and membership.</p><div className="mt-4 space-y-3">{workspaces.map((workspace) => <div key={workspace.id} className="flex flex-col gap-3 rounded-xl border border-line bg-paper p-3 sm:flex-row sm:items-center"><Link href={`/app/workspaces/${workspace.id}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg transition hover:text-ink"><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{workspace.name}</p><p className="mt-0.5 text-xs text-muted">{workspace._count.members} members · {workspace._count.projects} projects · {workspace._count.teams} teams</p></div><Badge variant="outline">{workspace.members[0]?.role.toLowerCase() ?? 'member'}</Badge><ArrowUpRight size={15} className="shrink-0 text-muted"/></Link><WorkspaceLeaveControl workspaceId={workspace.id} role={workspace.members[0]?.role ?? 'MEMBER'} /></div>)}</div>{workspaces.length === 0 ? <Link href="/app/workspaces" className="mt-4 inline-flex h-10 items-center rounded-full bg-ink px-4 text-sm font-semibold text-white">Choose a workspace</Link> : null}</Card>
    </div>
  </div>;
}
