'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { io, type Socket } from 'socket.io-client';
import { MessageCircle, Send } from 'lucide-react';
import type { ClientToServerEvents, RealtimeDirectMessage, ServerToClientEvents } from '@teamflow/shared';
import { Avatar, Badge, Button, Card, EmptyState, Input, Skeleton } from '@/components/ui';
import { getRealtimeTicket } from '@/lib/realtime-ticket';

export type MessageContact = { id: string; name: string; image: string | null; workspaceId: string; workspaceName: string; unreadCount: number };
type DirectMessage = RealtimeDirectMessage;

export function InboxMessaging({ contacts, currentUserId }: { contacts: MessageContact[]; currentUserId: string }) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [unreadCounts, setUnreadCounts] = useState(() => Object.fromEntries(contacts.map((contact) => [keyOf(contact), contact.unreadCount])));
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const activeKeyRef = useRef(activeKey);
  const socketRef = useRef<Socket<ServerToClientEvents, ClientToServerEvents> | null>(null);
  const messagesPaneRef = useRef<HTMLDivElement>(null);
  const activeContact = useMemo(() => contacts.find((contact) => keyOf(contact) === activeKey) ?? null, [activeKey, contacts]);

  useEffect(() => { activeKeyRef.current = activeKey; }, [activeKey]);
  useEffect(() => {
    const pane = messagesPaneRef.current;
    if (pane) pane.scrollTop = pane.scrollHeight;
  }, [activeKey, loading, messages.length]);

  const loadThread = useCallback(async (contact: MessageContact, signal?: AbortSignal) => {
    const query = new URLSearchParams({ workspaceId: contact.workspaceId, participantId: contact.id });
    const response = await fetch(`/api/messages?${query}`, { cache: 'no-store', ...(signal ? { signal } : {}) });
    const data = await response.json() as { messages?: DirectMessage[]; readMessageIds?: string[]; error?: { message?: string } };
    if (!response.ok) throw new Error(data.error?.message ?? 'Could not load this conversation.');
    setMessages(data.messages ?? []);
    setUnreadCounts((current) => ({ ...current, [keyOf(contact)]: 0 }));
    if (data.readMessageIds?.length) window.dispatchEvent(new CustomEvent('orbit:messages-read', { detail: { messageIds: data.readMessageIds } }));
  }, []);

  useEffect(() => {
    if (!activeContact) { setMessages([]); return; }
    const controller = new AbortController();
    setLoading(true); setError('');
    void loadThread(activeContact, controller.signal).catch((reason: unknown) => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Could not load this conversation.');
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [activeContact, loadThread]);

  useEffect(() => {
    if (!activeContact) return;
    let interval: ReturnType<typeof setInterval>;
    const refresh = () => {
      if (document.visibilityState === 'visible') void loadThread(activeContact).catch(() => undefined);
    };
    interval = setInterval(refresh, 5000);
    window.addEventListener('focus', refresh);
    return () => { clearInterval(interval); window.removeEventListener('focus', refresh); };
  }, [activeContact, loadThread]);

  useEffect(() => {
    if (!contacts.length) return;
    let cancelled = false;
    let socket: Socket<ServerToClientEvents, ClientToServerEvents> | undefined;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let retryDelay = 1500;
    async function connect() {
      try {
        const token = await getRealtimeTicket();
        if (cancelled) return;
        socket = io(process.env.NEXT_PUBLIC_REALTIME_URL ?? 'http://localhost:4001', { auth: { token }, reconnection: true, reconnectionDelay: 1000, reconnectionDelayMax: 10000 });
        socketRef.current = socket;
        socket.on('connect', () => { retryDelay = 1500; socket?.emit('notifications:join'); });
        socket.on('direct-message:new', (message) => {
          const contactId = message.senderId === currentUserId ? message.recipientId : message.senderId;
          const contact = contacts.find((entry) => entry.id === contactId && entry.workspaceId === message.workspaceId);
          if (!contact) return;
          const messageKey = keyOf(contact);
          if (activeKeyRef.current === messageKey) {
            if (message.senderId === currentUserId) {
              setMessages((current) => current.some((entry) => entry.id === message.id) ? current : [...current, message]);
            } else {
              void loadThread(contact).catch(() => undefined);
            }
          } else if (message.recipientId === currentUserId) {
            setUnreadCounts((current) => ({ ...current, [messageKey]: (current[messageKey] ?? 0) + 1 }));
          }
        });
      } catch {
        if (!cancelled) { retryTimer = setTimeout(() => void connect(), retryDelay); retryDelay = Math.min(retryDelay * 2, 30_000); }
      }
    }
    void connect();
    return () => { cancelled = true; if (retryTimer) clearTimeout(retryTimer); socket?.disconnect(); socketRef.current = null; };
  }, [contacts, currentUserId, loadThread]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeContact || !draft.trim() || sending) return;
    setSending(true); setError('');
    try {
      const response = await fetch('/api/messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ workspaceId: activeContact.workspaceId, recipientId: activeContact.id, body: draft }) });
      const data = await response.json() as { message?: DirectMessage; error?: { message?: string } };
      if (!response.ok || !data.message) throw new Error(data.error?.message ?? 'Could not send your message.');
      setMessages((current) => [...current, data.message!]);
      setDraft('');
      socketRef.current?.emit('direct-message:sync', { messageId: data.message.id });
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not send your message.'); }
    finally { setSending(false); }
  }

  if (!contacts.length) return <Card className="flex min-h-0 flex-1 items-center justify-center p-4 sm:p-5"><EmptyState title="No teammates to message yet" description="Invite someone to a workspace to start a private conversation." icon={<MessageCircle size={22}/>}/></Card>;

  return <Card className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] overflow-hidden border-transparent p-0 md:grid-cols-[17rem_minmax(0,1fr)] md:grid-rows-1">
    <aside aria-label="Teammates" className="min-h-0 border-b border-line p-2.5 md:overflow-y-auto md:border-b-0 md:border-r md:p-3"><p className="px-2 pb-2 text-[10px] font-bold uppercase tracking-[.14em] text-muted">Workspace teammates</p><div className="flex gap-2 overflow-x-auto md:flex-col md:overflow-visible">{contacts.map((contact) => {
      const contactKey = keyOf(contact);
      return <button key={contactKey} type="button" aria-pressed={activeKey === contactKey} onClick={() => setActiveKey(contactKey)} className={`flex min-w-48 items-center gap-2 rounded-xl px-2.5 py-2 text-left transition md:min-w-0 ${activeKey === contactKey ? 'bg-cream-dark text-ink' : 'text-body hover:bg-cream'}`}><Avatar name={contact.name} {...(contact.image ? { src: contact.image } : {})} className="size-8"/><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">{contact.name}</span><span className="block truncate text-[10px] text-muted">{contact.workspaceName}</span></span>{unreadCounts[contactKey] ? <Badge variant="coral">{unreadCounts[contactKey]}</Badge> : null}</button>;
    })}</div></aside>
    <div className="flex min-h-0 min-w-0 flex-col">{activeContact ? <><header className="flex shrink-0 items-center gap-3 border-b border-line px-4 py-3"><Avatar name={activeContact.name} {...(activeContact.image ? { src: activeContact.image } : {})} className="size-9"/><div className="min-w-0"><h3 className="truncate text-sm font-bold">{activeContact.name}</h3><p className="truncate text-xs text-muted">{activeContact.workspaceName}</p></div><Badge variant="outline" className="ml-auto">Private</Badge></header>
      <div ref={messagesPaneRef} aria-live="polite" aria-label="Conversation messages" className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">{loading ? <div className="space-y-3"><Skeleton className="h-12 w-3/4"/><Skeleton className="ml-auto h-12 w-2/3"/></div> : messages.length ? messages.map((message) => <div key={message.id} className={`flex ${message.senderId === currentUserId ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${message.senderId === currentUserId ? 'rounded-br-md bg-ink text-white dark:bg-lime dark:text-[#172006]' : 'rounded-bl-md bg-cream text-body'}`}><p className="whitespace-pre-wrap break-words">{message.body}</p><time className={`mt-1 block text-right text-[10px] ${message.senderId === currentUserId ? 'text-white/70 dark:text-[#172006]/70' : 'text-muted'}`}>{new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(message.createdAt))}</time></div></div>) : <div className="flex h-full min-h-48 items-center justify-center text-center"><div><span className="mx-auto flex size-10 items-center justify-center rounded-2xl bg-lime/20"><MessageCircle size={18}/></span><p className="mt-2 text-sm font-semibold">Say hello to {activeContact?.name}</p><p className="mt-1 text-xs text-muted">Messages are only visible to workspace members in this conversation.</p></div></div>}</div>
      {error ? <p role="alert" className="px-4 pb-2 text-xs font-medium text-coral">{error}</p> : null}<form onSubmit={(event) => void send(event)} className="flex items-center gap-2 border-t border-line p-3"><Input aria-label="Direct message" placeholder={`Message ${activeContact.name}…`} value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={4000} className="h-10 min-w-0"/><Button type="submit" size="sm" disabled={sending || !draft.trim()} aria-label="Send direct message">{sending ? 'Sending…' : <><Send size={14}/>Send</>}</Button></form></> : <div className="flex min-h-0 flex-1 items-center justify-center p-6 text-center"><div><span className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-lime/20"><MessageCircle size={19}/></span><h3 className="mt-3 text-sm font-semibold">Choose a conversation</h3><p className="mt-1 max-w-xs text-xs text-muted">Select a teammate from the list to open your private messages.</p></div></div>}
    </div>
  </Card>;
}

function keyOf(contact: Pick<MessageContact, 'workspaceId' | 'id'>) { return `${contact.workspaceId}:${contact.id}`; }
