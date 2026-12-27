/**
 * Cầu thang (STAIR-U): đồ nội thất `stair` — bản dò chỉ cho một hộp bao — thành thang Pascal thật nối hai tầng.
 *
 * - Thang của tầng dưới nối lên tầng kế (`toLevelId`) và cắt lỗ sàn tầng ấy (`slabOpeningMode: 'destination'`, do
 *   `stair-opening-sync` của Pascal tính). Hộp thang trùng chỗ trên mặt bằng tầng trên là CHÍNH thang ấy nhìn từ trên:
 *   lấy hộp đó làm hình (tầng dưới chỉ vẽ thang tới nét cắt), và ở tầng trên cùng thì không dựng thêm thang thứ hai.
 * - Hộp có cạnh ngắn ≥ 1,6 m là thang hai vế đổi chiều (chữ U): vế đi, chiếu nghỉ suốt bề ngang, vế về. Hộp khoanh
 *   trọn thang thì chiếu nghỉ là phần cuối hộp; hộp cũ chỉ khoanh phần BẬC thì chiếu nghỉ đặt ra ngoài khi còn sàn.
 * - Chân thang và chiều rẽ: hộp của chính thang ở tầng dưới là VẾ ĐI (vẽ tới nét cắt) — nó nằm đầu nào, nửa nào của
 *   hộp tầng trên thì chân thang ở đầu ấy, vế đi ở nửa ấy. Không có hộp tầng trên: chân thang ở đầu trông ra sàn trống.
 *
 * Bộ vẽ dựng đoạn thang từ GỐC của nó theo +z cục bộ, bề rộng cân quanh x = 0, +x cục bộ là bên TRÁI người đi lên;
 * đoạn sau bám đầu (`front`) hay giữa cạnh bên (`left`/`right`, quay 90°) của đoạn trước
 * (`vendor/pascal/packages/core/src/systems/stair/stair-footprint.ts`).
 */

import type { FloorTransform } from '@/domain/axes/alignFloors';
import type { Furniture, Point, Room, SpatialGraph, Wall } from '@/domain/spatial/types';
import { FURNITURE_KIND_LABELS } from '@/lib/commands/business/shared';

import { boxBetweenFloors } from './floorAlignment';
import { toPascalId } from './ids';
import { loggiaOpenSpansOf, type RailingSpan } from './loggiaRailing';
import { isPlausibleStair } from './structureFixes';
import { insideOutline } from './swingDirection';
import type { AppFrontOrigin, PascalCeilingNode, PascalItemNode, PascalNode, PascalNodeId, PascalStairNode, PascalStairSegmentNode } from './types';
import { isVoidRoom } from './voidFloors';

type Box = Furniture['boundingBox'];

/** Chiều cao một bậc mục tiêu, mét — số bậc = max(3, round(độ cao phải leo / số này)). */
const STAIR_RISER_M = 0.175;
/** Vật liệu thành thang: vữa trát (đã giải được hôm nay, J6). */
const STAIR_SIDE_MATERIAL = 'library:concrete-plaster';
/** Thang thẳng rộng từ chừng này (mét) thì lan can hai bên, hẹp hơn chỉ bên phải (V5 D12). */
const STAIR_BOTH_RAILS_M = 1.2;
/** Cạnh ngắn hộp từ chừng này (m) là hai vế đặt cạnh nhau (vế hẹp nhất 0,8 m): thang nhà ở một vế không rộng tới vậy. */
const U_MIN_SHORT_M = 1.6;
/** Mặt bậc sâu ít nhất chừng này (m) sau khi trừ chiếu nghỉ thì hộp là cả thang, không chỉ phần bậc. */
const MIN_GOING_M = 0.15;
/** Điểm thử "trước chân thang có sàn trống": cách đầu hộp chừng này (m). */
const FOOT_PROBE_M = 0.6;
/** Hai hộp thang ở hai tầng liền nhau chồng nhau từ chừng này (phần của hộp nhỏ hơn) là một thang. */
const PAIR_MIN_OVERLAP = 0.5;
/**
 * Không chồng đủ thì cách nhau tới chừng này (mm) vẫn là một thang: tầng dưới chỉ vẽ vế đi tới nét cắt, nằm cạnh hộp
 * tầng trên. Đo 43 nhà: cặp thật cách ≤ 540, hộp dò nhầm gần nhất cách 970.
 */
