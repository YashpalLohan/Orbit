import { describe, expect, it } from 'vitest';
import { createInviteSchema, createWorkspaceSchema, directMessageInputSchema, signUpSchema, taskInputSchema, taskUpdateSchema } from './schemas';
import { positionBetween, positionAtEnd } from './ordering';

describe('shared request schemas', () => {
  it('normalizes email addresses and trims workspace names', () => {
    expect(signUpSchema.parse({ name: ' Alex ', email: 'ALEX@EXAMPLE.COM', password: 'long-password' })).toMatchObject({ name: 'Alex', email: 'alex@example.com' });
    expect(createWorkspaceSchema.parse({ name: '  Northwind Studio  ' })).toEqual({ name: 'Northwind Studio' });
  });

  it('does not allow invite links to grant workspace ownership', () => {
    expect(createInviteSchema.safeParse({ role: 'OWNER' }).success).toBe(false);
    expect(createInviteSchema.safeParse({ email: 'invite@example.com', role: 'MEMBER' }).success).toBe(true);
  });

  it('validates task writes and allows partial task updates', () => {
    expect(taskInputSchema.parse({ title: '  Ship the first draft  ', priority: 'HIGH' })).toMatchObject({ title: 'Ship the first draft', priority: 'HIGH' });
    expect(taskInputSchema.safeParse({ title: 'x', parentId: 'parent' }).success).toBe(false);
    expect(taskUpdateSchema.parse({ status: 'DONE' })).toEqual({ status: 'DONE' });
  });

  it('trims direct messages and caps their size', () => {
    expect(directMessageInputSchema.parse({ workspaceId: 'workspace', recipientId: 'person', body: '  Hello  ' }).body).toBe('Hello');
    expect(directMessageInputSchema.safeParse({ workspaceId: 'workspace', recipientId: 'person', body: ' ' }).success).toBe(false);
    expect(directMessageInputSchema.safeParse({ workspaceId: 'workspace', recipientId: 'person', body: 'x'.repeat(4001) }).success).toBe(false);
  });

  it('creates sortable fractional keys between neighbors', () => {
    const first = positionBetween(null, null);
    const next = positionAtEnd(first);
    const middle = positionBetween(first, next);
    expect(first < middle && middle < next).toBe(true);
    expect(first < positionAtEnd(first)).toBe(true);
  });
});
