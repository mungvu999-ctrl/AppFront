import { describe, expect, it } from 'vitest';

import { formatElevation } from '../measure';

describe('format/measure.ts — formatElevation (BUG-07)', () => {
  it('writes signed metres with a decimal comma', () => {
    expect(formatElevation(3000)).toBe('+3,00 m');
    expect(formatElevation(-3000)).toBe('−3,00 m');
    expect(formatElevation(10200)).toBe('+10,20 m');
    expect(formatElevation(500)).toBe('+0,50 m');
  });

  it('writes zero, and values that round to zero, as ±0,00 m', () => {
    expect(formatElevation(0)).toBe('±0,00 m');
    expect(formatElevation(2)).toBe('±0,00 m');
    expect(formatElevation(-4)).toBe('±0,00 m');
  });

  it('groups thousands with a dot only above 1000 m', () => {
    expect(formatElevation(1_234_500)).toBe('+1.234,50 m');
  });

  it('writes the missing mark for a value it cannot format', () => {
    expect(formatElevation(null)).toBe('—');
    expect(formatElevation(Number.NaN)).toBe('—');
  });
});
