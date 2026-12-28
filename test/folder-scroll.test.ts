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
  it('handles an empty stack', () => {
    expect(folderAt(0, 0, 800, 0)).toBe(0);
  });
});
