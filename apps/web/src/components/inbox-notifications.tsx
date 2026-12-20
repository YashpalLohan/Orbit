'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCheck, ArrowUpRight } from 'lucide-react';
import { Badge, Button } from '@/components/ui';

type InboxItem = { id: string; type: string; readAt: string | null; createdAt: string; payload: Record<string, unknown> };

export function InboxNotifications({ initialItems }: { initialItems: InboxItem[] }) {
  const [items, setItems] = useState(initialItems);
  const [busy, setBusy] = useState(false);
  async function markRead(item: InboxItem) {
    if (item.readAt) return;
    const response = await fetch(`/api/notifications/${item.id}`, { method: 'PATCH' });
    if (response.ok) setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, readAt: new Date().toISOString() } : entry));
  }
  async function markAllRead() {
    setBusy(true);
    try {
      const response = await fetch('/api/notifications', { method: 'POST' });
      if (response.ok) setItems((current) => current.map((item) => ({ ...item, readAt: item.readAt ?? new Date().toISOString() })));
    } finally { setBusy(false); }
  }
  return <>
    {items.length ? <div className="mb-3 flex justify-end"><Button size="sm" variant="ghost" disabled={busy || items.every((item) => item.readAt)} onClick={() => void markAllRead()}><CheckCheck size={14}/>{busy ? 'Marking…' : 'Mark all read'}</Button></div> : null}
    <div className="space-y-2">{items.map((item) => {
      const taskId = typeof item.payload.taskId === 'string' ? item.payload.taskId : null;
      const projectId = typeof item.payload.projectId === 'string' ? item.payload.projectId : null;
      const workspaceId = typeof item.payload.workspaceId === 'string' ? item.payload.workspaceId : null;
      const href = taskId && projectId && workspaceId ? `/app/workspaces/${workspaceId}/projects/${projectId}#task-${taskId}` : null;
      const content = String(item.payload.excerpt ?? item.payload.taskTitle ?? 'You have a TeamFlow update.');
      const body = <><div className="flex flex-wrap items-center gap-2"><Badge variant={item.type === 'MENTION' ? 'coral' : item.type === 'DUE_SOON' ? 'amber' : 'lime'}>{item.type.replaceAll('_', ' ')}</Badge><time className="text-xs text-muted">{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.createdAt))}</time>{!item.readAt ? <span className="ml-auto size-2 rounded-full bg-coral" aria-label="Unread"/> : null}</div><p className="mt-2 text-sm text-body">{content}</p></>;
      return <article key={item.id} className={`rounded-2xl border border-line p-4 ${item.readAt ? 'bg-paper' : 'bg-lime/10'}`}>
        <button type="button" onClick={() => void markRead(item)} className="w-full text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime">{body}</button>
        {href ? <Link onClick={() => void markRead(item)} href={href} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-ink">Open task <ArrowUpRight size={13}/></Link> : null}
      </article>;
    })}</div>
  </>;
}
