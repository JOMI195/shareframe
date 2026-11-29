import { describe, expect, it } from 'vitest';
import { countStates, groupSentImages } from '@/main/sentImages/sentImageGroups';
import { makeSentImage } from '@tests/fixtures';

const now = Date.UTC(2026, 0, 1, 12);

describe('groupSentImages', () => {
  it('keeps the receivers of one send together in page order', () => {
    const groups = groupSentImages([
      makeSentImage({ id: 5, group: 4 }),
      makeSentImage({ id: 4, group: 4 }),
      makeSentImage({ id: 2 }),
    ]);

    expect(groups.map((g) => [g.group, g.items.map((i) => i.id)])).toEqual([
      [4, [5, 4]],
      [2, [2]],
    ]);
  });

  it('returns nothing for an empty page', () => {
    expect(groupSentImages([])).toEqual([]);
  });
});

describe('countStates', () => {
  it('counts each state once, scheduled first', () => {
    const counts = countStates([
      makeSentImage({ expires_at: '2025-12-31T00:00:00Z' }),
      makeSentImage({ expires_at: '2026-01-02T00:00:00Z' }),
      makeSentImage({ expires_at: '2026-01-03T00:00:00Z' }),
      makeSentImage({ status: 'scheduled' }),
    ], now);

    expect(counts).toEqual([
      { state: 'scheduled', count: 1 },
      { state: 'active', count: 2 },
      { state: 'expired', count: 1 },
    ]);
  });

  it('leaves out states nobody is in', () => {
    expect(countStates([makeSentImage({ expires_at: '2026-01-02T00:00:00Z' })], now)).toEqual([
      { state: 'active', count: 1 },
    ]);
  });
});
