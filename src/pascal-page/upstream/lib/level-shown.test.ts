import { describe, expect, it } from 'vitest';

import { hasStackableLevels, isBelowGradeView, isLevelShown, isRoomLabelShown } from './level-shown';

describe('isLevelShown', () => {
  it('shows every level outside solo mode', () => {
    for (const levelMode of ['stacked', 'exploded', 'manual'] as const)
      expect(isLevelShown({ levelMode, hasSelectedLevel: true, isSelected: false })).toBe(true);
  });

  it('solo shows only the selected level, above and below alike', () => {
    expect(isLevelShown({ levelMode: 'solo', hasSelectedLevel: true, isSelected: true })).toBe(true);
    expect(isLevelShown({ levelMode: 'solo', hasSelectedLevel: true, isSelected: false })).toBe(false);
  });

  it('solo with nothing selected shows every level', () => {
    expect(isLevelShown({ levelMode: 'solo', hasSelectedLevel: false, isSelected: false })).toBe(true);
  });

  it('a level the author hid is never shown', () => {
    expect(isLevelShown({ levelMode: 'stacked', hasSelectedLevel: false, isSelected: false, nodeVisible: false })).toBe(false);
    expect(isLevelShown({ levelMode: 'solo', hasSelectedLevel: true, isSelected: true, nodeVisible: false })).toBe(false);
  });
});

describe('isRoomLabelShown (BUG-55)', () => {
  it('stacked labels only the selected floor', () => {
    expect(isRoomLabelShown({ levelMode: 'stacked', hasSelectedLevel: true, isSelected: true })).toBe(true);
    expect(isRoomLabelShown({ levelMode: 'stacked', hasSelectedLevel: true, isSelected: false })).toBe(false);
    expect(isRoomLabelShown({ levelMode: 'stacked', hasSelectedLevel: false, isSelected: false })).toBe(true);
  });

  it('exploded floors sit apart, so every shown floor keeps its labels', () => {
    expect(isRoomLabelShown({ levelMode: 'exploded', hasSelectedLevel: true, isSelected: false })).toBe(true);
    expect(isRoomLabelShown({ levelMode: 'solo', hasSelectedLevel: true, isSelected: false })).toBe(false);
  });
});

describe('isBelowGradeView (QA-31)', () => {
  it('solo on a basement hides the ground; solo on a floor at or above ±0,00 keeps it', () => {
    expect(isBelowGradeView({ levelMode: 'solo', selectedBaseY: -3, lowestBaseY: -3 })).toBe(true);
    expect(isBelowGradeView({ levelMode: 'solo', selectedBaseY: 0, lowestBaseY: -3 })).toBe(false);
    expect(isBelowGradeView({ levelMode: 'solo', selectedBaseY: -0.05, lowestBaseY: -0.05 })).toBe(false);
    expect(isBelowGradeView({ levelMode: 'solo', selectedBaseY: undefined, lowestBaseY: -3 })).toBe(false);
  });

  it('exploded with a basement hides it; stacked keeps the ground (the basement is underground there)', () => {
    expect(isBelowGradeView({ levelMode: 'exploded', lowestBaseY: -3 })).toBe(true);
    expect(isBelowGradeView({ levelMode: 'exploded', lowestBaseY: 0 })).toBe(false);
    expect(isBelowGradeView({ levelMode: 'stacked', selectedBaseY: -3, lowestBaseY: -3 })).toBe(false);
  });
});

describe('hasStackableLevels', () => {
  const level = (children: string[], visible?: boolean) => ({ type: 'level', children, ...(visible === undefined ? {} : { visible }) });

  it('needs two levels that hold something', () => {
    expect(hasStackableLevels({ a: level(['w1']), b: level(['w2']) })).toBe(true);
    expect(hasStackableLevels({ a: level(['w1']), wall: { type: 'wall', children: [] } })).toBe(false);
  });

  it('section rows, failed and hidden floors do not count', () => {
    // căn 07: one built floor, a failed floor and two section rows (all empty) — nothing to stack.
    const nodes = { g: level(['w1']), tum: level([]), s1: level([]), s2: level([]), hid: level(['w9'], false) };
    expect(hasStackableLevels(nodes)).toBe(false);
    expect(hasStackableLevels({ ...nodes, f2: level(['w2']) })).toBe(true);
  });
});
