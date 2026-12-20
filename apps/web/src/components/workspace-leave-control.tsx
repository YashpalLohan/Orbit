'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import type { WorkspaceRole } from '@teamflow/shared';
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui';

export function WorkspaceLeaveControl({ workspaceId, role }: { workspaceId: string; role: WorkspaceRole }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function leave() {
    setPending(true);
    setError('');
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/leave`, { method: 'DELETE' });
      const data: unknown = await response.json();
      if (!response.ok) {
        setError(readError(data));
        return;
      }
      router.push('/app/workspaces');
      router.refresh();
    } catch {
      setError('Could not leave this workspace. Try again.');
    } finally {
      setPending(false);
    }
  }

  return <>
    <Button type="button" variant="danger" onClick={() => { setError(''); setOpen(true); }}><LogOut size={15} />Leave workspace</Button>
    <Dialog open={open} onOpenChange={(next) => { if (!pending) setOpen(next); }}>
      <DialogContent>
        <DialogTitle>{role === 'OWNER' ? 'Transfer ownership first' : 'Leave this workspace?'}</DialogTitle>
        <DialogDescription>{role === 'OWNER' ? 'Workspace owners must transfer ownership to another member before leaving.' : 'You’ll lose access to this workspace, its projects and teams, and your tasks will become unassigned. You’ll need a new invite to rejoin.'}</DialogDescription>
        {error ? <p role="alert" className="mt-3 text-sm font-medium text-coral">{error}</p> : null}
        <div className="mt-5 flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setOpen(false)} disabled={pending}>{role === 'OWNER' ? 'Close' : 'Stay'}</Button>{role !== 'OWNER' ? <Button type="button" variant="danger" onClick={() => void leave()} disabled={pending}>{pending ? 'Leaving…' : 'Leave workspace'}</Button> : null}</div>
      </DialogContent>
    </Dialog>
  </>;
}

function readError(value: unknown): string {
  if (typeof value !== 'object' || value === null || !('error' in value)) return 'Something went wrong. Please try again.';
  const error = value.error;
  if (typeof error !== 'object' || error === null || !('message' in error) || typeof error.message !== 'string') return 'Something went wrong. Please try again.';
  return error.message;
}
