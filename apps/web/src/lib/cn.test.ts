import { describe, expect, it } from 'vitest';
import { cn } from './cn';

describe('cn', () => {
  it('merges conditional classes and resolves Tailwind conflicts', () => {
    expect(cn('rounded-xl px-2 text-sm', false && 'hidden', 'px-4')).toBe('rounded-xl text-sm px-4');
  });
});
