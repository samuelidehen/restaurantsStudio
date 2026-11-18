import { describe, expect, it } from 'vitest';
import { countStoredItems } from './cart-count.ts';

describe('countStoredItems', () => {
  it('sums valid quantities and ignores anything else', () => {
    expect(countStoredItems('{"v":1,"lines":[{"qty":2},{"qty":3}]}')).toBe(5);
    expect(
      countStoredItems('{"v":1,"lines":[{"qty":2},{"qty":-1},{"qty":"9"},null,{"qty":99}]}'),
    ).toBe(2);
    for (const bad of [null, '', '{', '[]', '{"v":2,"lines":[{"qty":1}]}', '{"v":1}']) {
      expect(countStoredItems(bad)).toBe(0);
    }
  });
});
