import { describe, expect, it } from 'vitest';
import { buildCompletedOverTime } from './analytics';

describe('buildCompletedOverTime', () => {
  it('returns all requested UTC days and ignores events outside the range', () => {
    const start = new Date('2026-12-01T00:00:00.000Z');
    const result = buildCompletedOverTime(start, 3, [
      { createdAt: new Date('2026-11-30T23:59:59.000Z') },
      { createdAt: new Date('2026-12-01T12:00:00.000Z') },
      { createdAt: new Date('2026-12-01T23:00:00.000Z') },
      { createdAt: new Date('2026-12-03T05:00:00.000Z') },
      { createdAt: new Date('2026-12-04T00:00:00.000Z') },
    ]);
    expect(result).toEqual([
      { date: '2026-12-01', count: 2 },
      { date: '2026-12-02', count: 0 },
      { date: '2026-12-03', count: 1 },
    ]);
  });
});
