'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check } from 'lucide-react';
import { Button } from '@/components/ui';

export function InviteAcceptForm({ token }: { token: string }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  async function accept() {
    setPending(true); setError('');
    try {
      const response = await fetch('/api/invites/accept', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) });
      const data: unknown = await response.json();
      if (!response.ok) { setError(readMessage(data)); return; }
      if (typeof data === 'object' && data !== null && 'workspace' in data && typeof data.workspace === 'object' && data.workspace !== null && 'id' in data.workspace && typeof data.workspace.id === 'string') {
        router.push(`/app/workspaces/${data.workspace.id}`);
        router.refresh();
      }
    } catch { setError('Could not accept this invite. Please try again.'); }
    finally { setPending(false); }
  }
  return <div className="mt-6"><Button onClick={() => void accept()} disabled={pending} className="w-full">{pending ? 'Joining…' : 'Accept invite'} {pending ? <Check size={15} /> : <ArrowRight size={15} />}</Button>{error ? <p role="alert" className="mt-3 rounded-xl bg-coral/10 p-3 text-sm text-[#b43f29]">{error}</p> : null}</div>;
}

function readMessage(value: unknown): string {
  if (typeof value === 'object' && value !== null && 'error' in value && typeof value.error === 'object' && value.error !== null && 'message' in value.error && typeof value.error.message === 'string') return value.error.message;
  return 'This invite is no longer available.';
}
