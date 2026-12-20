'use client';

import type { ReactNode } from 'react';
import { Bell, MessageCircle } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui';
import { useInboxUnread } from '@/components/inbox-unread-provider';

export function InboxPanels({ messages, updates }: { messages: ReactNode; updates: ReactNode }) {
  const unread = useInboxUnread();
  return <Tabs defaultValue="messages" className="flex min-h-0 flex-1 flex-col">
    <TabsList className="mt-4 shrink-0 self-start"><TabsTrigger value="messages"><MessageCircle size={14}/>Messages{unread.messages ? <span className="ml-1 rounded-full bg-coral px-1.5 py-0.5 text-[10px] text-white">{unread.messages}</span> : null}</TabsTrigger><TabsTrigger value="updates"><Bell size={14}/>Updates{unread.notifications ? <span className="ml-1 rounded-full bg-coral px-1.5 py-0.5 text-[10px] text-white">{unread.notifications}</span> : null}</TabsTrigger></TabsList>
    <TabsContent value="messages" className="flex min-h-0 flex-1 flex-col">{messages}</TabsContent>
    <TabsContent value="updates" className="min-h-0 flex-1 overflow-y-auto">{updates}</TabsContent>
  </Tabs>;
}
