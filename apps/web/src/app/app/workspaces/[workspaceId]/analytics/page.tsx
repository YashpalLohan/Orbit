import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, ChartNoAxesCombined } from 'lucide-react';
import { auth } from '@/auth';
import { prisma } from '@teamflow/db';
import { Badge, Card } from '@/components/ui';
import { AnalyticsDashboard } from '@/components/analytics-dashboard';

export const dynamic = 'force-dynamic';
export default async function WorkspaceAnalyticsPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params; const session = await auth(); if (!session?.user?.id) redirect('/login');
  const workspace = await prisma.workspace.findFirst({ where: { id: workspaceId, members: { some: { userId: session.user.id } } }, select: { id: true, name: true } });
  if (!workspace) redirect('/app/workspaces');
  return <div className="mx-auto max-w-6xl"><Link href={`/app/workspaces/${workspace.id}`} className="inline-flex items-center gap-2 text-xs font-semibold text-muted hover:text-ink"><ArrowLeft size={14}/>Workspace</Link><div className="mt-5 flex items-center gap-3"><span className="flex size-11 items-center justify-center rounded-2xl bg-lime/25"><ChartNoAxesCombined size={19}/></span><div><Badge variant="outline">Workspace analytics</Badge><h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-.04em]">{workspace.name}</h1></div></div><AnalyticsDashboard workspaceId={workspace.id}/><section className="mt-6"><Card className="flex flex-wrap items-center justify-between gap-3 p-4"><div><h2 className="font-display font-bold">Explore a project</h2><p className="mt-1 text-xs text-muted">See completion, workflow, and workload for one project.</p></div><Link href={`/app/workspaces/${workspace.id}/projects`} className="rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white">Browse projects</Link></Card></section></div>;
}
