import { describe, expect, it } from 'vitest';

import { isRoomOpen, openBoundaryLengthMm, outlinesAdjacent, outlinesOverlap } from '../enclosure';

const rect = (x: number, y: number, w: number, h: number) => [
  { x, y },
  { x: x + w, y },
  { x: x + w, y: y + h },
  { x, y: y + h },
];
const wall = (x1: number, y1: number, x2: number, y2: number) => ({
  centreline: { start: { x: x1, y: y1 }, end: { x: x2, y: y2 } },
  thicknessMm: 200,
});
/* Phòng 4000 × 3000, tường tim bao quanh; đường bao là mặt trong (lùi 100 mm). */
const box = [wall(0, 0, 4000, 0), wall(4000, 0, 4000, 3000), wall(4000, 3000, 0, 3000), wall(0, 3000, 0, 0)];
const room = rect(100, 100, 3800, 2800);

describe('isRoomOpen (QA-24)', () => {
  it('phòng có đủ bốn tường là khép kín', () => {
    expect(openBoundaryLengthMm(room, box)).toBe(0);
    expect(isRoomOpen(room, box)).toBe(false);
  });

  it('xoá một tường thì phòng hở, đúng chiều dài cạnh mất', () => {
    const open = openBoundaryLengthMm(room, box.slice(0, 3));
    expect(open).toBeGreaterThan(2500);
    expect(open).toBeLessThan(3000);
    expect(isRoomOpen(room, box.slice(0, 3))).toBe(true);
  });

  it('đường bao không bám tường nào (dữ liệu lệch) thì không báo hở', () => {
    expect(isRoomOpen(rect(20_000, 0, 4000, 3000), box)).toBe(false);
    expect(isRoomOpen(room, box.slice(0, 1))).toBe(false);
  });

  it('đường bao theo tim tường cũng đọc được', () => {
    expect(isRoomOpen(rect(0, 0, 4000, 3000), box)).toBe(false);
  });
});

describe('outlinesOverlap / outlinesAdjacent (QA-21, QA-22)', () => {
  const left = rect(0, 0, 3000, 3000);
  const right = rect(3200, 0, 3000, 3000);
  const far = rect(10_000, 0, 3000, 3000);

  it('hai phòng cách một tường: kề nhau, không đè', () => {
    expect(outlinesOverlap(left, right)).toBe(false);
    expect(outlinesAdjacent(left, right)).toBe(true);
  });

  it('chung ranh theo tim tường cũng không đè', () => {
    expect(outlinesOverlap(left, rect(3000, 0, 3000, 3000))).toBe(false);
  });

  it('phòng xa không kề; phòng lấn vào nhau thì đè', () => {
    expect(outlinesAdjacent(left, far)).toBe(false);
    expect(outlinesOverlap(left, rect(2000, 1000, 3000, 3000))).toBe(true);
  });
});
