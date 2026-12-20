'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { createPortal } from 'react-dom';
import { io, type Socket } from 'socket.io-client';
import { Check, ChevronDown, Circle, Columns3, FileText, List, Plus, Search, Trash2 } from 'lucide-react';
import { positionBetween, type ClientToServerEvents, type ProjectPresence, type ServerToClientEvents, type Status } from '@teamflow/shared';
import { AvatarStack, Badge, Button, Card, Dialog, DialogContent, DialogDescription, DialogTitle, Input } from '@/components/ui';
import { KanbanBoard } from '@/components/kanban-board';
import { TaskComments } from '@/components/task-comments';
import { TaskAttachments } from '@/components/task-attachments';
import { getRealtimeTicket } from '@/lib/realtime-ticket';

export type { Status } from '@teamflow/shared';
type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type Task = { id: string; title: string; status: Status; priority: Priority; assigneeId: string | null; dueDate: Date | string | null; parentId: string | null; position: string; assignee: { id: string; name: string | null; email: string | null } | null; subtasks: Array<{ id: string; title: string; status: Status; position: string }>; _count: { comments: number } };
type Member = { id: string; name: string | null; email: string | null };
const statuses: Status[] = ['BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];
const CollaborativeDescription = dynamic(() => import('@/components/collaborative-description').then((module) => module.CollaborativeDescription), { ssr: false, loading: () => <div className="mt-3 h-32 animate-pulse rounded-2xl bg-cream-dark"/> });

export function TaskList({ workspaceId, projectId, initialTasks, members, canWrite, userName, userId }: { workspaceId: string; projectId: string; initialTasks: Task[]; members: Member[]; canWrite: boolean; userName: string; userId: string }) {
  const router = useRouter();
  const [tasks, setTasks] = useState(initialTasks);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<'list' | 'board'>('list');
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [subtaskParentId, setSubtaskParentId] = useState<string | null>(null);
  const [searchTarget, setSearchTarget] = useState<HTMLElement | null>(null);
  const [descriptionTaskId, setDescriptionTaskId] = useState<string | null>(null);
  const [connection, setConnection] = useState<'connecting' | 'live' | 'reconnecting'>('connecting');
  const [presence, setPresence] = useState<ProjectPresence | null>(null);
  const [socketVersion, setSocketVersion] = useState(0);
  const socketRef = useRef<Socket<ServerToClientEvents, ClientToServerEvents> | null>(null);
  const filtered = useMemo(() => tasks.filter((task) => (statusFilter === 'ALL' || task.status === statusFilter) && task.title.toLowerCase().includes(query.toLowerCase())), [tasks, statusFilter, query]);

  useEffect(() => setTasks(initialTasks), [initialTasks]);

  useEffect(() => {
    setSearchTarget(document.getElementById('project-task-search'));
  }, []);

  useEffect(() => {
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let renewalTimer: ReturnType<typeof setTimeout> | undefined;
    let retryDelay = 3000;
    let socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;
    function scheduleTicketRenewal() {
      if (renewalTimer) clearTimeout(renewalTimer);
      renewalTimer = setTimeout(() => {
        void getRealtimeTicket().then((token) => {
          if (!cancelled && socket) { socket.auth = { token }; if (!socket.connected) socket.connect(); scheduleTicketRenewal(); }
        }).catch(() => {
          if (!cancelled) renewalTimer = setTimeout(scheduleTicketRenewal, 30_000);
        });
      }, 3.75 * 60_000);
    }
    async function connect() {
      try {
        const token = await getRealtimeTicket();
        if (cancelled) return;
        socket = io(process.env.NEXT_PUBLIC_REALTIME_URL ?? 'http://localhost:4001', { auth: { token }, reconnection: true, reconnectionDelay: 1000, reconnectionDelayMax: 10_000, timeout: 10_000 }) as Socket<ServerToClientEvents, ClientToServerEvents>;
        socketRef.current = socket;
        setSocketVersion((version) => version + 1);
        scheduleTicketRenewal();
        socket.on('connect', () => {
          retryDelay = 3000;
          socket?.emit('project:join', { workspaceId, projectId }, (result) => {
            if (!result.ok) { setConnection('reconnecting'); return; }
            if (result.presence) setPresence(result.presence);
            setConnection('live');
          });
        });
        socket.on('disconnect', (reason) => {
          setConnection('reconnecting');
          setPresence(null);
          if (reason === 'io server disconnect' && !cancelled) socket?.connect();
        });
        socket.on('connect_error', () => {
          // Socket.IO already retries transport failures; the cached ticket is renewed separately.
          setConnection('reconnecting');
        });
        socket.on('presence:changed', (nextPresence) => setPresence(nextPresence));
        socket.on('presence:left', ({ userId }) => setPresence((current) => current ? { ...current, viewers: current.viewers.filter((viewer) => viewer.userId !== userId) } : current));
        socket.on('task:updated', (updated) => setTasks((current) => {
          if (!current.some((task) => task.id === updated.id)) { router.refresh(); return current; }
          return current.map((task) => task.id === updated.id ? { ...task, title: updated.title, status: updated.status, priority: updated.priority, position: updated.position, assigneeId: updated.assigneeId, dueDate: updated.dueDate } : task);
        }));
        socket.on('task:removed', ({ taskId }) => setTasks((current) => current.filter((task) => task.id !== taskId && task.parentId !== taskId)));
      } catch {
        if (!cancelled) { setConnection('reconnecting'); retryTimer = setTimeout(() => { void connect(); }, retryDelay); retryDelay = Math.min(retryDelay * 2, 30_000); }
      }
    }
    void connect();
    return () => { cancelled = true; if (retryTimer) clearTimeout(retryTimer); if (renewalTimer) clearTimeout(renewalTimer); socket?.emit('project:leave', { workspaceId, projectId }); socket?.disconnect(); socketRef.current = null; };
  }, [projectId, router, workspaceId]);

  const updateCommentCount = useCallback((taskId: string, count: number) => setTasks((current) => current.map((task) => task.id === taskId ? { ...task, _count: { comments: count } } : task)), []);

  async function create(event: FormEvent<HTMLFormElement>, parentId?: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const title = String(new FormData(form).get('title') ?? '').trim();
    if (!title) return;
    setBusy(true); setError('');
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/projects/${projectId}/tasks`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, ...(parentId ? { parentId } : {}) }) });
      const result = await response.json() as { task?: Task; error?: { message?: string } };
      if (!response.ok || !result.task) { setError(result.error?.message ?? 'Could not create the task.'); return; }
      form.reset();
      setCreateTaskOpen(false);
      setSubtaskParentId(null);
      const created: Task = { ...result.task, subtasks: result.task.subtasks ?? [], _count: result.task._count ?? { comments: 0 } };
      if (parentId) setTasks((current) => current.map((item) => item.id === parentId ? { ...item, subtasks: [...item.subtasks, { id: created.id, title: created.title, status: created.status, position: created.position }] } : item));
      else setTasks((current) => [...current, created]);
      socketRef.current?.emit('task:sync', { workspaceId, projectId, taskId: created.id });
      router.refresh();
    } catch { setError('Could not create the task.'); }
    finally { setBusy(false); }
  }

  async function update(task: Task, changes: Record<string, unknown>) {
    const previous = tasks;
    setTasks((current) => current.map((item) => item.id === task.id ? { ...item, ...changes } as Task : item));
    setError('');
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/projects/${projectId}/tasks/${task.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(changes) });
      const result = await response.json() as { error?: { message?: string }; notifications?: Array<{ id: string }> };
      if (!response.ok) { setError(result.error?.message ?? 'Could not save the task.'); setTasks(previous); return; }
      for (const notification of result.notifications ?? []) socketRef.current?.emit('notification:sync', { workspaceId, notificationId: notification.id });
      socketRef.current?.emit('task:sync', { workspaceId, projectId, taskId: task.id }, (sync) => {
        if (!sync.ok) setError(sync.message ?? 'The task changed, but live updates could not be sent.');
      });
      router.refresh();
    } catch { setError('Could not save the task.'); setTasks(previous); }
  }

  async function move(task: Task, status: Status, position: string) {
    const previous = tasks;
    setTasks((current) => current.map((item) => item.id === task.id ? { ...item, status, position } : item));
    setError('');
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/projects/${projectId}/tasks/${task.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status, position }) });
      if (!response.ok) { const result = await response.json() as { error?: { message?: string } }; setError(result.error?.message ?? 'Could not move the task.'); setTasks(previous); return; }
      socketRef.current?.emit('task:sync', { workspaceId, projectId, taskId: task.id });
      router.refresh();
    } catch { setError('Could not move the task.'); setTasks(previous); }
  }

  async function remove(task: Task) {
    if (!window.confirm(`Delete “${task.title}” and its subtasks?`)) return;
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/projects/${projectId}/tasks/${task.id}`, { method: 'DELETE' });
      if (!response.ok) { setError('Could not delete the task.'); return; }
      setTasks((current) => current.filter((item) => item.id !== task.id && item.parentId !== task.id));
      socketRef.current?.emit('task:deleted', { workspaceId, projectId, taskId: task.id });
      router.refresh();
    } catch { setError('Could not delete the task.'); }
  }

  return <section className="mt-8">
    {searchTarget ? createPortal(<label className="relative block w-full min-w-0"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"/><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks" aria-label="Search tasks" className="h-10 pl-9 text-xs"/></label>, searchTarget) : null}
    <div className="flex flex-col gap-3 sm:flex-row lg:hidden">
      <label className="relative min-w-0 flex-1"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"/><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks" aria-label="Search tasks" className="pl-10"/></label>
      <label className="relative sm:w-52"><span className="sr-only">Filter tasks by status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-11 w-full appearance-none rounded-xl border border-line bg-paper px-3.5 pr-9 text-sm focus:border-lime focus:outline-none"><option value="ALL">All statuses</option>{statuses.map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}</select><ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"/></label>
    </div>
    <div className="flex items-center justify-between gap-3 lg:mt-0"><label className="relative hidden w-44 shrink-0 lg:block"><span className="sr-only">Filter tasks by status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-10 w-full appearance-none rounded-xl border border-line bg-paper px-3.5 pr-9 text-xs focus:border-lime focus:outline-none"><option value="ALL">All statuses</option>{statuses.map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}</select><ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"/></label>
    {canWrite ? <Dialog open={createTaskOpen} onOpenChange={(nextOpen) => { setCreateTaskOpen(nextOpen); if (nextOpen) setError(''); else setSubtaskParentId(null); }}><Button type="button" onClick={() => { setSubtaskParentId(null); setCreateTaskOpen(true); }}><Plus size={16}/>Add task</Button><DialogContent><DialogTitle>{subtaskParentId ? 'Add a subtask' : 'Add a task'}</DialogTitle><DialogDescription>{subtaskParentId ? 'Break this task into a smaller next step.' : 'Capture a clear next step for this project.'}</DialogDescription><form onSubmit={(event) => void create(event, subtaskParentId ?? undefined)} className="mt-6 space-y-4"><label className="block space-y-2 text-sm font-semibold">{subtaskParentId ? 'Subtask title' : 'Task title'}<Input name="title" placeholder={subtaskParentId ? 'What is the next step?' : 'What needs to get done?'} minLength={2} maxLength={160} required autoFocus aria-label={subtaskParentId ? 'New subtask title' : 'New task title'}/></label>{error ? <p role="alert" className="text-sm text-coral">{error}</p> : null}<Button disabled={busy} className="relative w-full justify-center">{busy ? 'Adding…' : subtaskParentId ? 'Create subtask' : 'Create task'}<span className="absolute right-4 flex size-6 items-center justify-center rounded-full bg-lime text-ink"><Plus size={14}/></span></Button></form></DialogContent></Dialog> : null}</div>
    {error ? <p role="alert" className="mt-3 text-sm text-coral">{error}</p> : null}
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2"><Badge variant={connection === 'live' ? 'lime' : 'amber'}>{connection === 'live' ? 'Live' : connection === 'connecting' ? 'Connecting…' : 'Reconnecting…'}</Badge>{presence?.viewers.length ? <AvatarStack limit={4} people={presence.viewers.map(({ name }) => ({ name }))}/> : <span className="text-xs text-muted">No teammates viewing</span>}</div>
      <div className="flex gap-1 rounded-full border border-line bg-paper p-1"><button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')} className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${view === 'list' ? 'bg-ink text-white dark:bg-lime dark:text-[#172006]' : 'text-muted hover:text-ink'}`}><List size={14}/>List</button><button type="button" aria-pressed={view === 'board'} onClick={() => setView('board')} className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${view === 'board' ? 'bg-ink text-white dark:bg-lime dark:text-[#172006]' : 'text-muted hover:text-ink'}`}><Columns3 size={14}/>Board</button></div>
    </div>
    {view === 'board' ? <KanbanBoard tasks={filtered} canWrite={canWrite} onMove={move}/> : <div className="mt-5 space-y-2">{filtered.filter((task) => !task.parentId).map((task) => <Card key={task.id} className="p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center"><button type="button" disabled={!canWrite} onClick={() => update(task, { status: task.status === 'DONE' ? 'TODO' : 'DONE' })} className="flex min-w-0 flex-1 items-center gap-3 text-left disabled:cursor-default">{task.status === 'DONE' ? <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-lime text-ink"><Check size={13}/></span> : <Circle size={19} className="shrink-0 text-muted"/>}<span className={task.status === 'DONE' ? 'truncate text-sm text-muted line-through' : 'truncate text-sm font-semibold'}>{task.title}</span></button>
        <div className="flex flex-wrap items-center gap-2 pl-8 sm:pl-0"><Badge variant={task.priority === 'URGENT' || task.priority === 'HIGH' ? 'coral' : task.priority === 'MEDIUM' ? 'amber' : 'outline'}>{task.priority}</Badge><select aria-label={`Status for ${task.title}`} disabled={!canWrite} value={task.status} onChange={(event) => update(task, { status: event.target.value })} className="h-8 rounded-full border border-line bg-cream px-2.5 text-xs font-semibold"><option value="BACKLOG">Backlog</option><option value="TODO">To do</option><option value="IN_PROGRESS">In progress</option><option value="IN_REVIEW">In review</option><option value="DONE">Done</option></select><select aria-label={`Priority for ${task.title}`} disabled={!canWrite} value={task.priority} onChange={(event) => update(task, { priority: event.target.value })} className="h-8 max-w-32 rounded-full border border-line bg-cream px-2 text-xs"><option value="LOW">Low priority</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option><option value="URGENT">Urgent</option></select><select aria-label={`Assignee for ${task.title}`} disabled={!canWrite} value={task.assigneeId ?? ''} onChange={(event) => update(task, { assigneeId: event.target.value || null })} className="h-8 max-w-36 rounded-full border border-line bg-cream px-2 text-xs"><option value="">Unassigned</option>{members.map((member) => <option key={member.id} value={member.id}>{member.name ?? member.email}</option>)}</select><input suppressHydrationWarning type="date" aria-label={`Due date for ${task.title}`} disabled={!canWrite} value={task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : ''} onChange={(event) => update(task, { dueDate: event.target.value ? new Date(`${event.target.value}T12:00:00.000Z`).toISOString() : null })} className="h-8 max-w-36 rounded-full border border-line bg-cream px-2 text-xs"/>{canWrite ? <button type="button" onClick={() => remove(task)} aria-label={`Delete ${task.title}`} className="rounded-full p-2 text-muted hover:bg-coral/10 hover:text-coral"><Trash2 size={15}/></button> : null}</div>
      </div>
      <button type="button" onClick={() => setDescriptionTaskId((current) => current === task.id ? null : task.id)} aria-expanded={descriptionTaskId === task.id} className="mt-3 inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-semibold text-muted hover:bg-cream-dark hover:text-ink"><FileText size={13}/>{descriptionTaskId === task.id ? 'Hide description' : 'Description'}</button>
      {descriptionTaskId === task.id ? <CollaborativeDescription key={task.id} taskId={task.id} workspaceId={workspaceId} projectId={projectId} userName={userName} readOnly={!canWrite}/> : null}
      <TaskComments workspaceId={workspaceId} projectId={projectId} taskId={task.id} userId={userId} canWrite={canWrite} count={task._count.comments} socket={socketVersion ? socketRef.current : null} onCount={updateCommentCount}/>
      <TaskAttachments workspaceId={workspaceId} projectId={projectId} taskId={task.id} canWrite={canWrite}/>
      <div className="mt-3 flex flex-col gap-2 border-t border-line/70 pt-3 sm:ml-8">{task.subtasks.map((subtask) => <button key={subtask.id} disabled={!canWrite} type="button" onClick={() => update({ ...task, id: subtask.id, title: subtask.title, status: subtask.status, parentId: task.id, subtasks: [], assignee: null, assigneeId: null, priority: task.priority, dueDate: null, position: subtask.position, _count: { comments: 0 } }, { status: subtask.status === 'DONE' ? 'TODO' : 'DONE' })} className="flex items-center gap-2 text-left text-xs text-body"><span className="flex size-4 items-center justify-center rounded-full border border-line">{subtask.status === 'DONE' ? <Check size={11} className="text-lime-hover"/> : null}</span><span className={subtask.status === 'DONE' ? 'line-through text-muted' : ''}>{subtask.title}</span></button>)}{canWrite ? <Button type="button" size="sm" variant="secondary" className="self-start" onClick={() => { setError(''); setSubtaskParentId(task.id); setCreateTaskOpen(true); }}><Plus size={14}/>Add subtask</Button> : null}</div>
    </Card>)}{filtered.length === 0 ? <Card className="p-8 text-center"><p className="font-semibold">No tasks match that view.</p><p className="mt-1 text-sm text-muted">Try a different search or status.</p></Card> : null}</div>}
  </section>;
}
