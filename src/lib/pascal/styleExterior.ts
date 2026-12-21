/**
 * Mặt ngoài theo phong cách (K19): cửa chớp đầu vòm, đai tầng ngà, lan can thanh đứng.
 *
 * `toPascal.ts` đã ở trần độ dài, nên luật mặt ngoài nằm ở đây và `toPascal` chỉ gọi. Mọi hàm đọc
 * `exteriorOf(style)`: phong cách không khai `exterior` (năm phong cách trước K19) ra đúng node như cũ.
 * Không chạm `slots.interior`/`slots.exterior` của tường: lượt về so hai khe ấy với `styleSlots` để biết
 * người dùng có sơn không (`toSpatial.paintOf`).
 */

import type { Opening } from '@/domain/spatial/types';
import { millimetres, millimetresToMetres } from '@/domain/units/types';

import { toPascalId } from './ids';
import { GENERATED_DRESS_PREFIX } from './sceneDressing';
import { exteriorOf, type SceneStyle } from './sceneStyles';
import type { PascalFenceNode, PascalNodeId, PascalPoint2, PascalWallNode, PascalWindowNode } from './types';

const metresOf = (valueMm: number): number => millimetresToMetres(millimetres(valueMm));

/**
 * Khe, kiểu và dáng của một cửa sổ. Cửa sổ tường ngoài của phong cách có `shutters` thành cửa chớp lật
 * (`louvered`: Pascal vẽ nan bằng khe `glass`, nên khe ấy mang vật liệu khung), đầu vòm bán nguyệt khi
 * ô cao từ bằng bề rộng trở lên — ô thấp mà vòm thì gần như cả ô là vòm.
 */
export const windowLookOf = (
  opening: Pick<Opening, 'widthMm' | 'heightMm'>,
  style: SceneStyle,
  facesOut: boolean,
): Pick<PascalWindowNode, 'slots' | 'windowType' | 'openingShape' | 'archHeight'> => {
  const { windowSlots, shutters } = exteriorOf(style);

  if (!shutters || !facesOut) return { slots: windowSlots };

  return {
    slots: { ...windowSlots, glass: windowSlots['frame'] ?? windowSlots['glass'] ?? '' },
    windowType: 'louvered',
    ...(opening.heightMm >= opening.widthMm ? { openingShape: 'arch', archHeight: metresOf(opening.widthMm / 2) } : {}),
  };
};

/** Đai tầng: dải ngà cao 300 mm ở đỉnh mặt ngoài mỗi tầng (tầng trên cùng thành phào dưới mái). */
const BAND = { enabled: true, sides: 'exterior', height: 0.3, proud: 0.05, profile: 'flat' } as const;
/** Đáy nẹp cao hơn mọi tường: Pascal kẹp về `cao tường − cao nẹp`, nên nẹp nằm sát đỉnh tường (`treatments.tsx`). */
const BAND_AT_TOP_M = 99;

/**
 * Đai tầng + chân tường ngoài màu phào của phong cách, chỉ cho tường có một mặt ra ngoài và có phào
 * (tường thấp, tường kính không phào). Phong cách không khai `trim`: trả nguyên node.
 */
export const withStyleTrim = (node: PascalWallNode, style: SceneStyle): PascalWallNode => {
  const { trim } = exteriorOf(style);
  const facesOut = node.frontSide === 'exterior' || node.backSide === 'exterior';

  if (trim === null || !facesOut || node.crown === undefined) return node;

  return {
    ...node,
    chairRail: { ...BAND, offsetY: BAND_AT_TOP_M },
    slots: { ...node.slots, chairRailExterior: trim, skirtingExterior: trim },
  };
};

/** Cỡ lan can thanh đứng: con tiện vữa thấp, dày ở tầng trệt; sắt mảnh cao 1,1 m ở tầng trên (mô tả căn 04). */
const RAILING = {
  ground: { height: 0.8, postSize: 0.18, slatGap: 0.08, postSpacing: 1.8 },
  upper: { height: 1.1, postSize: 0.05, slatGap: 0.1, postSpacing: 2 },
} as const;

/**
 * Lan can lô gia thanh đứng (`fence` kiểu guard) thay tấm kính, khi phong cách khai `railing`; `null` thì
 * giữ lan can kính. Id `fence_DRESS-railing-<neo>` như món lan can cũ: `dressingOff` của neo vẫn tắt được nó.
 */
export const railingFenceOf = (
  span: { readonly anchor: string; readonly start: { x: number; y: number }; readonly end: { x: number; y: number } },
  levelNodeId: PascalNodeId,
  style: SceneStyle,
  ground: boolean,
): PascalFenceNode | null => {
  const { railing } = exteriorOf(style);

  if (railing === null) return null;
  const size = ground ? RAILING.ground : RAILING.upper;
  const material = ground ? railing.ground : railing.upper;
  const point = ({ x, y }: { x: number; y: number }): PascalPoint2 => [metresOf(x), metresOf(y)];

  return {
    object: 'node',
    id: toPascalId('fence', `${GENERATED_DRESS_PREFIX}railing-${span.anchor}`),
    type: 'fence',
    name: 'Lan can lô gia',
    parentId: levelNodeId,
    start: point(span.start),
    end: point(span.end),
    ...size,
    thickness: 0.06,
    baseHeight: 0.1,
    topRailHeight: 0.04,
    groundClearance: 0.05,
    edgeInset: 0.015,
    postCap: 'flat',
    baseStyle: 'raised',
    showInfill: true,
    style: 'guard',
    guardInfill: 'balusters',
    slots: { posts: material, infill: material, base: material, rail: material },
    metadata: { generated: 'part' },
  };
};
