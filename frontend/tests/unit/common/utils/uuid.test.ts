import { describe, expect, it } from 'vitest';
import { randomUuid } from '@/common/utils/uuid';

describe('randomUuid', () => {
  it('builds a version 4 uuid', () => {
    expect(randomUuid()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it('differs on every call', () => {
    expect(randomUuid()).not.toBe(randomUuid());
  });
});
