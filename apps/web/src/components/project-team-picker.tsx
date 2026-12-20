'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

type TeamOption = { id: string; name: string };

export function ProjectTeamPicker({ workspaceId, projectId, initialTeamId, teams, canEdit }: { workspaceId: string; projectId: string; initialTeamId: string | null; teams: TeamOption[]; canEdit: boolean }) {
  const router = useRouter();
  const [teamId, setTeamId] = useState(initialTeamId ?? '');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function update(nextTeamId: string) {
    const previousTeamId = teamId;
    setTeamId(nextTeamId);
    setPending(true);
    setError('');
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/projects/${projectId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamId: nextTeamId || null }),
      });
      if (!response.ok) {
        const data: unknown = await response.json();
        setTeamId(previousTeamId);
        setError(readMessage(data));
        return;
      }
      router.refresh();
    } catch {
      setTeamId(previousTeamId);
      setError('Could not update the project team. Try again.');
    } finally {
      setPending(false);
    }
  }

  if (!canEdit) return <p className="text-sm font-bold">{teams.find((team) => team.id === teamId)?.name ?? 'No team assigned'}</p>;
  if (!teams.length) return <div><p className="text-sm font-bold">No team assigned</p><p className="text-xs text-muted">Create a workspace team to assign it here.</p></div>;

  return <div className="min-w-0 flex-1"><label htmlFor="project-team" className="sr-only">Project team</label><select id="project-team" value={teamId} disabled={pending} onChange={(event) => void update(event.target.value)} className="h-10 w-full min-w-0 rounded-xl border border-line bg-paper px-3 text-sm font-semibold text-ink focus:border-lime focus:outline-none focus:ring-4 focus:ring-lime/15 disabled:opacity-60"><option value="">No team assigned</option>{teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}</select>{error ? <p role="alert" className="mt-1 text-xs text-coral">{error}</p> : null}</div>;
}

function readMessage(value: unknown) {
  if (typeof value !== 'object' || value === null || !('error' in value)) return 'Could not update the project team.';
  const error = value.error;
  if (typeof error !== 'object' || error === null || !('message' in error) || typeof error.message !== 'string') return 'Could not update the project team.';
  return error.message;
}
