import { describe, expect, it } from 'vitest';

import type { Floor } from '@/api/client';
import { replaceConfirmOf, replacesDrawing } from './floorUploadText';
import { processedNoticeOf } from './useFloorUploadScreen';

const floor = (drawings: number, areaM2?: number): Floor =>
  ({ id: `f${drawings}${areaM2 ?? ''}`, drawings: Array.from({ length: drawings }, () => ({})), ...(areaM2 === undefined ? {} : { areaM2 }) }) as unknown as Floor;

describe('processedNoticeOf (UX-07)', () => {
  it('nói số tầng đã xử lý khi có tầng ra kết quả', () => {
    expect(processedNoticeOf([floor(1, 80), floor(1), floor(0)], 0)).toContain('Đã xử lý 1/3 tầng');
  });

  it('im khi chưa tầng nào xử lý hoặc đang thả tệp mới', () => {
    expect(processedNoticeOf([floor(1), floor(0)], 0)).toBeNull();
    expect(processedNoticeOf([floor(1, 80)], 2)).toBeNull();
  });
});

describe('processedNoticeOf khi mọi tầng đã duyệt (HT-01)', () => {
  it('không nói "chờ duyệt", chỉ sang Mô hình 3D', () => {
    const notice = processedNoticeOf([floor(1, 80)], 0, true);
    expect(notice).toContain('việc tiếp là Mô hình 3D');
    expect(notice).not.toContain('Duyệt tầng');
  });
});

describe('replacesDrawing (QA-04)', () => {
  it('hỏi khi tầng có bản vẽ máy chủ hoặc đang giữ tệp khác còn dùng được', () => {
    expect(replacesDrawing(floor(1), undefined, null)).toBe(true);
    expect(replacesDrawing(floor(0), { id: 'a', status: 'attached' }, 'b')).toBe(true);
  });

  it('không hỏi khi tầng trống, khi chính tệp đó, hay khi tệp đang giữ đã hỏng', () => {
    expect(replacesDrawing(floor(0), undefined, null)).toBe(false);
    expect(replacesDrawing(undefined, undefined, 'a')).toBe(false);
    expect(replacesDrawing(floor(0), { id: 'a', status: 'attached' }, 'a')).toBe(false);
    expect(replacesDrawing(floor(0), { id: 'a', status: 'error' }, null)).toBe(false);
  });

  it('hộp thoại nêu tên tầng và tên tệp', () => {
    expect(replaceConfirmOf('Tầng trệt', 'd1b.png')).toMatchObject({ title: 'Thay bản vẽ của Tầng trệt?', confirmLabel: 'Thay bản vẽ' });
  });
});
