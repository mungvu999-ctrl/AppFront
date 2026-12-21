/**
 * Ba ô màu xem trước của một phong cách cảnh (K19 L5): tường ngoài, mái, gỗ — đọc từ chính `SCENE_STYLES`, để
 * thẻ "Trước khi tải bản vẽ" cho thấy đúng màu mô hình 3D sẽ ra. Màu nằm ở `scenePalette.ts` (luật màu thô).
 */

import { STYLE_SWATCH_PALETTE } from './scenePalette';
import { exteriorOf, SCENE_STYLE_MATERIALS, SCENE_STYLES, type SceneStyleId } from './sceneStyles';

export interface StyleSwatches {
  readonly wall: string;
  readonly roof: string;
  readonly wood: string;
}

const ROOF: Readonly<Record<string, string>> = {
  'library:roof-weatheredshingles': STYLE_SWATCH_PALETTE.roofWeatheredShingles,
};

const WOOD: Readonly<Record<string, string>> = {
  'library:wood-finewood27': STYLE_SWATCH_PALETTE.woodFinewood27,
  'library:wood-floorplank1': STYLE_SWATCH_PALETTE.woodFloorplank1,
  'library:wood-hungarianparquet2': STYLE_SWATCH_PALETTE.woodHungarianParquet2,
  'library:wood-woodenparquet11': STYLE_SWATCH_PALETTE.woodWoodenParquet11,
};

/** Màu phẳng của một `scene:mat_style_…`; tham chiếu khác → `undefined`. */
const flatColourOf = (ref: string): string | undefined => {
  const material = SCENE_STYLE_MATERIALS.find((item) => `scene:${item.id}` === ref)?.material;
  return material?.properties?.color;
};

/** Ô màu của phong cách `id`; vân chưa có trong bảng thì rơi về màu mặc định (test giữ bảng đủ cho 6 phong cách). */
export const styleSwatchesOf = (id: SceneStyleId): StyleSwatches => {
  const style = SCENE_STYLES[id];
  const roofTop = exteriorOf(style).roofTop;

  return {
    wall: flatColourOf(style.wall.exterior) ?? STYLE_SWATCH_PALETTE.roofDefault,
    roof: (roofTop === null ? undefined : ROOF[roofTop]) ?? STYLE_SWATCH_PALETTE.roofDefault,
    wood: WOOD[style.families.wood] ?? STYLE_SWATCH_PALETTE.woodFinewood27,
  };
};
