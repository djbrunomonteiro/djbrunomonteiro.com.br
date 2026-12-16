import { describe, expect, it } from 'vitest';
import { parsePageRange } from './pdf-studio.engine';

describe('pdf-studio.engine parsePageRange', () => {
  it('returns all pages when spec is empty', () => {
    expect(parsePageRange('', 4)).toEqual([0, 1, 2, 3]);
  });

  it('parses ranges and single pages without duplicates', () => {
    expect(parsePageRange('1-3, 5, 2, 7-8', 10)).toEqual([0, 1, 2, 4, 6, 7]);
  });

  it('supports reversed ranges', () => {
    expect(parsePageRange('4-2', 5)).toEqual([3, 2, 1]);
  });

  it('throws on out-of-bounds or malformed input', () => {
    expect(() => parsePageRange('0-2', 5)).toThrow();
    expect(() => parsePageRange('1-9', 5)).toThrow();
    expect(() => parsePageRange('abc', 5)).toThrow();
  });
});
