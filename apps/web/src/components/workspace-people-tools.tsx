'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ChevronDown, Clipboard, Link2, LogOut, Plus, Users } from 'lucide-react';
import type { WorkspaceRole } from '@teamflow/shared';
import { Avatar, Badge, Button, Card, Dialog, DialogContent, DialogDescription, DialogTitle, Input } from '@/components/ui';

type Member = { id: string; name: string | null; email: string | null; image: string | null; role: WorkspaceRole };
type Team = { id: string; key: string; name: string; memberCount: number };

export function WorkspacePeopleTools({ workspaceId, role, members, teams }: { workspaceId: string; role: WorkspaceRole; members: Member[]; teams: Team[] }) {
  const router = useRouter();
  const [inviteUrl, setInviteUrl] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [inviteCopied, setInviteCopied] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [teamOpen, setTeamOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const canManage = role === 'OWNER' || role === 'ADMIN';

  async function createInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setPending(true); setError(''); setMessage(''); setInviteUrl(''); setInviteCopied(false);
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/invites`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: values.get('email') || undefined, role: values.get('role') }) });
      const data: unknown = await response.json();
      if (!response.ok) { setError(apiMessage(data)); return; }
      if (isObject(data) && typeof data.url === 'string') { setInviteUrl(data.url); form.reset(); }
    } catch { setError('Could not create an invite. Try again.'); }
    finally { setPending(false); }
  }

  async function createTeam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setPending(true); setError(''); setMessage('');
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/teams`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: values.get('name'), userIds: values.getAll('userIds') }) });
      const data: unknown = await response.json();
      if (!response.ok) { setError(apiMessage(data)); return; }
      setMessage('Team created.'); form.reset(); router.refresh();
    } catch { setError('Could not create the team. Try again.'); }
    finally { setPending(false); }
  }

  async function updateRole(userId: string, nextRole: WorkspaceRole) {
    setError(''); setMessage('');
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/members/${userId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: nextRole }) });
      const data: unknown = await response.json();
      if (!response.ok) { setError(apiMessage(data)); return; }
      setMessage('Member role updated.'); router.refresh();
    } catch { setError('Could not update the member role. Try again.'); }
  }

  async function copyInvite() {
    try { await navigator.clipboard.writeText(inviteUrl); setInviteCopied(true); }
    catch { setInviteCopied(false); setMessage('Clipboard access was blocked. Select the invite link to copy it.'); }
  }

  async function leaveWorkspace() {
    setPending(true); setError('');
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/leave`, { method: 'DELETE' });
      const data: unknown = await response.json();
      if (!response.ok) { setError(apiMessage(data)); setConfirmLeave(false); return; }
      router.push('/app/workspaces');
      router.refresh();
    } catch { setError('Could not leave this workspace. Try again.'); }
    finally { setPending(false); }
  }

  return <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_1fr]"><Card className="border-transparent p-5 sm:p-6"><div className="flex items-start justify-between gap-3"><div><h2 className="font-display text-xl font-bold">People</h2><p className="mt-1 text-xs text-muted">Invite teammates and keep roles clear.</p></div><Badge variant="outline"><Users size={12} />{members.length}</Badge></div><div className="mt-5 divide-y divide-line">{members.slice(0, 5).map((member) => <div key={member.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"><Avatar name={member.name ?? member.email ?? 'Teammate'} {...(member.image ? { src: member.image } : {})} /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{member.name ?? 'Team member'}</p><p className="truncate text-xs text-muted">{member.email}</p></div>{member.role === 'OWNER' || !canManage ? <Badge variant={member.role === 'OWNER' ? 'lime' : 'outline'}>{member.role.toLowerCase()}</Badge> : <select aria-label={`Role for ${member.name ?? member.email ?? 'member'}`} value={member.role} onChange={(event) => void updateRole(member.id, event.target.value as WorkspaceRole)} className="h-9 rounded-xl border border-line bg-paper px-2 text-xs font-semibold capitalize text-body"><option value="ADMIN" disabled={role !== 'OWNER'}>admin</option><option value="MEMBER">member</option><option value="VIEWER">viewer</option></select>}</div>)}</div>{members.length > 5 ? <p className="mt-3 border-t border-line pt-3 text-xs font-medium text-muted">Showing 5 of {members.length} people</p> : null}</Card>

    <div className="space-y-5"><Card className="border-transparent p-5 sm:p-6"><button type="button" aria-expanded={inviteOpen} onClick={() => setInviteOpen((open) => !open)} className="flex w-full items-center justify-between gap-3 text-left"><span><span className="block font-display text-xl font-bold">Invite a teammate</span><span className="mt-1 block text-xs text-muted">Create a single-use link that expires in seven days.</span></span><ChevronDown size={18} className={`shrink-0 text-muted transition-transform ${inviteOpen ? 'rotate-180' : ''}`} /></button>{inviteOpen ? <div className="mt-4">{canManage ? <form onSubmit={createInvite} className="space-y-3"><label className="block space-y-2 text-xs font-semibold">Email (optional)<Input name="email" type="email" placeholder="teammate@company.com" maxLength={254} /></label><label className="block space-y-2 text-xs font-semibold">Workspace role<select name="role" defaultValue="MEMBER" className="h-11 w-full rounded-xl border border-line bg-paper px-3.5 text-sm text-ink"><option value="MEMBER">Member</option><option value="VIEWER">Viewer</option>{role === 'OWNER' ? <option value="ADMIN">Admin</option> : null}</select></label><Button type="submit" disabled={pending} className="w-full">{pending ? 'Creating link…' : 'Create invite link'} <Link2 size={15} /></Button></form> : <p className="rounded-xl bg-cream-dark p-3 text-sm text-muted">Ask a workspace admin to invite teammates.</p>}{inviteUrl ? <div className="mt-3 rounded-xl bg-lime/15 p-3"><p className="text-xs font-semibold text-body">Ready to share</p><div className="mt-2 flex gap-2"><Input aria-label="Invite link" readOnly value={inviteUrl} className="h-9 min-w-0 text-xs" /><Button type="button" variant={inviteCopied ? 'lime' : 'secondary'} size="sm" onClick={() => void copyInvite()} aria-live="polite">{inviteCopied ? <Check size={14} /> : <Clipboard size={14} />}{inviteCopied ? 'Copied' : 'Copy'}</Button></div></div> : null}</div> : null}</Card>

    <Card className="border-transparent p-5 sm:p-6"><button type="button" aria-expanded={teamOpen} onClick={() => setTeamOpen((open) => !open)} className="flex w-full items-start justify-between gap-3 text-left"><span><span className="block font-display text-xl font-bold">Teams</span><span className="mt-1 block text-xs text-muted">Group people around the work they share.</span></span><span className="flex items-center gap-2"><Badge variant="outline">{teams.length}</Badge><ChevronDown size={18} className={`text-muted transition-transform ${teamOpen ? 'rotate-180' : ''}`} /></span></button>{teamOpen ? <><div className="mt-4 space-y-2">{teams.map((team) => <div key={team.id} className="flex items-center gap-3 rounded-xl bg-cream p-3"><span className="flex size-9 items-center justify-center rounded-xl bg-coral/15 text-[10px] font-extrabold text-coral">{team.key}</span><p className="flex-1 text-sm font-semibold">{team.name}</p><span className="text-xs text-muted">{team.memberCount} people</span></div>)}</div>{canManage ? <form onSubmit={createTeam} className="mt-4 space-y-3"><label className="block space-y-2 text-xs font-semibold">Team name<Input name="name" placeholder="Design crew" minLength={2} maxLength={60} required /></label><fieldset><legend className="mb-2 text-xs font-semibold">Add workspace members</legend><div className="max-h-32 space-y-2 overflow-y-auto rounded-xl border border-line bg-paper p-3">{members.map((member) => <label key={member.id} className="flex items-center gap-2 text-xs text-body"><input suppressHydrationWarning type="checkbox" name="userIds" value={member.id} className="accent-[#a4d61f]" />{member.name ?? member.email ?? 'Team member'}</label>)}</div></fieldset><Button type="submit" variant="secondary" size="sm" disabled={pending} className="w-full"><Plus size={14} />Create team</Button></form> : null}</> : null}</Card></div>

    <Card className="border-transparent p-5 sm:p-6 lg:col-span-2"><button type="button" aria-expanded={leaveOpen} onClick={() => setLeaveOpen((open) => !open)} className="flex w-full items-center justify-between gap-3 text-left"><span><span className="block font-display text-lg font-bold">Workspace options</span><span className="mt-1 block text-xs text-muted">Membership and workspace actions.</span></span><ChevronDown size={18} className={`text-muted transition-transform ${leaveOpen ? 'rotate-180' : ''}`} /></button>{leaveOpen ? <div className="mt-4 flex flex-col items-start justify-between gap-4 border-t border-line pt-4 sm:flex-row sm:items-center"><div><h3 className="text-sm font-semibold">Leave workspace</h3><p className="mt-1 max-w-xl text-xs text-muted">Leaving removes your access, team memberships, and task assignments in this workspace.</p></div>{role === 'OWNER' ? <p className="rounded-xl bg-cream-dark px-3 py-2 text-xs font-medium text-muted">Transfer workspace ownership before leaving.</p> : <Button type="button" variant="danger" onClick={() => setConfirmLeave(true)}><LogOut size={15} />Leave workspace</Button>}</div> : null}</Card>

    <Dialog open={confirmLeave} onOpenChange={(open) => { if (!pending) setConfirmLeave(open); }}><DialogContent><DialogTitle>Leave this workspace?</DialogTitle><DialogDescription>You’ll lose access to its projects and teams, and your tasks will become unassigned. You’ll need a new invite to rejoin.</DialogDescription><div className="mt-5 flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setConfirmLeave(false)} disabled={pending}>Stay</Button><Button type="button" variant="danger" onClick={() => void leaveWorkspace()} disabled={pending}>{pending ? 'Leaving…' : 'Leave workspace'}</Button></div></DialogContent></Dialog>
    {error ? <p role="alert" className="lg:col-span-2 rounded-xl bg-coral/10 px-4 py-3 text-sm font-medium text-[#b43f29]">{error}</p> : null}{message ? <p role="status" className="lg:col-span-2 flex items-center gap-2 rounded-xl bg-lime/15 px-4 py-3 text-sm font-semibold text-body"><Check size={15} className="text-lime-hover" />{message}</p> : null}
  </div>;
}

function isObject(value: unknown): value is Record<string, unknown> { return typeof value === 'object' && value !== null; }
function apiMessage(value: unknown): string {
  if (!isObject(value) || !isObject(value.error) || typeof value.error.message !== 'string') return 'Something went wrong. Please try again.';
  return value.error.message;
}
