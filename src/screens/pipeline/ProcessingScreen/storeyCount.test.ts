/** @vitest-environment node */
import { describe, expect, it } from 'vitest';

import { storeysDoneSentence } from './storeyCount';

const uploads = [{ floorId: 'L1' }, { floorId: 'S1' }, { floorId: 'L2' }];

describe('storeysDoneSentence (NO-628)', () => {
  it('mặt cắt không vào "k/N tầng"', () => {
    expect(storeysDoneSentence(uploads, ['done', 'done', 'running'], new Set(['S1']))).toBe('Đã xử lý xong 1/2 tầng');
  });

  it('toàn mặt cắt thì đếm cả, không ra "0/0"', () => {
    expect(storeysDoneSentence(uploads.slice(1, 2), ['done'], new Set(['S1']))).toBe('Đã xử lý xong 1/1 tầng');
  });
});