const PAIR_MAX_GAP_MM = 600;
/** Hộp nằm cạnh phải rộng cỡ một vế thang (mm); hẹp hơn là ký hiệu dò nhầm. */
const PAIR_MIN_SHORT_MM = 600;
/** Nan pergola, lam gỗ, gạch lát dốc hay bị dò thành thang; thang nhà không nằm trong các phòng này. */
const NO_STAIR_USAGES: ReadonlySet<Room['usage']> = new Set(['bathroom', 'loggia']);

/**
 * Chiếu nghỉ cách sàn trên ít hơn chừng này (m) thì Pascal cắt sàn và trần hết ô thang: chính là `STAIR_WELL_HEADROOM`
 * của `stair-opening-sync.ts` (tệp này không được import vendor lúc chạy; bài kiểm giữ hai số bằng nhau).
 */
export const WELL_HEADROOM_M = 2.1;

/** Cách nối một thang với tầng trên (`stairLinksOf`). */
export interface StairLink {
  /** Tầng thang đi tới và độ cao phải leo (mm). */
  readonly to?: { readonly levelId: string; readonly riseMm: number };
  /** Hộp của chính thang này trên mặt bằng tầng trên, khi nó lớn hơn hộp tầng dưới (tầng dưới vẽ tới nét cắt). */
  readonly box?: Box;
  /** Hộp trên mặt bằng tầng trên cùng của thang đã dựng từ tầng dưới: không dựng thang thứ hai lên mái. */
  readonly arrival?: true;
  /** Có thang từ tầng dưới lên ngay dưới thang này: vế đi đứng trên lỗ sàn nên không được đặc tới sàn. */
  readonly over?: true;
  /** Thang đi tiếp lên từ đúng chỗ này ở tầng tới: mép lỗ phía chân vế đi là lối bước sang thang ấy. */
  readonly onward?: true;
}

const areaOf = (b: Box): number => (b.max.x - b.min.x) * (b.max.y - b.min.y);

const shortSideOf = (b: Box): number => Math.min(b.max.x - b.min.x, b.max.y - b.min.y);

/** Phần của hộp NHỎ hơn nằm trong hộp kia, [0, 1]. */
const overlapShare = (a: Box, b: Box): number => {
  const w = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
  const h = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
  const smaller = Math.min(areaOf(a), areaOf(b));
  return w <= 0 || h <= 0 || smaller <= 0 ? 0 : (w * h) / smaller;
};

/** Khoảng hở giữa hai hộp (mm); chạm hay chồng nhau → 0. */
const gapOf = (a: Box, b: Box): number =>
  Math.hypot(
    Math.max(0, a.min.x - b.max.x, b.min.x - a.max.x),
    Math.max(0, a.min.y - b.max.y, b.min.y - a.max.y),
  );

/**
 * Các tầng nhà thật. Dòng mặt cắt cũng là một `level` trống ở cao độ 0, xếp sau tầng trên cùng: tính nó là tầng thì thang
 * tầng 1 nối vào nó thay vì tầng 2. Hai tầng nhà không cùng cao độ, nên tầng trống trùng cao độ với tầng có nội dung bị bỏ.
 */
export const storeysOf = (graph: SpatialGraph): readonly SpatialGraph['levels'][number][] => {
  const filled = new Set<string>([...graph.walls, ...graph.rooms, ...graph.furniture].map((item) => item.levelId));
  const taken = new Set(graph.levels.filter((level) => filled.has(level.id)).map((level) => level.elevationMm));
  return graph.levels.filter((level) => filled.has(level.id) || !taken.has(level.elevationMm));
};

/** Hộp máy dò mà chưa ai duyệt: được phép coi là dò nhầm. */
const isUnreviewed = (f: Furniture): boolean => f.source === 'ai' && !f.reviewed;

