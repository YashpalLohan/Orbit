export type UpdateFilter = 'ALL' | 'MENTION' | 'TASK' | 'DUE_SOON' | 'INVITE' | 'UNREAD';
export type InboxFilterItem = { type: string; readAt: string | null };

export const updateFilters: Array<{ value: UpdateFilter; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'MENTION', label: 'Mentions' },
  { value: 'TASK', label: 'Tasks' },
  { value: 'DUE_SOON', label: 'Due soon' },
  { value: 'INVITE', label: 'Invites' },
  { value: 'UNREAD', label: 'Unread' },
];

export function filterInboxItems<T extends InboxFilterItem>(items: T[], filter: UpdateFilter): T[] {
  return items.filter((item) => {
    if (filter === 'ALL') return true;
    if (filter === 'UNREAD') return !item.readAt;
    if (filter === 'TASK') return item.type === 'ASSIGNMENT' || item.type === 'REPLY';
    return item.type === filter;
  });
}

export function countInboxItems(items: InboxFilterItem[], filter: UpdateFilter): number {
  return filterInboxItems(items, filter).length;
}
