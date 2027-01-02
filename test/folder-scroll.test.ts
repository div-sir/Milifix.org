import { describe, expect, it } from 'vitest';
import { folderAt } from '../src/scripts/folder-scroll';

describe('folderAt', () => {
  it('opens the first folder until the stack reaches the middle of the screen', () => {
    expect(folderAt(500, 1300, 800, 9)).toBe(0);
  });
  it('moves through the folders as the stack scrolls past', () => {
    expect(folderAt(400 - 650, 1300, 800, 9)).toBe(4);
  });
  it('stays on the last folder after the stack', () => {
    expect(folderAt(-5000, 1300, 800, 9)).toBe(8);
  });
  it('keeps every preview reachable when the footer stops the scroll early', () => {
    const seen = new Set<number>();
    for (let y = 0; y <= 1000; y++) seen.add(folderAt(680 - y, 1456, 1360, 10, 1000 - y));
    expect([...seen]).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(folderAt(-320, 1456, 1360, 10, -10)).toBe(9);
  });
  it('handles an empty stack', () => {
    expect(folderAt(0, 0, 800, 0)).toBe(0);
  });
});
