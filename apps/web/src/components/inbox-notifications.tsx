'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCheck, ArrowUpRight } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import { countInboxItems, filterInboxItems, updateFilters, type UpdateFilter } from '@/lib/inbox-filters';

type InboxItem = { id: string; type: string; readAt: string | null; createdAt: string; payload: Record<string, unknown> };

export function InboxNotifications({ initialItems }: { initialItems: InboxItem[] }) {
  const [items, setItems] = useState(initialItems);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<UpdateFilter>('ALL');
  const visibleItems = filterInboxItems(items, filter);
  useEffect(() => {
    function onCreated(event: Event) {
      const item = (event as CustomEvent<InboxItem>).detail;
      if (!item?.id) return;
      setItems((current) => current.some((entry) => entry.id === item.id) ? current : [item, ...current]);
    }
    function onRead(event: Event) {
      const { id, readAt } = (event as CustomEvent<{ id: string; readAt: string }>).detail;
      setItems((current) => current.map((item) => item.id === id ? { ...item, readAt } : item));
    }
    function onReadAll(event: Event) {
      const { readAt } = (event as CustomEvent<{ readAt: string }>).detail;
      setItems((current) => current.map((item) => ({ ...item, readAt: item.readAt ?? readAt })));
    }
    window.addEventListener('orbit:notification-created', onCreated);
    window.addEventListener('orbit:notification-read', onRead);
    window.addEventListener('orbit:notifications-read-all', onReadAll);
    return () => {
      window.removeEventListener('orbit:notification-created', onCreated);
      window.removeEventListener('orbit:notification-read', onRead);
      window.removeEventListener('orbit:notifications-read-all', onReadAll);
    };
  }, []);
  async function markRead(item: InboxItem) {
    if (item.readAt) return;
    const response = await fetch(`/api/notifications/${item.id}`, { method: 'PATCH' });
    if (response.ok) {
      const readAt = new Date().toISOString();
      setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, readAt } : entry));
      window.dispatchEvent(new CustomEvent('orbit:notification-read', { detail: { id: item.id, readAt } }));
    }
  }
  async function markAllRead() {
    setBusy(true);
    try {
      const response = await fetch('/api/notifications', { method: 'POST' });
      if (response.ok) {
        const { updated } = await response.json() as { updated: number };
        const readAt = new Date().toISOString();
        setItems((current) => current.map((item) => ({ ...item, readAt: item.readAt ?? readAt })));
        window.dispatchEvent(new CustomEvent('orbit:notifications-read-all', { detail: { readAt, updatedCount: updated } }));
      }
    } finally { setBusy(false); }
  }
  return <>
    {items.length ? <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div role="group" aria-label="Filter updates" className="flex min-w-0 gap-1 overflow-x-auto pb-1">{updateFilters.map((option) => <button key={option.value} type="button" aria-pressed={filter === option.value} onClick={() => setFilter(option.value)} className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold transition ${filter === option.value ? 'bg-ink text-white dark:bg-lime dark:text-[#172006]' : 'text-muted hover:bg-cream-dark hover:text-ink'}`}>{option.label}<span className={`text-[10px] ${filter === option.value ? 'opacity-75' : 'opacity-70'}`}>{countInboxItems(items, option.value)}</span></button>)}</div><Button size="sm" variant="ghost" className="shrink-0 self-start sm:self-auto" disabled={busy || items.every((item) => item.readAt)} onClick={() => void markAllRead()}><CheckCheck size={14}/>{busy ? 'Marking…' : 'Mark all read'}</Button></div> : null}
    {visibleItems.length ? <div className="space-y-2">{visibleItems.map((item) => {
      const taskId = typeof item.payload.taskId === 'string' ? item.payload.taskId : null;
      const projectId = typeof item.payload.projectId === 'string' ? item.payload.projectId : null;
      const workspaceId = typeof item.payload.workspaceId === 'string' ? item.payload.workspaceId : null;
      const href = taskId && projectId && workspaceId ? `/app/workspaces/${workspaceId}/projects/${projectId}#task-${taskId}` : null;
      const content = String(item.payload.excerpt ?? item.payload.taskTitle ?? 'You have a ORBIT update.');
      const body = <><div className="flex flex-wrap items-center gap-2"><Badge variant={item.type === 'MENTION' ? 'coral' : item.type === 'DUE_SOON' ? 'amber' : 'lime'}>{item.type.replaceAll('_', ' ')}</Badge><time className="text-xs text-muted">{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.createdAt))}</time>{!item.readAt ? <span className="ml-auto size-2 rounded-full bg-coral" aria-label="Unread"/> : null}</div><p className="mt-2 text-sm text-body">{content}</p></>;
      return <article key={item.id} className={`rounded-2xl border border-line p-4 ${item.readAt ? 'bg-paper' : 'bg-lime/10'}`}>
        <button type="button" onClick={() => void markRead(item)} className="w-full text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime">{body}</button>
        {href ? <Link onClick={() => void markRead(item)} href={href} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-ink">Open task <ArrowUpRight size={13}/></Link> : null}
      </article>;
    })}</div> : items.length ? <div className="rounded-2xl border border-dashed border-line px-4 py-8 text-center"><p className="text-sm font-semibold">No {updateFilters.find((option) => option.value === filter)?.label.toLowerCase()} updates</p><p className="mt-1 text-xs text-muted">Try another filter to see more from your workspace.</p></div> : null}
  </>;
}
