'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle, Input, Select, SelectItem } from '@/components/ui';

export function ProjectCreateForm({ workspaceId, teams }: { workspaceId: string; teams: { id: string; name: string }[] }) {
  const router = useRouter(); const [pending, setPending] = useState(false); const [error, setError] = useState(''); const [open, setOpen] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); setPending(true); setError('');
    try { const selectedTeam = data.get('teamId'); const response = await fetch(`/api/workspaces/${workspaceId}/projects`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: data.get('name'), description: data.get('description'), teamId: selectedTeam && selectedTeam !== '__none' ? selectedTeam : null }) }); const result: unknown = await response.json(); if (!response.ok) { setError(readMessage(result)); return; } form.reset(); setOpen(false); router.refresh(); }
    catch { setError('Project could not be created. Try again.'); } finally { setPending(false); }
  }
  return <Dialog open={open} onOpenChange={(nextOpen) => { setOpen(nextOpen); if (nextOpen) setError(''); }}>
    <Button type="button" onClick={() => setOpen(true)}><Plus size={16}/>New project</Button>
    <DialogContent>
      <DialogTitle>Create a project</DialogTitle>
      <DialogDescription>Give your team a clear place to plan and move this work forward.</DialogDescription>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <label className="block space-y-2 text-sm font-semibold text-ink">Project name<Input name="name" placeholder="e.g. Website refresh" minLength={2} maxLength={80} required autoFocus/></label>
        <label className="block space-y-2 text-sm font-semibold text-ink">Description <Input name="description" placeholder="What are you working on?" maxLength={2000}/></label>
        <label className="block space-y-2 text-sm font-semibold text-ink">Project team<Select name="teamId" defaultValue="__none" ariaLabel="Project team"><SelectItem value="__none">No team</SelectItem>{teams.map((team) => <SelectItem key={team.id} value={team.id}>{team.name}</SelectItem>)}</Select>{teams.length === 0 ? <span className="block text-xs font-normal text-muted">Create a team in this workspace first to assign one.</span> : null}</label>
        {error ? <p role="alert" className="text-sm text-coral">{error}</p> : null}
        <Button disabled={pending} className="w-full">{pending ? 'Creating…' : 'Create project'} <span className="flex size-6 items-center justify-center rounded-full bg-lime text-ink"><Plus size={14}/></span></Button>
      </form>
    </DialogContent>
  </Dialog>;
}
function readMessage(value: unknown): string { if (typeof value === 'object' && value !== null && 'error' in value && typeof value.error === 'object' && value.error !== null && 'message' in value.error && typeof value.error.message === 'string') return value.error.message; return 'Please check the project details.'; }
