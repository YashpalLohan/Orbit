import { Bell, Inbox, MessageCircle } from 'lucide-react';
import { auth } from '@/auth';
import { prisma } from '@teamflow/db';
import { redirect } from 'next/navigation';
import { Badge, Card, EmptyState, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui';
import { InboxNotifications } from '@/components/inbox-notifications';
import { InboxMessaging, type MessageContact } from '@/components/inbox-messaging';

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
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId: session.user.id },
    include: { workspace: { select: { id: true, name: true, members: { where: { userId: { not: session.user.id } }, include: { user: { select: { id: true, name: true, image: true } } }, orderBy: { joinedAt: 'asc' } } } } },
    orderBy: { joinedAt: 'asc' },
  });
  const unreadGroups = await prisma.directMessage.groupBy({ by: ['workspaceId', 'senderId'], where: { recipientId: session.user.id, readAt: null }, _count: { _all: true } });
  const unreadByConversation = new Map(unreadGroups.map((group) => [`${group.workspaceId}:${group.senderId}`, group._count._all]));
  const contacts: MessageContact[] = memberships.flatMap(({ workspace }) => workspace.members.map(({ user }) => ({ id: user.id, name: user.name ?? 'Teammate', image: user.image, workspaceId: workspace.id, workspaceName: workspace.name, unreadCount: unreadByConversation.get(`${workspace.id}:${user.id}`) ?? 0 })));
  const unreadUpdates = items.filter((item) => !item.readAt).length;
  const unreadMessages = contacts.reduce((total, contact) => total + contact.unreadCount, 0);
  return <div className="mx-auto flex h-[calc(100dvh-10rem)] min-h-[26rem] w-full flex-col sm:h-[calc(100dvh-9rem)] sm:min-h-[30rem]">
    <div className="flex shrink-0 items-center gap-3"><span className="flex size-9 items-center justify-center rounded-xl bg-lime/20"><Inbox size={17}/></span><div><Badge variant="outline">Your workspace</Badge><h1 className="mt-1 font-display text-2xl font-extrabold tracking-[-.04em] sm:text-3xl">Inbox</h1></div></div>
    <p className="mt-1 shrink-0 text-sm text-muted">Private conversations and important work updates, all together.</p>
    <Tabs defaultValue="messages" className="flex min-h-0 flex-1 flex-col">
      <TabsList className="mt-4 shrink-0 self-start"><TabsTrigger value="messages"><MessageCircle size={14}/>Messages{unreadMessages ? <span className="ml-1 rounded-full bg-coral px-1.5 py-0.5 text-[10px] text-white">{unreadMessages}</span> : null}</TabsTrigger><TabsTrigger value="updates"><Bell size={14}/>Updates{unreadUpdates ? <span className="ml-1 rounded-full bg-coral px-1.5 py-0.5 text-[10px] text-white">{unreadUpdates}</span> : null}</TabsTrigger></TabsList>
      <TabsContent value="messages" className="flex min-h-0 flex-1 flex-col"><InboxMessaging contacts={contacts} currentUserId={session.user.id}/></TabsContent>
      <TabsContent value="updates" className="min-h-0 flex-1 overflow-y-auto"><Card className="p-3 sm:p-5"><InboxNotifications initialItems={items}/>{items.length === 0 ? <EmptyState title="You’re all caught up" description="New mentions and task updates will show up here." icon={<Bell size={22}/>}/> : null}</Card></TabsContent>
    </Tabs>
  </div>;
}
