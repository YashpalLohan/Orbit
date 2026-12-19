'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { Button, Input } from '@/components/ui';

export function ProjectCreateForm({ workspaceId }: { workspaceId: string }) {
  const router = useRouter(); const [pending, setPending] = useState(false); const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); setPending(true); setError('');
    try { const response = await fetch(`/api/workspaces/${workspaceId}/projects`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: data.get('name'), description: data.get('description') }) }); const result: unknown = await response.json(); if (!response.ok) { setError(readMessage(result)); return; } form.reset(); router.refresh(); }
    catch { setError('Project could not be created. Try again.'); } finally { setPending(false); }
  }
  return <form onSubmit={submit} className="grid gap-2 sm:grid-cols-[1fr_1.3fr_auto]"><Input name="name" placeholder="Project name" minLength={2} maxLength={80} required aria-label="Project name"/><Input name="description" placeholder="What are you working on?" maxLength={2000} aria-label="Project description"/><Button disabled={pending}><Plus size={16}/>{pending ? 'Creating…' : 'New project'}</Button>{error ? <p role="alert" className="text-sm text-coral sm:col-span-3">{error}</p> : null}</form>;
}
function readMessage(value: unknown): string { if (typeof value === 'object' && value !== null && 'error' in value && typeof value.error === 'object' && value.error !== null && 'message' in value.error && typeof value.error.message === 'string') return value.error.message; return 'Please check the project details.'; }
