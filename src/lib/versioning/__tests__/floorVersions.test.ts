/** @vitest-environment node */
import { describe, expect, it } from 'vitest';

import {
  floorVersionOf,
  forgetFloorVersions,
  ifMatchHeaderOf,
  parseEtagVersion,
  parseFloorVersionsHeader,
  rememberFloorVersion,
  rememberProjectFloorVersions,
} from '../floorVersions';

describe('floorVersions (BUG-36)', () => {
  it('đọc header X-Floor-Versions, bỏ mục hỏng', () => {
    expect([...parseFloorVersionsHeader('L-1=3, L-2 = 7, hong, L-3=-1, L-4=x')]).toEqual([
      ['L-1', 3],
      ['L-2', 7],
    ]);
    expect(parseFloorVersionsHeader(null).size).toBe(0);
  });

  it('đọc ETag mạnh và yếu; If-Match có ngoặc kép', () => {
    expect(parseEtagVersion('"4"')).toBe(4);
    expect(parseEtagVersion('W/"5"')).toBe(5);
    expect(parseEtagVersion('abc')).toBeUndefined();
    expect(ifMatchHeaderOf(4)).toBe('"4"');
  });

  it('lượt đọc thay số cả dự án; quên theo mã tầng; dự án khác không đụng', () => {
    rememberFloorVersion('p2', 'L-9', 1);
    rememberProjectFloorVersions('p1', new Map([['L-1', 2], ['L-2', 5]]));
    rememberFloorVersion('p1', 'L-1', 3);
    rememberProjectFloorVersions('p1', new Map([['L-2', 6]]));

    expect(floorVersionOf('p1', 'L-1')).toBeUndefined();
    expect(floorVersionOf('p1', 'L-2')).toBe(6);
    forgetFloorVersions(['L-2']);
    expect(floorVersionOf('p1', 'L-2')).toBeUndefined();
    expect(floorVersionOf('p2', 'L-9')).toBe(1);
  });
});
