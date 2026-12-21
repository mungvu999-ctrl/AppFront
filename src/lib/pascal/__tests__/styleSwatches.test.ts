// @vitest-environment node
/** K19 L5 — ô màu xem trước phong cách: mỗi phong cách ra màu thật của mình, không rơi vào màu dự phòng. */

import { describe, expect, it } from 'vitest';

import { STYLE_PALETTE, STYLE_SWATCH_PALETTE } from '../scenePalette';
import { SCENE_STYLE_IDS } from '../sceneStyles';
import { styleSwatchesOf } from '../styleSwatches';

describe('styleSwatchesOf', () => {
  it('Đông Dương: tường vàng đất, ngói vảy cá đỏ, gỗ óc chó', () => {
    expect(styleSwatchesOf('dong-duong')).toEqual({
      wall: STYLE_PALETTE.dongDuongExterior,
      roof: STYLE_SWATCH_PALETTE.roofWeatheredShingles,
      wood: STYLE_SWATCH_PALETTE.woodHungarianParquet2,
    });
    expect(styleSwatchesOf('am-ap')).toMatchObject({ wall: STYLE_PALETTE.amApExterior, roof: STYLE_SWATCH_PALETTE.roofDefault });
  });

  it.each(SCENE_STYLE_IDS)('%s: tường lấy từ STYLE_PALETTE, gỗ có trong bảng ô màu', (id) => {
    const { wall, wood } = styleSwatchesOf(id);
    expect(Object.values(STYLE_PALETTE)).toContain(wall);
    expect(Object.values(STYLE_SWATCH_PALETTE)).toContain(wood);
  });
});
