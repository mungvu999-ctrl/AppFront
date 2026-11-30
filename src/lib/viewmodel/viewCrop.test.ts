import { describe, expect, it } from 'vitest';

import type { DrawingSetView } from '@/api/schemas/drawingSet';

import { setCrop, toDrafts, toViewEdits, viewCardOf } from './drawingSetReview';
import { CROP_HANDLES, CROP_MIN_RATIO, cropText, moveCropHandle } from './viewCrop';

const FULL = { xRatio: 0, yRatio: 0, widthRatio: 1, heightRatio: 1 };
const handle = (id: string) => CROP_HANDLES.find((entry) => entry.id === id)!;

describe('moveCropHandle: dời cạnh, kẹp trong trang, giữ cạnh tối thiểu', () => {
  it('cạnh trái dời vào: khung hẹp lại, cạnh phải đứng yên; trục dọc bị bỏ qua', () => {
    expect(moveCropHandle(FULL, handle('w'), 0.2, 0.3)).toEqual({
      xRatio: 0.2,
      yRatio: 0,
      widthRatio: 0.8,
      heightRatio: 1,
    });
  });

  it('góc dưới phải dời cả hai cạnh', () => {
    expect(moveCropHandle(FULL, handle('se'), -0.25, -0.5)).toEqual({
      xRatio: 0,
      yRatio: 0,
      widthRatio: 0.75,
      heightRatio: 0.5,
    });
  });

  it('không ra khỏi trang: kéo ra ngoài thì dừng ở mép', () => {
    const inner = { xRatio: 0.1, yRatio: 0.1, widthRatio: 0.5, heightRatio: 0.5 };

    expect(moveCropHandle(inner, handle('nw'), -1, -1)).toEqual({
      xRatio: 0,
      yRatio: 0,
      widthRatio: 0.6,
      heightRatio: 0.6,
    });
    expect(moveCropHandle(inner, handle('se'), 5, 5)).toEqual({
      xRatio: 0.1,
      yRatio: 0.1,
      widthRatio: 0.9,
      heightRatio: 0.9,
    });
  });

  it('không nhỏ hơn cạnh tối thiểu, kéo vượt qua cạnh đối diện cũng vậy', () => {
    expect(moveCropHandle(FULL, handle('e'), -2, 0).widthRatio).toBe(CROP_MIN_RATIO);
    expect(moveCropHandle(FULL, handle('n'), 0, 2)).toEqual({
      xRatio: 0,
      yRatio: 0.9,
      widthRatio: 1,
      heightRatio: CROP_MIN_RATIO,
    });
  });

  it('khung gốc nhỏ hơn tối thiểu vẫn không ra khỏi trang', () => {
    const tiny = { xRatio: 0, yRatio: 0, widthRatio: 0.05, heightRatio: 0.05 };
    const moved = moveCropHandle(tiny, handle('nw'), 0.01, 0.01);

    expect(moved.xRatio).toBe(0);
    expect(moved.yRatio).toBe(0);
  });

  it('không mang nhiễu dấu phẩy động: mười bước 0,01 là đúng 0,1', () => {
    let crop = FULL;

    for (let step = 0; step < 10; step += 1) crop = moveCropHandle(crop, handle('w'), 0.01, 0);
    expect(crop).toEqual({ xRatio: 0.1, yRatio: 0, widthRatio: 0.9, heightRatio: 1 });
  });

  it('câu đọc khung theo phần trăm, dấu phẩy Việt', () => {
    expect(cropText({ xRatio: 0.1, yRatio: 0.05, widthRatio: 0.8, heightRatio: 0.9 })).toBe(
      'Khung: trái 10%, trên 5%, rộng 80%, cao 90% của trang.',
    );
  });
});

describe('setCrop: khung mới đi vào thân N59, nét mái theo khung cũ bị ẩn', () => {
  const roofLines = {
    hips: 0,
    valleys: 0,
    ridges: 1,
    lines: [{ kind: 'ridge' as const, x1: 0, y1: 0.5, x2: 1, y2: 0.5 }],
  };
  const plain: DrawingSetView = {
    id: 'r',
    fileId: 'f1',
    pageIndex: 0,
    crop: FULL,
    source: 'ai',
    excluded: false,
    kind: 'roof',
    kindConfidence: 0.9,
    questions: [],
  };
  const roof: DrawingSetView = { ...plain, roofLines };
  const crop = { xRatio: 0.1, yRatio: 0.2, widthRatio: 0.5, heightRatio: 0.6 };

  it('thân N59 mang khung mới; hình khác giữ nguyên', () => {
    const drafts = setCrop(toDrafts([roof, { ...roof, id: 'o' }]), 'r', crop);
    const edits = toViewEdits(drafts);

    expect(edits[0]?.crop).toEqual(crop);
    expect(edits[1]?.crop).toEqual(FULL);
  });

  it('khung đã sửa: không vẽ nét mái, có câu báo; khung không đổi thì không thành "đã sửa"', () => {
    const drafts = toDrafts([roof]);
    const edited = setCrop(drafts, 'r', crop)[0]!;

    expect(viewCardOf(drafts[0]!).roof).not.toBeNull();
    expect(viewCardOf(drafts[0]!).cropNote).toBeNull();
    expect(viewCardOf(edited).roof).toBeNull();
    expect(viewCardOf(edited).cropNote).toBe(
      'Đã sửa khung cắt. Đường mái máy đọc theo khung cũ nên đã ẩn.',
    );
    expect(setCrop(drafts, 'r', { ...FULL })[0]).toBe(drafts[0]);
    expect(viewCardOf(setCrop(toDrafts([plain]), 'r', crop)[0]!).cropNote).toBe(
      'Đã sửa khung cắt.',
    );
  });
});
