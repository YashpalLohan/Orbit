'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, RealtimeDirectMessage, RealtimeNotification, ServerToClientEvents } from '@teamflow/shared';
import { Badge } from '@/components/ui';
import { useInboxUnread } from '@/components/inbox-unread-provider';
import { getRealtimeTicket } from '@/lib/realtime-ticket';

type Notice = RealtimeNotification & { readAt: string | null };

export function NotificationBell({ userId }: { userId: string }) {
  const { changeMessages, changeNotifications } = useInboxUnread();
  const [items, setItems] = useState<Notice[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const itemsRef = useRef<Notice[]>([]);
  const updateItems = useCallback((update: (current: Notice[]) => Notice[]) => {
    itemsRef.current = update(itemsRef.current);
    setItems(itemsRef.current);
  }, []);
  const socketRef = useRef<Socket<ServerToClientEvents, ClientToServerEvents> | null>(null);
  const noticeIds = useRef(new Set<string>());
  const messageIds = useRef(new Set<string>());

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let renewalTimer: ReturnType<typeof setTimeout> | undefined;
    let retryDelay = 5000;
    async function load() {
      try {
        const response = await fetch('/api/notifications');
        if (!response.ok) return;
        const data = await response.json() as { notifications: Notice[]; unreadCount: number };
        if (!cancelled) {
          data.notifications.forEach((item) => noticeIds.current.add(item.id));
          itemsRef.current = data.notifications;
          setItems(data.notifications);
          setUnread(data.unreadCount);
        }
      } catch { /* The header remains usable when notifications are unavailable. */ }
    }
    function scheduleTicketRenewal() {
      if (renewalTimer) clearTimeout(renewalTimer);
      renewalTimer = setTimeout(() => {
        void getRealtimeTicket().then((token) => {
          const socket = socketRef.current;
          if (!cancelled && socket) { socket.auth = { token }; if (!socket.connected) socket.connect(); scheduleTicketRenewal(); }
        }).catch(() => { if (!cancelled) renewalTimer = setTimeout(scheduleTicketRenewal, 30_000); });
      }, 3.75 * 60_000);
    }
    async function connect() {
      try {
        const token = await getRealtimeTicket();
        if (cancelled) return;
        const socket = io(process.env.NEXT_PUBLIC_REALTIME_URL ?? 'http://localhost:4001', { auth: { token }, reconnection: true, reconnectionDelay: 1000, reconnectionDelayMax: 10_000 });
        socketRef.current = socket;
        socket.on('connect', () => { retryDelay = 5000; socket.emit('notifications:join'); });
        socket.on('disconnect', (reason) => { if (reason === 'io server disconnect' && !cancelled) socket.connect(); });
        socket.on('notification:new', (notification) => {
          if (noticeIds.current.has(notification.id)) return;
          noticeIds.current.add(notification.id);
          const notice: Notice = { ...notification, readAt: null };
          updateItems((current) => [notice, ...current].slice(0, 30));
          setUnread((count) => count + 1);
          changeNotifications(1);
          window.dispatchEvent(new CustomEvent('orbit:notification-created', { detail: notice }));
        });
        socket.on('direct-message:new', (message: RealtimeDirectMessage) => {
          if (message.recipientId !== userId || message.readAt || messageIds.current.has(message.id)) return;
          messageIds.current.add(message.id);
          changeMessages(1);
        });
        socket.on('notification:read', ({ notificationId, readAt }) => {
          const decremented = itemsRef.current.some((item) => item.id === notificationId && !item.readAt);
          updateItems((current) => current.map((item) => item.id === notificationId ? { ...item, readAt } : item));
          if (decremented) { setUnread((count) => Math.max(0, count - 1)); changeNotifications(-1); }
          window.dispatchEvent(new CustomEvent('orbit:notification-read', { detail: { id: notificationId, readAt, source: 'realtime' } }));
        });
        socket.on('notifications:read-all', ({ readAt, updatedCount }) => {
          updateItems((current) => current.map((item) => ({ ...item, readAt: item.readAt ?? readAt })));
          setUnread((count) => Math.max(0, count - updatedCount));
          changeNotifications(-updatedCount);
          window.dispatchEvent(new CustomEvent('orbit:notifications-read-all', { detail: { readAt, source: 'realtime' } }));
        });
        socket.on('direct-messages:read', ({ messageIds }) => changeMessages(-messageIds.length));
        socket.on('connect_error', () => { /* Socket.IO handles transport retries. */ });
        scheduleTicketRenewal();
      } catch {
        if (!cancelled) { timer = setTimeout(() => void connect(), retryDelay); retryDelay = Math.min(retryDelay * 2, 60_000); }
      }
    }
    function onLocalRead(event: Event) {
      const { id, readAt, source } = (event as CustomEvent<{ id: string; readAt: string; source?: string }>).detail;
      if (source === 'bell' || source === 'realtime') return;
      const decremented = itemsRef.current.some((item) => item.id === id && !item.readAt);
      updateItems((current) => current.map((item) => item.id === id ? { ...item, readAt } : item));
      if (decremented) { setUnread((count) => Math.max(0, count - 1)); changeNotifications(-1); }
      socketRef.current?.emit('notification:read', { notificationId: id });
    }
    function onLocalReadAll(event: Event) {
      const { readAt, updatedCount, source } = (event as CustomEvent<{ readAt: string; updatedCount: number; source?: string }>).detail;
      if (source === 'bell' || source === 'realtime') return;
      updateItems((current) => current.map((item) => ({ ...item, readAt: item.readAt ?? readAt })));
      if (updatedCount) { setUnread((count) => Math.max(0, count - updatedCount)); changeNotifications(-updatedCount); }
      socketRef.current?.emit('notifications:read-all', { updatedCount });
    }
    function onMessagesRead(event: Event) {
      const { messageIds } = (event as CustomEvent<{ messageIds: string[] }>).detail;
      if (!messageIds.length) return;
      changeMessages(-messageIds.length);
      socketRef.current?.emit('direct-messages:read', { messageIds });
    }
    void load();
    void connect();
    window.addEventListener('orbit:notification-read', onLocalRead);
    window.addEventListener('orbit:notifications-read-all', onLocalReadAll);
    window.addEventListener('orbit:messages-read', onMessagesRead);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      if (renewalTimer) clearTimeout(renewalTimer);
      socketRef.current?.disconnect();
      socketRef.current = null;
      window.removeEventListener('orbit:notification-read', onLocalRead);
      window.removeEventListener('orbit:notifications-read-all', onLocalReadAll);
      window.removeEventListener('orbit:messages-read', onMessagesRead);
    };
  }, [changeMessages, changeNotifications, updateItems, userId]);

  async function markRead(notice: Notice) {
    if (notice.readAt) return;
    const response = await fetch(`/api/notifications/${notice.id}`, { method: 'PATCH' });
    if (!response.ok) return;
    const readAt = new Date().toISOString();
    updateItems((current) => current.map((item) => item.id === notice.id ? { ...item, readAt } : item));
    setUnread((count) => Math.max(0, count - 1));
    changeNotifications(-1);
    window.dispatchEvent(new CustomEvent('orbit:notification-read', { detail: { id: notice.id, readAt, source: 'bell' } }));
    socketRef.current?.emit('notification:read', { notificationId: notice.id });
  }

  async function markAll() {
    const response = await fetch('/api/notifications', { method: 'POST' });
    if (!response.ok) return;
    const { updated } = await response.json() as { updated: number };
    const readAt = new Date().toISOString();
    updateItems((current) => current.map((item) => ({ ...item, readAt: item.readAt ?? readAt })));
    setUnread(0);
    changeNotifications(-updated);
    window.dispatchEvent(new CustomEvent('orbit:notifications-read-all', { detail: { readAt, updatedCount: updated, source: 'bell' } }));
    socketRef.current?.emit('notifications:read-all', { updatedCount: updated });
  }

  return <div className="relative"><button type="button" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} aria-expanded={open} onClick={() => setOpen((value) => !value)} className="relative rounded-full p-2.5 text-body hover:bg-cream-dark"><Bell size={18}/>{unread ? <span className="absolute -right-1 -top-1 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-coral px-1 text-[9px] font-bold text-white">{unread > 9 ? '9+' : unread}</span> : null}</button>{open ? <section aria-label="Notifications" className="absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-line bg-paper p-3 shadow-soft"><div className="flex items-center justify-between px-1"><h2 className="text-sm font-bold">Notifications</h2><button type="button" onClick={() => void markAll()} className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-ink"><CheckCheck size={13}/>Mark all read</button></div><div className="mt-2 max-h-80 space-y-1 overflow-auto">{items.map((item) => <button key={item.id} type="button" onClick={() => void markRead(item)} className={`block w-full rounded-xl p-3 text-left ${item.readAt ? 'hover:bg-cream' : 'bg-lime/10 hover:bg-lime/20'}`}><div className="flex items-center gap-2"><Badge variant={item.type === 'MENTION' ? 'coral' : item.type === 'DUE_SOON' ? 'amber' : 'lime'}>{item.type.replace('_', ' ')}</Badge><time className="text-[10px] text-muted">{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(item.createdAt))}</time></div><p className="mt-1 text-xs text-body">{String(item.payload.excerpt ?? item.payload.taskTitle ?? 'You have an ORBIT update.')}</p></button>)}{items.length === 0 ? <p className="p-4 text-center text-xs text-muted">You’re all caught up.</p> : null}</div></section> : null}</div>;
}
