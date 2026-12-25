/**
 * Cột đứng riêng (`Furniture.kind: 'column'`, COT-01) ↔ nút `column` có sẵn của Pascal. Cột là kết cấu như thang:
 * một món đồ thành đúng một nút, tiết diện lấy từ hộp bao thật, thân trơn không đế không đầu cột.
 */

import type { BoundingBox, Furniture, Point, Room, SpatialGraph } from '@/domain/spatial/types';
import { millimetres } from '@/domain/units/types';

import { openSkyOf } from './atticCeilings';
import { toPascalId } from './ids';
import { rectOfFurniture, rectsOverlap, wallRects } from './placement';
import { isLowWall } from './styleExterior';
import type { AppFrontOrigin, PascalNode, PascalNodeCommon, PascalNodeId, PascalVec3 } from './types';

/**
 * Trường kiểu dáng của nút `column` (`core/src/schema/nodes/column.ts`) ở dạng trơn. Khai đủ vì `setScene` không áp mặc
 * định zod, mà mặc định của Pascal có đế, đầu cột và thân chỉ bằng 0,72 tiết diện (`shaft…Scale`).
 */
export const PLAIN_COLUMN = {
  supportStyle: 'vertical',
  style: 'plain',
  edgeSoftness: 0,
  shaftProfile: 'straight',
  shaftDetail: 'none',
  shaftTaper: 0,
  shaftBulge: 0,
  shaftStartScale: 1,
  shaftEndScale: 1,
  shaftSegmentCount: 1,
  shaftTwistStep: 0,
  shaftCornerRadius: 0,
  baseStyle: 'none',
  baseHeight: 0,
  baseCarvingLevel: 0,
  capitalStyle: 'none',
  capitalHeight: 0,
  capitalBandCount: 0,
  capitalCarvingLevel: 0,
  ringCount: 0,
  fluteCount: 0,
  spiralTwist: 0,
  spiralRibCount: 0,
  panelCount: 0,
  latheRingCount: 0,
  carvingLevel: 0,
  lowerBandEnabled: false,
  dentilCount: 0,
  beadCount: 0,
} as const;

/** Cột; con của tầng. `position` = tâm chân cột, `rotation` quanh trục `y`. */
export interface PascalColumnNode extends PascalNodeCommon, Readonly<typeof PLAIN_COLUMN> {
  readonly type: 'column';
  readonly children: readonly PascalNodeId[];
  readonly position: PascalVec3;
  readonly rotation: number;
  /** AppFront chỉ viết ba giá trị này; người dùng còn chọn được `octagonal`/`sixteen-sided` trong Pascal. */
  readonly crossSection: 'round' | 'square' | 'rectangular';
  readonly height: number;
  /** Bán kính khi `round`. */
  readonly radius: number;
  readonly width: number;
  readonly depth: number;
  readonly slots: Readonly<Record<string, string>>;
}

/**
 * Phần chân kéo xuống dưới mặt sàn của cột ngoài nhà ở tầng trệt (m): nền nhà cao hơn đất một gờ chân tường. Bằng
 * `-STUDIO_GROUND_Y` (`pascal-page/realism/studio.ts`, bài kiểm giữ khớp); không nhập thẳng vì tệp ấy kéo theo bộ vẽ.
 * shortcut: coi sàn tầng trệt ở cốt 0; tầng trệt đặt cao hơn hẳn thì cộng thêm cao độ của tầng.
 */
export const COLUMN_FOOT_M = 0.52;

/** Lệch tới mức này (mm) coi là chưa sửa: sai số đi vòng mét ↔ milimét. */
const SAME_MM = 1;
const same = (a: number, b: number): boolean => Math.abs(a - b) <= SAME_MM;

/** Tiết diện (mm) của hộp bao; cột tròn lấy đường kính trung bình hai cạnh. */
const sectionOf = ({ min, max }: BoundingBox, round: boolean): readonly [width: number, depth: number] => {
  const [width, depth] = [max.x - min.x, max.y - min.y];

  return round ? [(width + depth) / 2, (width + depth) / 2] : [width, depth];
};

/** Lượt đi. `footM` = phần chân thêm dưới sàn (0 = đứng trên sàn). */
export const columnNodeOf = (
  furniture: Furniture,
  levelNodeId: PascalNodeId,
  levelHeightMm: number,
  footM: number,
  yaw: number,
  material: string,
  originOf: (fields: Readonly<Record<string, unknown>>) => AppFrontOrigin,
): PascalColumnNode => {
  const round = furniture.variant === 'roundColumn';
  // Lược đồ Pascal đòi cạnh > 0: hộp suy biến thành que 1 mm thay vì mất nút (mất nút = lượt lưu đọc thành xoá).
  const [width, depth] = sectionOf(furniture.boundingBox, round).map((mm) => Math.max(1, mm) / 1000) as [number, number];
  const builtHeightMm = furniture.heightMm ?? levelHeightMm;

  return {
    ...PLAIN_COLUMN,
    object: 'node',
    id: toPascalId('column', furniture.id),
    type: 'column',
    name: 'Cột',
    parentId: levelNodeId,
    children: [],
    position: [furniture.centre.x / 1000, 0 - footM, furniture.centre.y / 1000],
    rotation: yaw + 0, // gộp -0 về 0
    crossSection: round ? 'round' : same(width * 1000, depth * 1000) ? 'square' : 'rectangular',
    height: builtHeightMm / 1000 + footM,
    radius: Math.min(width, depth) / 2,
    width,
    depth,
    slots: { shaft: furniture.slots?.['shaft'] ?? material },
    metadata: {
      appfront: originOf({
        kind: furniture.kind,
        boundingBox: furniture.boundingBox,
        ...(furniture.roomId === undefined ? {} : { roomId: furniture.roomId }),
        ...(furniture.variant === undefined ? {} : { variant: furniture.variant }),
        ...(furniture.heightMm === undefined ? {} : { heightMm: furniture.heightMm }),
        ...(furniture.liftMm === undefined ? {} : { liftMm: furniture.liftMm }),
        styleSlots: { shaft: material },
        footM,
        builtHeightMm,
      }),
    },
  };
};

