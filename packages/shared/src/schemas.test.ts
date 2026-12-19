import { describe, expect, it } from 'vitest';
import { createInviteSchema, createWorkspaceSchema, signUpSchema } from './schemas';

describe('shared request schemas', () => {
  it('normalizes email addresses and trims workspace names', () => {
    expect(signUpSchema.parse({ name: ' Alex ', email: 'ALEX@EXAMPLE.COM', password: 'long-password' })).toMatchObject({ name: 'Alex', email: 'alex@example.com' });
    expect(createWorkspaceSchema.parse({ name: '  Northwind Studio  ' })).toEqual({ name: 'Northwind Studio' });
  });

  it('does not allow invite links to grant workspace ownership', () => {
    expect(createInviteSchema.safeParse({ role: 'OWNER' }).success).toBe(false);
    expect(createInviteSchema.safeParse({ email: 'invite@example.com', role: 'MEMBER' }).success).toBe(true);
  });
});
