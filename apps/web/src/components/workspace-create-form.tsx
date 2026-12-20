'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Plus } from 'lucide-react';
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle, Input } from '@/components/ui';

export function WorkspaceCreateForm() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [open, setOpen] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = String(new FormData(form).get('name') ?? '');
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/workspaces', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) });
      const data: unknown = await response.json();
      if (!response.ok) {
        setError(readApiMessage(data));
        return;
      }
      const workspaceId = readWorkspaceId(data);
      setOpen(false);
      if (workspaceId) router.push(`/app/workspaces/${workspaceId}`);
      router.refresh();
    } catch {
      setError('We could not create the workspace. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return <Dialog open={open} onOpenChange={(nextOpen) => { setOpen(nextOpen); if (nextOpen) setError(''); }}>
    <Button type="button" onClick={() => setOpen(true)} className="shrink-0"><Plus size={16} /> New workspace</Button>
    <DialogContent>
      <DialogTitle>Create a workspace</DialogTitle>
      <DialogDescription>Give your team a shared place for projects, people, and plans.</DialogDescription>
      <form onSubmit={submit} className="mt-6 flex flex-col gap-3">
        <label className="text-sm font-semibold text-ink" htmlFor="workspace-name">Workspace name</label>
        <Input id="workspace-name" name="name" placeholder="e.g. Northwind Studio" minLength={2} maxLength={80} required autoFocus />
        {error ? <p role="alert" className="text-sm text-coral">{error}</p> : null}
        <Button type="submit" disabled={pending} className="mt-2 w-full">{pending ? 'Creating…' : 'Create workspace'} <span className="flex size-6 items-center justify-center rounded-full bg-lime text-ink"><ArrowRight size={14} /></span></Button>
      </form>
    </DialogContent>
  </Dialog>;
}

function readApiMessage(value: unknown): string {
  if (typeof value !== 'object' || value === null || !('error' in value) || typeof value.error !== 'object' || value.error === null || !('message' in value.error)) return 'Please check the workspace name and try again.';
  return typeof value.error.message === 'string' ? value.error.message : 'Please check the workspace name and try again.';
}

function readWorkspaceId(value: unknown): string | null {
  if (typeof value !== 'object' || value === null || !('workspace' in value) || typeof value.workspace !== 'object' || value.workspace === null || !('id' in value.workspace)) return null;
  return typeof value.workspace.id === 'string' ? value.workspace.id : null;
}
