'use client';

import { usePathname } from 'next/navigation';
import { useRef } from 'react';
import Link from 'next/link';
import { ChevronDown, FolderKanban } from 'lucide-react';

type WorkspaceOption = { id: string; name: string };

export function WorkspaceSwitcher({ workspaces, compact = false }: { workspaces: WorkspaceOption[]; compact?: boolean }) {
  const pathname = usePathname();
  const details = useRef<HTMLDetailsElement>(null);
  const pathWorkspaceId = pathname.match(/^\/app\/workspaces\/([^/]+)/)?.[1];
  const current = workspaces.find(({ id }) => id === pathWorkspaceId) ?? workspaces[0];
  return <details ref={details} aria-label="Workspace switcher" className={`group relative ${compact ? '' : 'w-full'}`}>
    <summary aria-label={`Choose workspace, current ${current?.name ?? 'none'}`} className={`flex cursor-pointer list-none items-center justify-between gap-2 rounded-xl bg-cream-dark text-ink text-sm font-semibold shadow-sm outline-none transition hover:bg-paper focus-visible:ring-2 focus-visible:ring-lime [&::-webkit-details-marker]:hidden ${compact ? 'max-w-[35vw] border border-line px-3 py-1.5 text-xs' : 'mt-2 px-3 py-2.5'}`}>
      <span className="truncate">{current?.name ?? 'Choose workspace'}</span><ChevronDown size={14} className="shrink-0 transition group-open:rotate-180"/>
    </summary>
    <nav aria-label="Available workspaces" className="absolute left-0 top-[calc(100%+0.5rem)] z-40 max-h-72 w-full min-w-56 overflow-y-auto rounded-2xl border border-line bg-paper p-2 shadow-soft">
      {workspaces.map((workspace) => <Link key={workspace.id} href={`/app/workspaces/${workspace.id}`} onClick={() => { if (details.current) details.current.open = false; }} className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-body hover:bg-cream-dark"><FolderKanban size={15} className="shrink-0 text-muted"/><span className="truncate">{workspace.name}</span>{workspace.id === current?.id ? <span className="ml-auto text-[10px] text-muted">Current</span> : null}</Link>)}
      <Link href="/app/workspaces" className="mt-1 block rounded-xl border-t border-line px-3 py-2.5 text-xs font-semibold text-muted hover:bg-cream-dark hover:text-ink">All workspaces</Link>
    </nav>
  </details>;
}
