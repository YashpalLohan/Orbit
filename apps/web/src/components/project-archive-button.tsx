'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui';

export function ProjectArchiveButton({ workspaceId, projectId, archived }: { workspaceId: string; projectId: string; archived: boolean }) {
  const router = useRouter(); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  async function toggle() { setBusy(true); setError(''); try { const response = await fetch(`/api/workspaces/${workspaceId}/projects/${projectId}`, { method: 'DELETE' }); if (!response.ok) { setError('Could not update the project.'); return; } router.refresh(); } catch { setError('Could not update the project.'); } finally { setBusy(false); } }
  return <div className="text-right"><Button type="button" variant="secondary" size="sm" disabled={busy} onClick={toggle}>{busy ? 'Saving…' : archived ? 'Restore project' : 'Archive project'}</Button>{error ? <p role="alert" className="mt-1 text-xs text-coral">{error}</p> : null}</div>;
}
