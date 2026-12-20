import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Settings } from 'lucide-react';
import { auth } from '@/auth';
import { prisma } from '@teamflow/db';
import { Avatar, Badge } from '@/components/ui';
import { CommandPalette } from '@/components/command-palette';
import { InboxUnreadProvider } from '@/components/inbox-unread-provider';
import { NotificationBell } from '@/components/notification-bell';
import { ThemeToggle } from '@/components/theme-toggle';
import { WorkspaceNavigation } from '@/components/workspace-navigation';
import { WorkspaceSwitcher } from '@/components/workspace-switcher';

export const dynamic = 'force-dynamic';

export default async function AuthenticatedLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');
  const userId = session.user.id;
  const [workspaces, initialNotificationCount, initialMessageCount] = await Promise.all([
    prisma.workspace.findMany({ where: { members: { some: { userId } } }, select: { id: true, name: true }, orderBy: { updatedAt: 'desc' }, take: 20 }),
    prisma.notification.count({ where: { userId, readAt: null } }),
    prisma.directMessage.count({ where: { recipientId: userId, readAt: null } }),
  ]);

  return <InboxUnreadProvider initialNotificationCount={initialNotificationCount} initialMessageCount={initialMessageCount}>
    <div className="min-h-screen bg-cream text-ink lg:flex">
      <aside className="hidden w-64 shrink-0 border-r border-line bg-cream-dark/70 p-4 lg:flex lg:flex-col">
        <Link href="/app/workspaces" className="flex items-center gap-2 px-2 py-2 font-display text-lg font-extrabold"><span className="flex size-8 items-center justify-center rounded-xl bg-ink text-white dark:bg-lime dark:text-[#172006]">✓</span>ORBIT</Link>
        <div className="mt-7"><p className="px-2 text-[10px] font-bold uppercase tracking-[.16em] text-muted">Workspace</p><WorkspaceSwitcher workspaces={workspaces}/></div>
        <WorkspaceNavigation workspaces={workspaces}/>
        <div className="mt-auto"><Link href="/app/settings" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-muted hover:bg-paper"><Settings size={17}/>Settings</Link><div className="mt-3 flex items-center gap-3 rounded-2xl border border-line bg-paper p-3"><Avatar name={session.user.name ?? session.user.email ?? 'Teammate'} {...(session.user.image ? { src: session.user.image } : {})} className="size-9"/><div className="min-w-0"><p className="truncate text-xs font-bold">{session.user.name ?? 'Teammate'}</p><p className="truncate text-[10px] text-muted">{session.user.email}</p></div></div></div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between gap-2 border-b border-line bg-cream/90 px-4 backdrop-blur sm:px-7">
          <div className="flex min-w-0 items-center gap-3 lg:hidden"><Link href="/app/workspaces" className="font-display font-extrabold">ORBIT</Link><div className="hidden sm:block"><WorkspaceSwitcher workspaces={workspaces} compact/></div></div>
          <CommandPalette {...(workspaces[0] ? { workspaceId: workspaces[0].id } : {})}/>
          <div id="project-task-search" className="hidden min-w-0 max-w-sm flex-1 lg:block"/>
          <div className="ml-auto flex shrink-0 items-center gap-2"><ThemeToggle/><Badge variant="outline" className="hidden sm:inline-flex">{workspaces.length} workspace{workspaces.length === 1 ? '' : 's'}</Badge><NotificationBell userId={userId}/><Avatar name={session.user.name ?? session.user.email ?? 'Teammate'} {...(session.user.image ? { src: session.user.image } : {})} className="size-8 lg:hidden"/></div>
        </header>
        <main className="mx-auto min-h-[calc(100vh-68px)] max-w-[1440px] p-4 pb-20 sm:p-7">{children}</main>
        <WorkspaceNavigation workspaces={workspaces} mobile/>
      </div>
    </div>
  </InboxUnreadProvider>;
}
