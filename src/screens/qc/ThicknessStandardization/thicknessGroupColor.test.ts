import { describe, expect, it } from 'vitest';

import { thicknessGroupToken } from './thicknessGroupColor';

/** Phần trăm chữ-chính trong màu pha — càng lớn càng đậm (xa nền bản vẽ). */
const inkOf = (token: string): number => Number(/text-primary\) (\d+)%/.exec(token)?.[1]);

describe('thicknessGroupToken (#20, BUG-85)', () => {
  it('sáu bậc 100/150/200/220/300/400 cho sáu màu khác nhau', () => {
    const tokens = [100, 150, 200, 220, 300, 400].map(thicknessGroupToken);
    expect(new Set(tokens).size).toBe(6);
  });

  it('đậm dần theo độ dày: mỗi bậc dày hơn có nhiều chữ-chính hơn bậc trước', () => {
    const inks = [100, 150, 200, 220, 300, 400].map((group) => inkOf(thicknessGroupToken(group)));
    expect(inks).toEqual([...inks].sort((a, b) => a - b));
    expect(new Set(inks).size).toBe(6);
  });

  it('số lẻ đứng giữa hai bậc chuẩn, số quá dày không vượt bậc dày nhất', () => {
    expect(inkOf(thicknessGroupToken(180))).toBe(inkOf(thicknessGroupToken(200)));
    expect(inkOf(thicknessGroupToken(600))).toBe(inkOf(thicknessGroupToken(400)));
  });
});