/** Món nằm trong phòng không bao giờ có thang (`NO_STAIR_USAGES`). */
const inNoStairRoom = (f: Furniture, graph: SpatialGraph): boolean => {
  const usage = graph.rooms.find((room) => room.id === f.roomId)?.usage;
  return usage !== undefined && NO_STAIR_USAGES.has(usage);
};

/**
 * Thang máy dò không nối được đi đâu (tầng trên cùng, trong WC, dưới pergola) thì không dựng: nó chọc lên mái. Nhà một
 * tầng chỉ bỏ thang trong WC, lô gia (gạch lát, nan pergola dò nhầm); thang người dùng đặt hay đã duyệt thì vẫn dựng.
 */
export const isStrayStair = (stair: Furniture, link: StairLink | undefined, graph: SpatialGraph): boolean =>
  link === undefined && isUnreviewed(stair) && (graph.levels.length > 1 || inNoStairRoom(stair, graph));

/**
 * Thang nào nối lên tầng nào. Mỗi thang thật (không phải gợi ý, đủ cỡ) của một tầng có tầng trên thì nối lên tầng kế;
 * hộp thang cùng góc quay chồng lên hay sát nó ở tầng kế là cùng một thang. "Đủ cỡ" (V5) xét trên hộp đầy đủ nhất: vế
 * đi vẽ tới nét cắt ở tầng dưới (can01: 0,89 × 1,35 m) ngắn hơn cỡ thang nhưng ô thang tầng trên của nó thì đủ. Duyệt
 * từ trên xuống để hộp đầy đủ của tầng trên cùng truyền cho mọi tầng dưới (nhà 5 tầng: tầng nào cũng vẽ tới nét cắt).
 * Tầng đã có thang ghép được thì hộp máy dò không ghép được là dò nhầm.
 * `transforms` (`floorDisplayTransformsOf`): mỗi tầng một tờ, hai tờ lệch nhau tới vài mét, nên hộp được so ở toạ độ
 * chung rồi `box` trả về toạ độ riêng của tầng dưới.
 */
export const stairLinksOf = (
  graph: SpatialGraph,
  transforms: ReadonlyMap<string, FloorTransform> = new Map(),
): ReadonlyMap<string, StairLink> => {
  const boxOn = (box: Box, from: string, to: string): Box => boxBetweenFloors(box, transforms.get(from), transforms.get(to));
  const levels = [...graph.levels].sort((a, b) => a.elevationMm - b.elevationMm);
  const stairsOf = (levelId: string): Furniture[] =>
    graph.furniture.filter((f) => f.kind === 'stair' && f.levelId === levelId && f.suggested !== true && !(isUnreviewed(f) && inNoStairRoom(f, graph)));
  const links = new Map<string, StairLink>();
  for (let index = levels.length - 2; index >= 0; index -= 1) {
    const [level, next] = [levels[index], levels[index + 1]];
    if (level === undefined || next === undefined) continue;
    const above = stairsOf(next.id)
      .map((stair) => ({
        stair,
        own: boxOn(stair.boundingBox, next.id, level.id),
        box: boxOn(links.get(stair.id)?.box ?? stair.boundingBox, next.id, level.id),
      }))
      .filter(({ box }) => isPlausibleStair({ boundingBox: box }));
    const climb = next.elevationMm - level.elevationMm;
    const riseMm = Number.isFinite(climb) && climb > 0 ? climb : level.heightMm;
    const pairs = stairsOf(level.id).map((stair) => {
      const [same] = above
        .filter((u) => u.stair.rotationDeg === stair.rotationDeg)
        .map((u) => ({ ...u, share: overlapShare(stair.boundingBox, u.own), gap: gapOf(stair.boundingBox, u.own) }))
        .filter(({ share, gap }) => share >= PAIR_MIN_OVERLAP || (gap <= PAIR_MAX_GAP_MM && shortSideOf(stair.boundingBox) >= PAIR_MIN_SHORT_MM))
        .sort((a, b) => b.share - a.share || a.gap - b.gap);
      return { stair, same };
    });
    const paired = pairs.some(({ same }) => same !== undefined);
    for (const { stair, same } of pairs) {
      if (same === undefined && paired && isUnreviewed(stair)) continue;
      const fuller = same !== undefined && areaOf(same.box) > areaOf(stair.boundingBox);
      if (!isPlausibleStair({ boundingBox: fuller ? same.box : stair.boundingBox })) continue;
      const upper = same === undefined ? undefined : links.get(same.stair.id);
      const onward = upper?.to !== undefined;
      links.set(stair.id, { to: { levelId: next.id, riseMm }, ...(fuller ? { box: same.box } : {}), ...(onward ? { onward } : {}) });
      if (same !== undefined && onward) links.set(same.stair.id, { ...upper, over: true });
      if (same !== undefined && levels[index + 2] === undefined) links.set(same.stair.id, { arrival: true });
    }
  }
  return links;
};

