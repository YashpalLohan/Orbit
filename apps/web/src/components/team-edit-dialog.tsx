'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Trash2 } from 'lucide-react';
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle, Input } from '@/components/ui';

type Option = { id: string; name: string };
type TeamEdit = { id: string; name: string; workspaceId: string; userIds: string[]; projectIds: string[] };

export function TeamEditDialog({ team, members, projects }: { team: TeamEdit; members: Option[]; projects: Option[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(team.name);
  const [userIds, setUserIds] = useState(team.userIds);
  const [projectIds, setProjectIds] = useState(team.projectIds);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  function toggle(values: string[], id: string, update: (next: string[]) => void) {
    update(values.includes(id) ? values.filter((value) => value !== id) : [...values, id]);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true); setError('');
    try {
      const response = await fetch(`/api/workspaces/${team.workspaceId}/teams/${team.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, userIds, projectIds }),
      });
      const data: unknown = await response.json();
      if (!response.ok) {
        const message = typeof data === 'object' && data !== null && 'error' in data && typeof data.error === 'object' && data.error !== null && 'message' in data.error && typeof data.error.message === 'string' ? data.error.message : 'Could not update this team.';
        setError(message); return;
      }
      setOpen(false); router.refresh();
    } catch { setError('Could not update this team. Try again.'); }
    finally { setPending(false); }
  }

  async function remove() {
    if (!window.confirm(`Delete “${team.name}”? Projects will remain but become unassigned.`)) return;
    setPending(true); setError('');
    try {
      const response = await fetch(`/api/workspaces/${team.workspaceId}/teams/${team.id}`, { method: 'DELETE' });
      if (!response.ok) { setError('Could not delete this team.'); return; }
      setOpen(false); router.refresh();
    } catch { setError('Could not delete this team. Try again.'); }
    finally { setPending(false); }
  }

  return <Dialog open={open} onOpenChange={(next) => { if (!pending) { setOpen(next); if (next) { setName(team.name); setUserIds(team.userIds); setProjectIds(team.projectIds); setError(''); } } }}>
    <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(true)} aria-label={`Edit ${team.name}`}><Pencil size={14}/>Edit team</Button>
    <DialogContent className="max-h-[88vh] overflow-y-auto">
      <DialogTitle>Edit team</DialogTitle>
      <DialogDescription>Update the team name, members, and assigned projects.</DialogDescription>
      <form onSubmit={(event) => void save(event)} className="mt-5 space-y-5">
        <label className="block space-y-2 text-sm font-semibold">Team name<Input value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={60} required /></label>
        <fieldset className="space-y-2"><legend className="mb-2 text-sm font-semibold">Members</legend>{members.length ? <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-line p-2">{members.map((member) => <label key={member.id} className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-cream-dark"><input type="checkbox" checked={userIds.includes(member.id)} onChange={() => toggle(userIds, member.id, setUserIds)} className="size-4 accent-lime"/><span>{member.name}</span></label>)}</div> : <p className="text-sm text-muted">No workspace members available.</p>}</fieldset>
        <fieldset className="space-y-2"><legend className="mb-2 text-sm font-semibold">Assigned projects</legend>{projects.length ? <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-line p-2">{projects.map((project) => <label key={project.id} className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-cream-dark"><input type="checkbox" checked={projectIds.includes(project.id)} onChange={() => toggle(projectIds, project.id, setProjectIds)} className="size-4 accent-lime"/><span>{project.name}</span></label>)}</div> : <p className="text-sm text-muted">No projects in this workspace yet.</p>}</fieldset>
        {error ? <p role="alert" className="text-sm text-coral">{error}</p> : null}
        <div className="flex flex-col-reverse gap-2 sm:flex-row"><Button type="button" variant="danger" disabled={pending} onClick={() => void remove()} className="justify-center"><Trash2 size={14}/>Delete team</Button><Button type="submit" disabled={pending} className="flex-1 justify-center">{pending ? 'Saving…' : 'Save changes'}</Button></div>
      </form>
    </DialogContent>
  </Dialog>;
}
