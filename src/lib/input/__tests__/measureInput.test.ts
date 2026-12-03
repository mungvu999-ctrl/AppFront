import { describe, expect, it } from 'vitest';

import { checkMeasureInput, MAX_WALL_LENGTH_MM, MEASURE_NOT_POSITIVE, MEASURE_UNREADABLE } from '../measureInput';

const wall = (text: string) => checkMeasureInput(text, { maxMm: MAX_WALL_LENGTH_MM });

describe('checkMeasureInput (QA-14, BUG-61, BUG-62)', () => {
  it('nhận số kiểu Việt và đơn vị', () => {
    expect(wall('4200')).toEqual({ ok: true, valueMm: 4200 });
    expect(wall('7.511')).toEqual({ ok: true, valueMm: 7511 });
    expect(checkMeasureInput('3,5', { maxMm: MAX_WALL_LENGTH_MM, defaultUnit: 'm' })).toEqual({ ok: true, valueMm: 3500 });
  });

  it('chữ, số ≤ 0 và số quá trần đều có câu lỗi', () => {
    expect(wall('abc')).toEqual({ ok: false, error: MEASURE_UNREADABLE });
    expect(wall('')).toEqual({ ok: false, error: MEASURE_UNREADABLE });
    expect(wall('-1')).toEqual({ ok: false, error: MEASURE_NOT_POSITIVE });
    expect(wall('0')).toEqual({ ok: false, error: MEASURE_NOT_POSITIVE });
    const huge = wall('999999');
    expect(huge.ok).toBe(false);
    expect(!huge.ok && huge.error).toMatch(/^Số quá lớn/u);
  });
});
