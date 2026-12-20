'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, FolderKanban, Home, Inbox, ListTodo, Users } from 'lucide-react';
import { useInboxUnread } from '@/components/inbox-unread-provider';

type WorkspaceOption = { id: string; name: string };

export function WorkspaceNavigation({ workspaces, mobile = false }: { workspaces: WorkspaceOption[]; mobile?: boolean }) {
  const pathname = usePathname();
  const inboxUnread = useInboxUnread();
  const inboxCount = inboxUnread.messages + inboxUnread.notifications;
  const routeWorkspaceId = pathname.match(/^\/app\/workspaces\/([^/]+)/)?.[1];
  const workspaceId = workspaces.find(({ id }) => id === routeWorkspaceId)?.id ?? workspaces[0]?.id;
  const links = [
    { href: '/app/workspaces', label: 'Home', icon: Home },
    { href: '/app/my-tasks', label: 'My Tasks', icon: ListTodo },
    { href: '/app/inbox', label: 'Inbox', icon: Inbox },
    { href: workspaceId ? `/app/workspaces/${workspaceId}/projects` : '/app/workspaces', label: 'Projects', icon: FolderKanban },
    { href: '/app/teams', label: 'Teams', icon: Users },
    { href: workspaceId ? `/app/workspaces/${workspaceId}/analytics` : '/app/workspaces', label: 'Analytics', icon: BarChart3 },
  ];
  function active(label: string) {
    if (label === 'Home') return pathname === '/app' || pathname === '/app/workspaces';
    if (label === 'Projects') return Boolean(workspaceId && pathname.startsWith(`/app/workspaces/${workspaceId}/projects`));
    if (label === 'Analytics') return Boolean(workspaceId && pathname.startsWith(`/app/workspaces/${workspaceId}/analytics`));
    return pathname === links.find((item) => item.label === label)?.href;
  }
  return <nav aria-label={mobile ? 'Mobile navigation' : 'Workspace navigation'} className={mobile ? 'fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-paper/95 px-2 py-2 backdrop-blur lg:hidden' : 'mt-7 space-y-1'}>{(mobile ? links.slice(0, 5) : links).map(({ href, label, icon: Icon }) => { const selected = active(label); const isInbox = label === 'Inbox'; return <Link key={label} href={href} aria-current={selected ? 'page' : undefined} aria-label={isInbox && inboxCount ? `Inbox, ${inboxCount} unread` : label} className={mobile ? `relative flex flex-col items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold ${selected ? 'bg-cream-dark text-ink' : 'text-muted'}` : `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${selected ? 'bg-paper text-ink shadow-sm' : 'text-muted hover:bg-paper/70 hover:text-ink'}`}><span className="relative"><Icon size={mobile ? 18 : 17}/>{mobile && isInbox && inboxCount ? <span aria-hidden="true" className="absolute -right-2 -top-2 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-coral px-1 text-[9px] font-bold text-white">{inboxCount > 9 ? '9+' : inboxCount}</span> : null}</span>{label}{isInbox && inboxCount && !mobile ? <span aria-hidden="true" className="ml-auto rounded-full bg-coral px-1.5 py-0.5 text-[9px] font-bold leading-none text-white">{inboxCount > 9 ? '9+' : inboxCount}</span> : null}</Link>; })}</nav>;
}
