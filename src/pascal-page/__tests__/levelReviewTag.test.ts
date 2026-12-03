/** @vitest-environment node */
import { describe, expect, it } from 'vitest';

import { levelReviewLabel } from '../levelReviewLabel';

describe('3D-03: nhãn duyệt của từng tầng', () => {
  it('hết việc → "Đã duyệt"; còn việc → "Chưa duyệt" kèm phần còn lại; chưa biết → không nhãn', () => {
    expect(levelReviewLabel(null)?.text).toBe('Đã duyệt');
    expect(levelReviewLabel('5 tường, 2 phòng')).toEqual({
      text: 'Chưa duyệt',
      title: 'Còn chưa duyệt: 5 tường, 2 phòng',
    });
    expect(levelReviewLabel(undefined)).toBeUndefined();
  });
});
