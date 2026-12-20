import { Bell, Inbox } from 'lucide-react';
import { auth } from '@/auth';
import { prisma } from '@teamflow/db';
import { redirect } from 'next/navigation';
import { Badge, Card, EmptyState } from '@/components/ui';
import { InboxNotifications } from '@/components/inbox-notifications';

export const dynamic = 'force-dynamic';

export default async function InboxPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');
  const notifications = await prisma.notification.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: { id: true, type: true, readAt: true, payload: true, createdAt: true },
  });
  const items = notifications.map((item) => ({ ...item, createdAt: item.createdAt.toISOString(), readAt: item.readAt?.toISOString() ?? null, payload: item.payload as Record<string, unknown> }));
  return <div className="mx-auto max-w-4xl">
    <div className="flex items-center gap-3"><span className="flex size-11 items-center justify-center rounded-2xl bg-lime/20"><Inbox size={20}/></span><div><Badge variant="outline">Your updates</Badge><h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-.04em]">Inbox</h1></div></div>
    <p className="mt-2 text-sm text-muted">Mentions, assignments, and other updates from your workspaces.</p>
    <Card className="mt-6 p-3 sm:p-5"><InboxNotifications initialItems={items}/>{items.length === 0 ? <EmptyState title="You’re all caught up" description="New mentions and task updates will show up here." icon={<Bell size={22}/>}/> : null}</Card>
  </div>;
}
