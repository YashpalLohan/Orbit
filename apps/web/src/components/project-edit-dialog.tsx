'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Trash2 } from 'lucide-react';
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle, Input, Select, SelectItem } from '@/components/ui';

type TeamOption = { id: string; name: string };

export function ProjectEditDialog({ workspaceId, project, teams, compact = false }: { workspaceId: string; project: { id: string; name: string; key: string; description: string | null; teamId: string | null }; teams: TeamOption[]; compact?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(project.name);
  const [key, setKey] = useState(project.key);
  const [description, setDescription] = useState(project.description ?? '');
  const [teamId, setTeamId] = useState(project.teamId ?? '__none');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  function reset() { setName(project.name); setKey(project.key); setDescription(project.description ?? ''); setTeamId(project.teamId ?? '__none'); setError(''); }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPending(true); setError('');
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/projects/${project.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, key, description, teamId: teamId === '__none' ? null : teamId }) });
      if (!response.ok) { setError('Could not save project changes. Check that the project key is unique.'); return; }
      setOpen(false); router.refresh();
    } catch { setError('Could not save project changes. Try again.'); }
    finally { setPending(false); }
  }

  async function remove() {
    if (!window.confirm(`Permanently delete “${project.name}” and all of its tasks and comments?`)) return;
    setPending(true); setError('');
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/projects/${project.id}?permanent=1`, { method: 'DELETE' });
      if (!response.ok) { setError('Could not delete this project.'); return; }
      setOpen(false); router.push(`/app/workspaces/${workspaceId}/projects`); router.refresh();
    } catch { setError('Could not delete this project. Try again.'); }
    finally { setPending(false); }
  }

  return <Dialog open={open} onOpenChange={(next) => { if (!pending) { setOpen(next); if (next) reset(); } }}>
    <Button type="button" variant="secondary" size={compact ? 'sm' : 'md'} onClick={() => setOpen(true)} aria-label={`Edit ${project.name}`}><Pencil size={14}/>{compact ? 'Edit' : 'Edit project'}</Button>
    <DialogContent className="max-h-[88vh] overflow-y-auto">
      <DialogTitle>Edit project</DialogTitle>
      <DialogDescription>Update the project details and its workspace team.</DialogDescription>
      <form onSubmit={(event) => void save(event)} className="mt-5 space-y-4">
        <label className="block space-y-2 text-sm font-semibold">Project name<Input value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={80} required /></label>
        <label className="block space-y-2 text-sm font-semibold">Project key<Input value={key} onChange={(event) => setKey(event.target.value.toUpperCase())} minLength={2} maxLength={8} pattern="[A-Za-z0-9]+" required /></label>
        <label className="block space-y-2 text-sm font-semibold">Description<Input value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} placeholder="What are you working on?" /></label>
        <label className="block space-y-2 text-sm font-semibold">Team<Select ariaLabel="Project team" value={teamId} onValueChange={setTeamId}><SelectItem value="__none">No team</SelectItem>{teams.map((team) => <SelectItem key={team.id} value={team.id}>{team.name}</SelectItem>)}</Select></label>
        {error ? <p role="alert" className="text-sm text-coral">{error}</p> : null}
        <div className="flex flex-col-reverse gap-2 sm:flex-row"><Button type="button" variant="danger" disabled={pending} onClick={() => void remove()} className="justify-center"><Trash2 size={14}/>Delete project</Button><Button type="submit" disabled={pending} className="flex-1 justify-center">{pending ? 'Saving…' : 'Save changes'}</Button></div>
      </form>
    </DialogContent>
  </Dialog>;
}
