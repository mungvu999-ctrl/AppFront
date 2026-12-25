/**
 * Mặt ngoài theo phong cách (K19): cửa chớp đầu vòm, đai tầng ngà, lan can thanh đứng.
 *
 * `toPascal.ts` đã ở trần độ dài, nên luật mặt ngoài nằm ở đây và `toPascal` chỉ gọi. Mọi hàm đọc
 * `exteriorOf(style)`: phong cách không khai `exterior` (năm phong cách trước K19) ra đúng node như cũ.
 * Khe `slots.exterior` của tường chỉ đổi ở `withLoggiaFacade`, và đổi cùng `styleSlots` của nó: lượt về so khe
 * với `styleSlots` để biết người dùng có sơn không (`toSpatial.paintOf`).
 */

import type { Opening, Room, Wall } from '@/domain/spatial/types';
import { millimetres, millimetresToMetres } from '@/domain/units/types';
import { isFenceHighWall, isParapetWall, LOW_WALL_MAX_MM } from '@/domain/walls/parapet';

import { toPascalId } from './ids';
import { loggiaOpenSpansOf } from './loggiaRailing';
import { GENERATED_DRESS_PREFIX } from './sceneDressing';
import { exteriorOf, type SceneStyle } from './sceneStyles';
import { insideOutline } from './swingDirection';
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

/** Đổi khe các mặt `sides` sang `ref` cùng `styleSlots` của chúng; mặt người dùng đã sơn (khe khác `styleSlots`) thì giữ. */
const repaint = (node: PascalWallNode, sides: readonly ('interior' | 'exterior')[], ref: string): PascalWallNode => {
  const origin = node.metadata?.appfront;
  const styleSlots = (origin?.fields?.['styleSlots'] ?? {}) as Readonly<Record<string, string>>;
  const changed = Object.fromEntries(sides.map((side) => [side, ref]));
  const kept = Object.fromEntries(sides.flatMap((side) => {
    const own = node.slots?.[side];
    return own === undefined || own === styleSlots[side] ? [] : [[side, own]];
  }));

  return {
    ...node,
    slots: { ...node.slots, ...changed, ...kept },
    metadata: {
      ...node.metadata,
      ...(origin === undefined ? {} : { appfront: { ...origin, fields: { ...origin.fields, styleSlots: { ...styleSlots, ...changed } } } }),
    },
  };
};

/** Mép hở từ mức này (mm) mới là hiên, nhà xe; hẹp hơn là khe máy đọc sót. */
const OPEN_BAY_MM = 1500;

/**
 * Phòng dùng để sơn mặt ngoài: phòng không rõ công năng có mép hở ra ngoài nhà (nhà xe, hiên) tính như lô gia, nên
 * tường quay ra nó mang màu mặt tiền. Chỉ `other`: phòng ở thiếu một đoạn tường là máy đọc sót, không phải hiên.
 */
export const facadeRoomsOf = (walls: readonly Wall[], rooms: readonly Room[]): readonly Room[] =>
  rooms.map((room) =>
    room.usage === 'other' &&
    loggiaOpenSpansOf(room, walls, rooms).some(({ start, end }) => Math.hypot(end.x - start.x, end.y - start.y) >= OPEN_BAY_MM)
      ? { ...room, usage: 'loggia' }
      : room,
  );

type SideUsage = Room['usage'] | 'yard';

/** Công năng phòng ở hai phía tường (`yard` = sân lát gỗ); mảng rỗng = ngoài nhà. */
const sideUsagesOf = (
  wall: Pick<Wall, 'levelId' | 'centreline' | 'thicknessMm'>,
  rooms: readonly Room[],
): readonly [front: readonly SideUsage[], back: readonly SideUsage[]] => {
  const { start, end } = wall.centreline;
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  const reach = wall.thicknessMm / 2 + 80;
  const usagesAt = (sign: number): SideUsage[] => {
    const p = {
      x: (start.x + end.x) / 2 - ((end.y - start.y) / length) * reach * sign,
      y: (start.y + end.y) / 2 + ((end.x - start.x) / length) * reach * sign,
    };
    return rooms.filter((room) => room.levelId === wall.levelId && insideOutline(p, room.outline)).map((room) => (room.finish === 'decking' ? 'yard' : room.usage));
  };
  return [usagesAt(1), usagesAt(-1)];
};
const indoor = (usages: readonly SideUsage[]): boolean => usages.some((usage) => usage !== 'loggia' && usage !== 'yard');

/** Tường thấp: lan can, vách kính thấp, hay rào sân cao tới 2 m có cả hai phía ngoài nhà (vách lửng trong nhà thì không). */
export const isLowWall = (wall: Wall, rooms: readonly Room[]): boolean =>
  wall.heightMm <= LOW_WALL_MAX_MM || (isFenceHighWall(wall) && !sideUsagesOf(wall, rooms).some(indoor));

/**
 * Mặt tường nhìn ra lô gia (vách giữa phòng và lô gia) sơn như tường ngoài: dưới hiên vẫn là mặt tiền vôi vàng.
 * `wallSidesOf` coi lô gia là trong nhà nên tường ấy không có mặt ngoài; ở đây đặt mặt phía lô gia là `exterior`
 * (Pascal tô khe `exterior` lên mặt ấy, đai tầng cũng theo). Chỉ phong cách khai `exterior`; người dùng đã sơn
 * mặt ấy (khe khác `styleSlots`) thì giữ màu của họ. Tường không giáp phòng trong nhà ở phía nào (trụ, vách đầu
 * lô gia, tường sân) thì cả hai mặt là mặt ngoài. Tường rào, tường lan can (`isParapetWall`) có một phía ngoài nhà
 * thì ở phong cách nào cũng vậy: tường xây màu mặt tiền, không phải kính hay màu tường trong nhà. Rào sân cao tới 2 m
 * (`isFenceHighWall`) cũng thế khi cả hai phía ngoài nhà, và bỏ phào, len chân của tường nhà.
 */
export const withLoggiaFacade = (
  node: PascalWallNode,
  wall: Pick<Wall, 'levelId' | 'centreline' | 'thicknessMm' | 'kind' | 'heightMm' | 'paint'>,
  rooms: readonly Room[],
  style: SceneStyle,
): PascalWallNode => {
  const { start, end } = wall.centreline;
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  const parapet = isParapetWall(wall);
  const fence = isFenceHighWall(wall);

  if (!(length > 0) || (!fence && (style.exterior === undefined || node.crown === undefined))) return node;
  const [front, back] = sideUsagesOf(wall, rooms);
  if (fence && !indoor(front) && !indoor(back)) {
    const bare: { -readonly [K in keyof PascalWallNode]: PascalWallNode[K] } = repaint(node, ['interior', 'exterior'], style.wall.exterior);
    delete bare.crown;
    delete bare.skirting;
    return bare;
  }
  if (!parapet && (style.exterior === undefined || node.crown === undefined)) return node;
  if ((!indoor(front) && !indoor(back)) || (parapet && !(indoor(front) && indoor(back)))) return repaint(node, ['interior', 'exterior'], style.wall.exterior);

  const facing = (a: typeof front, b: typeof front): boolean => a.includes('loggia') && b.length > 0 && !b.includes('loggia');
  if (parapet || node.frontSide !== undefined) return node;
  if (!facing(front, back) && !facing(back, front)) return node;
  return {
    ...repaint(node, ['exterior'], exteriorOf(style).recessWall ?? style.wall.exterior),
    frontSide: facing(front, back) ? 'exterior' : 'interior',
    backSide: facing(front, back) ? 'interior' : 'exterior',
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