/**
 * Node `stair` + các `stair-segment` của một món `stair`. Không `link.to` (tầng trên cùng, hay gọi lẻ): thang leo
 * `levelHeightMm`, không nối tầng, không cắt sàn — như trước STAIR-U. `rooms`: phòng của tầng (sàn trống ở đầu hộp).
 * shortcut: thang chữ U không có hộp tầng trên thì rẽ TRÁI khi đi lên — không có gì cho biết vế nào là vế đi.
 */
export const stairNodesOf = (
  furniture: Furniture,
  levelNodeId: PascalNodeId,
  levelHeightMm: number,
  treadMaterial: string,
  originOf: (fields: Readonly<Record<string, unknown>>) => AppFrontOrigin,
  link: StairLink = {},
  rooms: readonly Room[] = [],
  toLevelNodeId: PascalNodeId | null = null,
): readonly [PascalStairNode, ...PascalStairSegmentNode[]] => {
  const box = link.box ?? furniture.boundingBox;
  const centre = link.box === undefined ? furniture.centre : { x: (box.min.x + box.max.x) / 2, y: (box.min.y + box.max.y) / 2 };
  const sizeX = (box.max.x - box.min.x) / 1000;
  const sizeY = (box.max.y - box.min.y) / 1000;
  const runAlongX = sizeX > sizeY;
  const [short, long] = runAlongX ? [sizeY, sizeX] : [sizeX, sizeY];
  const base = -(furniture.rotationDeg * Math.PI) / 180 + (runAlongX ? Math.PI / 2 : 0);
  /** Có sàn của một phòng ngay ngoài đầu hộp phía `sign` (theo hướng `base`). */
  const open = (sign: 1 | -1): boolean => {
    const reach = sign * (long / 2 + FOOT_PROBE_M) * 1000;
    const probe = { x: centre.x + Math.sin(base) * reach, y: centre.y + Math.cos(base) * reach };
    return rooms.some((room) => insideOutline(probe, room.outline));
  };
  // Vế đi (hộp của chính thang) lệch về đầu nào của hộp tầng trên thì chân thang ở đầu ấy. Không có hộp tầng trên:
  // chân thang mặc định ở đầu "−" (như trước), chỉ đổi khi DUY NHẤT đầu "+" trông ra sàn trống.
  const own = link.box === undefined ? null : { x: furniture.centre.x - centre.x, y: furniture.centre.y - centre.y };
  const ownAlong = own === null ? 0 : own.x * Math.sin(base) + own.y * Math.cos(base);
  const flipped = Math.abs(ownAlong) > 1 ? ownAlong > 0 : open(1) && !open(-1);
  const rotation = flipped ? base + Math.PI : base;
  const rise = (link.to?.riseMm ?? levelHeightMm) / 1000;
  const stepCount = Math.max(3, Math.round(rise / STAIR_RISER_M));
  const turning = short >= U_MIN_SHORT_M;
  const flight = turning ? short / 2 : short;
  // Chiếu nghỉ: hộp đủ dài cho cả bậc lẫn chiếu nghỉ thì nó là phần cuối hộp (máy chủ từ KHUNG-02 khoanh trọn thang).
  // Hộp chỉ khoanh bậc (dự án cũ) thì chiếu nghỉ ở ngoài đầu xa khi ở đó còn sàn.
  const first = turning ? Math.ceil(stepCount / 2) : stepCount;
  const drawnWhole = long - flight >= (first - 1) * MIN_GOING_M;
  const outside = turning && !drawnWhole && open(flipped ? -1 : 1);
  const landing = !turning ? 0 : outside ? flight : Math.min(flight, long / 3);
  const run = outside ? long : long - landing;
  const firstRise = (rise * first) / stepCount;
  // +x cục bộ = bên trái người đi lên. Vế đi ở nửa nào của hộp tầng trên thì rẽ sang nửa kia; không rõ thì rẽ trái.
  const ownAcross = own === null ? 0 : own.x * Math.cos(rotation) - own.y * Math.sin(rotation);
  const turn = ownAcross > short * 125 ? 'right' : 'left';
  const side = !turning ? 0 : turn === 'left' ? flight / 2 : -flight / 2;
  const position = [
    centre.x / 1000 - (Math.sin(rotation) * long) / 2 - Math.cos(rotation) * side,
    0,
    centre.y / 1000 - (Math.cos(rotation) * long) / 2 + Math.sin(rotation) * side,
  ] as const;
  const stairId = toPascalId('stair', furniture.id);
  const segment = (
    suffix: string,
    segmentType: PascalStairSegmentNode['segmentType'],
    size: readonly [width: number, length: number, height: number, steps: number],
    attachmentSide: PascalStairSegmentNode['attachmentSide'],
    fillToFloor: boolean,
  ): PascalStairSegmentNode => ({
    object: 'node',
    id: `sseg_${furniture.id}${suffix}`,
    type: 'stair-segment',
    parentId: stairId,
    position: [0, 0, 0],
    rotation: 0,
    segmentType,
    width: size[0],
    length: size[1],
    height: size[2],
    stepCount: size[3],
    attachmentSide,
    fillToFloor,
    thickness: 0.25,
  });
  // Dưới chiếu nghỉ và vế về để trống (kho, lối đi): chỉ vế đi đặc tới sàn, trừ khi dưới nó là thang tầng dưới.
  const segments = turning
    ? [
        segment('', 'stair', [flight, run, firstRise, first], 'front', link.over !== true),
        segment('~nghi1', 'landing', [flight, landing, 0, 1], 'front', false),
        segment('~nghi2', 'landing', [landing, flight, 0, 1], turn, false),
        segment('~ve2', 'stair', [flight, run, rise - firstRise, stepCount - first], turn, false),
      ]
    : [segment('', 'stair', [flight, long, rise, stepCount], 'front', true)];

  return [
    {
      object: 'node',
      id: stairId,
      type: 'stair',
      name: FURNITURE_KIND_LABELS.stair,
      parentId: levelNodeId,
      children: segments.map((s) => s.id),
      position,
      rotation,
      stairType: 'straight',
      fromLevelId: levelNodeId,
      toLevelId: toLevelNodeId,
      slabOpeningMode: toLevelNodeId === null ? 'none' : 'destination',
      openingOffset: 0,
      width: flight,
      totalRise: rise,
      stepCount,
      thickness: 0.25,
      fillToFloor: true,
      innerRadius: 0.9,
      sweepAngle: Math.PI / 2,
      topLandingMode: 'none',
      topLandingDepth: 0.9,
      showCenterColumn: true,
      showStepSupports: true,
      railingMode: turning ? turn : flight >= STAIR_BOTH_RAILS_M ? 'both' : 'right',
      railingHeight: 0.92,
      treadMaterialPreset: treadMaterial,
      sideMaterialPreset: STAIR_SIDE_MATERIAL,
      metadata: {
        appfront: originOf({
          kind: furniture.kind,
          boundingBox: furniture.boundingBox,
          ...(furniture.roomId === undefined ? {} : { roomId: furniture.roomId }),
          // Chỉ để ghi trả (`toSpatial`): kiểu thang của đồ thị không quyết hình dựng ở đây.
          ...(furniture.variant === undefined ? {} : { variant: furniture.variant }),
          [STAIR_POSE_FIELD]: { x: position[0], z: position[2], rotation, centre: furniture.centre, rotationDeg: furniture.rotationDeg },
        }),
      },
    },
    ...segments,
  ];
};

