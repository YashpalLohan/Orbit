'use client';

import { useEffect, useMemo, useState } from 'react';
import * as Y from 'yjs';
import { IndexeddbPersistence } from 'y-indexeddb';
import { WebsocketProvider } from 'y-websocket';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Collaboration from '@tiptap/extension-collaboration';
import CollaborationCaret from '@tiptap/extension-collaboration-caret';
import { Bold, Italic, List, ListOrdered } from 'lucide-react';
import { Button } from '@/components/ui';

const cursorColors = ['#A4D61F', '#F2674A', '#F5B82E', '#111111'];
function colorFor(name: string) { return cursorColors[[...name].reduce((sum, character) => sum + character.charCodeAt(0), 0) % cursorColors.length]!; }

export function CollaborativeDescription({ taskId, workspaceId, projectId, userName, readOnly }: { taskId: string; workspaceId: string; projectId: string; userName: string; readOnly: boolean }) {
  const [doc, setDoc] = useState<Y.Doc | null>(null);
  const [provider, setProvider] = useState<WebsocketProvider | null>(null);
  const [status, setStatus] = useState<'connecting' | 'live' | 'reconnecting'>('connecting');
  const [synced, setSynced] = useState(false);
  const user = useMemo(() => ({ name: userName, color: colorFor(userName) }), [userName]);

  useEffect(() => {
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let ticketRequest: Promise<void> | null = null;
    const ydoc = new Y.Doc();
    const localPersistence = new IndexeddbPersistence(`teamflow:description:${taskId}`, ydoc);
    let yProvider: WebsocketProvider | null = null;
    async function ticket() {
      const response = await fetch('/api/realtime-token', { cache: 'no-store' });
      if (!response.ok) throw new Error('Could not refresh collaboration access.');
      const result = await response.json() as { token?: string };
      if (!result.token) throw new Error('Could not refresh collaboration access.');
      return result.token;
    }
    async function renewTicket() {
      if (ticketRequest) return ticketRequest;
      ticketRequest = ticket().then((token) => { if (!cancelled && yProvider) yProvider.params = { ...yProvider.params, token }; }).catch(() => { if (!cancelled) retryTimer = setTimeout(() => { void renewTicket(); }, 3000); }).finally(() => { ticketRequest = null; });
      return ticketRequest;
    }
    async function connect() {
      try {
        await localPersistence.whenSynced;
        const token = await ticket();
        if (cancelled) return;
        const server = (process.env.NEXT_PUBLIC_REALTIME_URL ?? 'http://localhost:4001').replace(/^http/, 'ws').replace(/\/$/, '');
        yProvider = new WebsocketProvider(`${server}/yjs`, taskId, ydoc, { params: { token, workspaceId, projectId }, maxBackoffTime: 10_000 });
        yProvider.on('status', ({ status: nextStatus }) => setStatus(nextStatus === 'connected' ? 'live' : nextStatus === 'connecting' ? 'connecting' : 'reconnecting'));
        yProvider.on('sync', (isSynced) => setSynced(isSynced));
        yProvider.on('connection-close', () => { setStatus('reconnecting'); void renewTicket(); });
        yProvider.on('connection-error', () => setStatus('reconnecting'));
        setDoc(ydoc); setProvider(yProvider);
      } catch {
        if (!cancelled) { setStatus('reconnecting'); retryTimer = setTimeout(() => { void connect(); }, 3000); }
      }
    }
    void connect();
    return () => { cancelled = true; if (retryTimer) clearTimeout(retryTimer); yProvider?.destroy(); void localPersistence.destroy(); ydoc.destroy(); };
  }, [projectId, taskId, workspaceId]);

  const extensions = useMemo(() => doc && provider ? [
    StarterKit.configure({ undoRedo: false }),
    Collaboration.configure({ document: doc, field: 'description' }),
    CollaborationCaret.configure({ provider, user }),
  ] : [], [doc, provider, user]);
  const editor = useEditor({ extensions, editable: !readOnly, immediatelyRender: false, editorProps: { attributes: { class: 'min-h-28 rounded-b-2xl bg-paper px-4 py-3 text-sm leading-6 outline-none [&_p]:my-2 [&_ul]:ml-5 [&_ol]:ml-5 [&_ul]:list-disc [&_ol]:list-decimal' } } }, [extensions, readOnly]);

  if (!editor) return <div className="mt-3 h-32 animate-pulse rounded-2xl bg-cream-dark" aria-label="Loading collaborative description"/>;
  return <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-paper">
    <div className="flex flex-wrap items-center gap-1 border-b border-line bg-cream-dark/60 px-2 py-1.5"><Button type="button" size="sm" variant="ghost" aria-label="Bold" onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={15}/></Button><Button type="button" size="sm" variant="ghost" aria-label="Italic" onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={15}/></Button><Button type="button" size="sm" variant="ghost" aria-label="Bulleted list" onClick={() => editor.chain().focus().toggleBulletList().run()}><List size={15}/></Button><Button type="button" size="sm" variant="ghost" aria-label="Numbered list" onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered size={15}/></Button><span className="ml-auto text-[11px] font-semibold text-muted">{status === 'live' ? synced ? 'Synced live' : 'Connecting…' : status === 'connecting' ? 'Connecting…' : 'Reconnecting…'}</span></div>
    <EditorContent editor={editor}/>
  </div>;
}
