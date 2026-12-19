import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, ChartNoAxesCombined } from 'lucide-react';
import { auth } from '@/auth';
import { prisma } from '@teamflow/db';
import { Badge } from '@/components/ui';
import { AnalyticsDashboard } from '@/components/analytics-dashboard';

export const dynamic = 'force-dynamic';
export default async function ProjectAnalyticsPage({ params }: { params: Promise<{ workspaceId: string; projectId: string }> }) {
  const { workspaceId, projectId } = await params; const session = await auth(); if (!session?.user?.id) redirect('/login');
  const project = await prisma.project.findFirst({ where: { id: projectId, workspaceId, workspace: { members: { some: { userId: session.user.id } } } }, select: { id: true, name: true, workspace: { select: { name: true } } } });
  if (!project) redirect('/app/workspaces');
  return <div className="mx-auto max-w-6xl"><Link href={`/app/workspaces/${workspaceId}/projects/${projectId}`} className="inline-flex items-center gap-2 text-xs font-semibold text-muted hover:text-ink"><ArrowLeft size={14}/>Project overview</Link><div className="mt-5 flex items-center gap-3"><span className="flex size-11 items-center justify-center rounded-2xl bg-coral/15 text-coral"><ChartNoAxesCombined size={19}/></span><div><Badge variant="outline">{project.workspace.name}</Badge><h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-.04em]">{project.name} analytics</h1></div></div><AnalyticsDashboard workspaceId={workspaceId} projectId={project.id}/></div>;
}