/**
 * Mép ô thang hai vế (mm, toạ độ tầng dưới) khi Pascal mở sàn trên hết ô; `null`: thang thẳng, không nối tầng, hay tầng
 * cao đủ chỗ đứng trên chiếu nghỉ. Cạnh 0: chân vế đi; cạnh 1: đầu vế về; rồi ba cạnh còn lại.
 */
export const stairWellOf = (
  [stair, ...segments]: readonly [PascalStairNode, ...PascalStairSegmentNode[]],
  link: StairLink | undefined,
): Point[] | null => {
  const [first, landing, across] = segments;
  if (link?.to === undefined || first === undefined || landing === undefined || across === undefined) return null;
  if (link.to.riseMm / 1000 - first.height >= WELL_HEADROOM_M - 1e-6) return null;
  const half = (across.attachmentSide === 'left' ? 1 : -1) * (first.width / 2);
  const far = first.length + landing.length;
  const [cos, sin] = [Math.cos(stair.rotation), Math.sin(stair.rotation)];
  const local = [[-half, 0], [half, 0], [3 * half, 0], [3 * half, far], [-half, far]] as const;
  return local.map(([x, z]) => ({
    x: (stair.position[0] + x * cos + z * sin) * 1000,
    y: (stair.position[2] - x * sin + z * cos) * 1000,
  })) as Point[];
};

