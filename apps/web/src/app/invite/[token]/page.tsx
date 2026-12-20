import Link from 'next/link';
import { createHash } from 'node:crypto';
import { redirect } from 'next/navigation';
import { ArrowRight, Check } from 'lucide-react';
import { auth } from '@/auth';
import { prisma } from '@teamflow/db';
import { Button, Card } from '@/components/ui';
import { Brand } from '@/components/marketing';
import { InviteAcceptForm } from '@/components/invite-accept-form';

export const dynamic = 'force-dynamic';

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{32,128}$/.test(token)) redirect('/login');
  const invite = await prisma.invite.findUnique({
    where: { token: createHash('sha256').update(token).digest('hex') },
    select: { workspace: { select: { name: true } }, expiresAt: true, acceptedAt: true },
  });
  if (!invite || invite.acceptedAt || invite.expiresAt <= new Date()) redirect('/login');
  const session = await auth();
  return <main className="min-h-screen bg-cream px-5 py-8 sm:px-8"><div className="mx-auto max-w-5xl"><Brand /><Card className="mx-auto mt-20 max-w-lg border-transparent p-6 text-center sm:p-9"><span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-lime/25"><Check size={24} /></span><p className="mt-5 text-xs font-bold uppercase tracking-[.14em] text-coral">You’re invited</p><p className="mx-auto mt-4 inline-flex max-w-full rounded-full border border-line bg-cream px-3 py-1.5 text-xs font-semibold text-muted"><span className="mr-1.5 shrink-0">Workspace</span><span data-testid="invite-workspace-name" className="truncate text-ink">{invite.workspace.name}</span></p><h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight">Good work is better together.</h1><p className="mt-3 text-sm leading-6 text-muted">Join your teammate’s workspace and keep the next steps in view.</p>{session?.user?.id ? <InviteAcceptForm token={token} /> : <div className="mt-6 grid gap-3"><Link href={`/login?redirectTo=${encodeURIComponent(`/invite/${token}`)}`}><Button className="w-full">Sign in to accept <ArrowRight size={15} /></Button></Link><Link href={`/signup?redirectTo=${encodeURIComponent(`/invite/${token}`)}`} className="text-sm font-semibold text-muted hover:text-ink">New to TeamFlow? Create an account</Link></div>}<Link href="/" className="mt-6 inline-block text-xs font-semibold text-muted hover:text-ink">Back to TeamFlow</Link></Card></div></main>;
}
