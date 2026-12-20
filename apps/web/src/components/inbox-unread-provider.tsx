'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

type InboxUnreadValue = {
  notifications: number;
  messages: number;
  changeNotifications: (delta: number) => void;
  changeMessages: (delta: number) => void;
};

const InboxUnreadContext = createContext<InboxUnreadValue | null>(null);

export function InboxUnreadProvider({ children, initialNotificationCount, initialMessageCount }: { children: ReactNode; initialNotificationCount: number; initialMessageCount: number }) {
  const [notifications, setNotifications] = useState(initialNotificationCount);
  const [messages, setMessages] = useState(initialMessageCount);
  const changeNotifications = useCallback((delta: number) => setNotifications((count) => Math.max(0, count + delta)), []);
  const changeMessages = useCallback((delta: number) => setMessages((count) => Math.max(0, count + delta)), []);
  const value = useMemo<InboxUnreadValue>(() => ({
    notifications,
    messages,
    changeNotifications,
    changeMessages,
  }), [changeMessages, changeNotifications, messages, notifications]);
  return <InboxUnreadContext.Provider value={value}>{children}</InboxUnreadContext.Provider>;
}

export function useInboxUnread() {
  const value = useContext(InboxUnreadContext);
  if (!value) throw new Error('useInboxUnread must be used inside InboxUnreadProvider.');
  return value;
}