/**
 * Mép lỗ thang ở tầng tới cần lan can; `well`: `stairWellOf` ở toạ độ riêng của tầng tới. Chừa cạnh vế về (lối bước ra)
 * và, nếu thang đi tiếp lên (`onward`), cạnh chân vế đi; mép có tường thì thôi. Ô thông tầng đã có lan can quanh cả ô.
 */
export const stairGuardSpansOf = (
  well: readonly Point[],
  levelId: Room['levelId'],
  onward: boolean,
  walls: readonly Wall[],
  rooms: readonly Room[],
): RailingSpan[] => {
  const [corner, opposite] = [well[2]!, well[4]!];
  const centre = { x: (corner.x + opposite.x) / 2, y: (corner.y + opposite.y) / 2 };
  if (rooms.some((room) => room.levelId === levelId && isVoidRoom(room) && insideOutline(centre, room.outline))) return [];
  const hole = { levelId, outline: well } as unknown as Room;
  return loggiaOpenSpansOf(hole, walls, [hole]).filter(({ key }) => !key.startsWith('1-') && !(onward && key.startsWith('0-')));
};

/** Ô thang đã mở hết sàn, mm: `well` ở toạ độ riêng của tầng dưới (`levelNodeId`), `upperWell` của tầng tới. */
export interface StairWell {
  readonly levelNodeId: PascalNodeId;
  readonly well: readonly Point[];
  readonly upperWell: readonly Point[];
  readonly upperFurniture: readonly Furniture[];
}

/** Món nằm (gần như) trọn trong ô: bốn góc của chân món thu còn 0,8 quanh tâm. */
const sitsIn = ({ position, rotation, scale, asset }: PascalItemNode, well: readonly Point[]): boolean => {
  const [hx, hz] = [0.4 * asset.dimensions[0] * scale[0], 0.4 * asset.dimensions[2] * scale[2]];
  const [cos, sin] = [Math.cos(rotation[1]), Math.sin(rotation[1])];
  return [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].every(([x = 0, z = 0]) =>
    insideOutline({ x: (position[0] + x * cos + z * sin) * 1000, y: (position[2] - x * sin + z * cos) * 1000 }, well),
  );
};

/**
 * Sàn, trần đã mở hết ô thang thì không gì còn đỡ đồ trong ô: ẩn đèn trần tầng dưới và món máy dò chưa duyệt của tầng
 * tới nằm trọn trong ô (bậc thang dò nhầm thành tủ). Món đã duyệt hay người dùng đặt thì giữ.
 */