/**
 * Trụ lan can: cột chạm một tường thấp cùng tầng (`isLowWall`) mà phía trên lộ thiên (`openSkyOf`) thì cao bằng tường ấy,
 * không vươn hết tầng rồi đứng trơ giữa trời. Chạy trên cảnh đã khớp tầng. Cột có chiều cao riêng (`heightMm`) giữ nguyên.
 */
export const lowerRailColumns = (nodes: Record<string, PascalNode>, graph: SpatialGraph, facadeRooms: readonly Room[]): void => {
  for (const furniture of graph.furniture) {
    const node = nodes[toPascalId('column', furniture.id)];
    const level = nodes[node?.parentId ?? ''];
    if (node?.type !== 'column' || level?.type !== 'level' || furniture.heightMm !== undefined) continue;
    const box = rectOfFurniture(furniture);
    const touched = graph.walls.filter(
      (wall) =>
        wall.levelId === furniture.levelId &&
        isLowWall(wall, facadeRooms) &&
        wallRects({ ...graph, walls: [wall] }, wall.levelId).some((rect) => rectsOverlap(box, rect, SAME_MM)),
    );
    if (touched.length === 0 || !openSkyOf(nodes, level)([node.position[0], node.position[2]])) continue;
    const builtHeightMm = Math.max(...touched.map((wall) => wall.heightMm));
    const origin = node.metadata?.appfront as AppFrontOrigin;

    nodes[node.id] = {
      ...node,
      height: builtHeightMm / 1000 - node.position[1],
      metadata: { ...node.metadata, appfront: { ...origin, fields: { ...origin.fields, builtHeightMm } } },
    };
  }
};

/**
 * Lượt về: hình của cột như đang thấy. Số chưa sửa trả đúng bản đã lưu (`stored`); kéo cỡ, dời, đổi chiều cao hay đổi
 * tròn ↔ vuông thì đọc từ nút. `null` = không lưu được: cột vẽ mới bằng công cụ của Pascal (đế, đầu cột, khung chống…
 * chưa có chỗ chứa) hoặc số đo hỏng.
 */
export const columnShapeOf = (
  node: PascalColumnNode,
  stored: BoundingBox | null,
  millimetresOf: (valueM: number) => number,
): Pick<Furniture, 'kind' | 'centre' | 'boundingBox' | 'variant' | 'heightMm' | 'liftMm'> | null => {
  const fields = node.metadata?.appfront?.fields ?? {};
  const read = (key: string): number | undefined => (typeof fields[key] === 'number' ? fields[key] : undefined);

  if (fields['kind'] !== 'column' || ![...node.position, node.rotation, node.height, node.radius, node.width, node.depth].every(Number.isFinite)) {
    return null;
  }

  const centre: Point = { x: millimetresOf(node.position[0]), y: millimetresOf(node.position[2]) };
  const wasRound = fields['variant'] === 'roundColumn';
  // Tám/mười sáu cạnh không có trên dây: giữ kiểu đã lưu (màn Pascal báo và đặt kiểu về như cũ).
  const round = node.crossSection === 'round' || (wasRound && node.crossSection !== 'square' && node.crossSection !== 'rectangular');
  const [width, depth] = round ? [node.radius * 2000, node.radius * 2000] : [node.width * 1000, node.depth * 1000];
  const [storedWidth, storedDepth] = stored === null ? [Number.NaN, Number.NaN] : sectionOf(stored, wasRound);
  const kept =
    stored !== null &&
    round === wasRound &&
    same(width, storedWidth) &&
    same(depth, storedDepth) &&
    same((stored.min.x + stored.max.x) / 2, centre.x) &&
    same((stored.min.y + stored.max.y) / 2, centre.y);
  const shownMm = millimetresOf(node.height - (read('footM') ?? 0));
  const heightMm = same(shownMm, read('builtHeightMm') ?? Number.NaN) ? read('heightMm') : Math.max(1, shownMm);
  const liftMm = read('liftMm');

  return {
    kind: 'column',
    centre,
    boundingBox: kept
      ? stored
      : {
          min: { x: centre.x - width / 2, y: centre.y - depth / 2 },
          max: { x: centre.x + width / 2, y: centre.y + depth / 2 },
        },
    ...(round ? { variant: 'roundColumn' } : {}),
    ...(heightMm === undefined ? {} : { heightMm: millimetres(heightMm) }),
    ...(liftMm === undefined ? {} : { liftMm: millimetres(liftMm) }),
  };
};
