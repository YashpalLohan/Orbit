import { describe, expect, it } from 'vitest';
import { countInboxItems, filterInboxItems, updateFilters } from './inbox-filters';

const items = [
  { id: 'mention', type: 'MENTION', readAt: null },
  { id: 'assignment', type: 'ASSIGNMENT', readAt: '2026-12-20T10:00:00.000Z' },
  { id: 'reply', type: 'REPLY', readAt: null },
  { id: 'due', type: 'DUE_SOON', readAt: null },
  { id: 'invite', type: 'INVITE', readAt: '2026-12-20T10:00:00.000Z' },
];

describe('inbox update filters', () => {
  it('exposes every supported update category', () => {
    expect(updateFilters.map(({ value }) => value)).toEqual(['ALL', 'MENTION', 'TASK', 'DUE_SOON', 'INVITE', 'UNREAD']);
  });

  it('groups task assignments and replies and isolates mentions', () => {
    expect(filterInboxItems(items, 'TASK').map(({ id }) => id)).toEqual(['assignment', 'reply']);
    expect(filterInboxItems(items, 'MENTION').map(({ id }) => id)).toEqual(['mention']);
  });

  it('filters unread updates and counts each category', () => {
    expect(filterInboxItems(items, 'UNREAD').map(({ id }) => id)).toEqual(['mention', 'reply', 'due']);
    expect(countInboxItems(items, 'TASK')).toBe(2);
    expect(countInboxItems(items, 'ALL')).toBe(items.length);
  });
});