export const clearStairWell = (nodes: Record<string, PascalNode>, { levelNodeId, well, upperWell, upperFurniture }: StairWell): void => {
  const lights = Object.values(nodes)
    .filter((node): node is PascalCeilingNode => node.type === 'ceiling' && node.parentId === levelNodeId)
    .flatMap((ceiling) => ceiling.children)
    .filter((id) => {
      const light = nodes[id];
      return light?.type === 'item' && insideOutline({ x: light.position[0] * 1000, y: light.position[2] * 1000 }, well);
    });
  const mistaken = upperFurniture
    .filter(isUnreviewed)
    .map((f) => toPascalId('item', f.id))
    .filter((id) => nodes[id]?.type === 'item' && sitsIn(nodes[id], upperWell));
  for (const id of [...lights, ...mistaken]) nodes[id] = { ...nodes[id]!, visible: false };
};

/**
 * Trường `metadata.appfront.fields`: tư thế node lúc dựng + tâm và góc của món đồ gốc. Hình dựng (hộp tầng trên, hai
 * vế, đổi đầu chân thang) không còn suy ngược được ra hộp gốc, nên lượt về đọc thẳng từ đây.
 */
export const STAIR_POSE_FIELD = 'stairPose';

const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

/**
 * Tâm, hộp bao (mm) và góc của món `stair` đọc từ node thang do `stairNodesOf` dựng; `null` khi node không mang
 * `STAIR_POSE_FIELD` (thang người dùng tự vẽ trong Pascal — nơi gọi suy từ thân thang như cũ). Node còn nguyên tư thế
 * → đúng món gốc; người dùng dời/xoay node → món đồ đi theo đúng phép dời ấy, cỡ hộp giữ nguyên.
 */
export const stairPlacementOf = (
  node: { readonly position: readonly [number, number, number]; readonly rotation: number },
  fields: Readonly<Record<string, unknown>>,
  stored: Box | null,
  /** Góc quanh trục y của Pascal → góc mặt bằng (độ), như `planDegreesOf` của `toSpatial`. */
  degreesOf: (yaw: number) => number,
): { readonly centre: { x: number; y: number }; readonly boundingBox: Box; readonly rotationDeg: number } | null => {
  const pose = fields[STAIR_POSE_FIELD] as
    | { x?: unknown; z?: unknown; rotation?: unknown; centre?: { x?: unknown; y?: unknown }; rotationDeg?: unknown }
    | undefined;
  const c = pose?.centre;
  if (stored === null || pose === undefined || c === undefined) return null;
  if (!finite(pose.x) || !finite(pose.z) || !finite(pose.rotation) || !finite(pose.rotationDeg) || !finite(c.x) || !finite(c.y)) return null;
  const turnedRad = node.rotation - pose.rotation;
  const dx = node.position[0] - pose.x;
  const dz = node.position[2] - pose.z;
  if (Math.abs(dx) < 1e-9 && Math.abs(dz) < 1e-9 && Math.abs(turnedRad) < 1e-9) {
    return { centre: { x: c.x, y: c.y }, boundingBox: stored, rotationDeg: pose.rotationDeg };
  }
  // Tâm món đồ là một điểm gắn cứng vào node: quay theo node quanh gốc node rồi tịnh tiến.
  const vx = c.x / 1000 - pose.x;
  const vz = c.y / 1000 - pose.z;
  const cos = Math.cos(turnedRad);
  const sin = Math.sin(turnedRad);
  const centre = {
    x: Math.round((node.position[0] + vx * cos + vz * sin) * 1000),
    y: Math.round((node.position[2] - vx * sin + vz * cos) * 1000),
  };
  const halfX = (stored.max.x - stored.min.x) / 2;
  const halfY = (stored.max.y - stored.min.y) / 2;
  return {
    centre,
    boundingBox: {
      min: { x: centre.x - halfX, y: centre.y - halfY },
      max: { x: centre.x + halfX, y: centre.y + halfY },
    } as Box,
    rotationDeg: degreesOf(turnedRad - (pose.rotationDeg * Math.PI) / 180),
  };
};
