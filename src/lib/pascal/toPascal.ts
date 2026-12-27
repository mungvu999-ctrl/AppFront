/**
 * AppFront → Pascal: đồ thị không gian thành cảnh `{ nodes, rootNodeIds }`.
 *
 * Chuyển **sáu** loại đối tượng — tầng, tường, cửa đi, cửa sổ, phòng, đồ nội thất —
 * thành **bảy** loại node, cộng hai node tổng hợp là khu đất và công trình. Một
 * phòng ra hai node: `zone` là khối không gian, `slab` là mặt sàn thật nhìn
 * thấy được. Trục định vị, kích thước và ghi chú **không** có loại node tương
 * ứng bên Pascal, nên chúng vào danh sách bỏ qua kèm lý do đọc được, chứ không
 * biến mất im lặng.
 *
 * ## Ba luật của file này
 *
 * 1. **Không đối tượng nào rơi không dấu vết.** Mọi thứ không sang được đều có
 *    một dòng trong `skipped`. Phép đếm `skipped.length + số node đã viết` phải
 *    khớp với số đối tượng vào — đó là điều bài kiểm đối chiếu.
 * 2. **Không ném lỗi.** Dữ liệu hỏng (toạ độ vô hạn, tầng không tồn tại) là
 *    chuyện thường của một bản vẽ đang dò dở, nên nó thành một dòng bỏ qua.
 *    Các hàm đơn vị của `domain/units` ném `RangeError` trên số không hữu hạn,
 *    nên mọi giá trị đều qua `isUsable` **trước** khi đổi đơn vị.
 * 3. **Mọi quy đổi đơn vị đi qua `domain/units`** (R-44). Không có `/ 1000` nào
 *    viết tay trong file này.
 */

import type { DesignAddition } from '@/api/schemas/designConcept';
import { describeUsage } from '@/domain/rooms/classify';
import { arcApex } from '@/domain/spatial/arc';
import type {
  Axis,
  Building,
  Furniture,
  FurnitureId,
  FurnitureKind,
  Level,
  Opening,
  Point,
  Room,
  RoomUsage,
  Segment,
  SpatialGraph,
  Wall,
} from '@/domain/spatial/types';
import { degrees, degreesToRadians, millimetres, millimetresToMetres } from '@/domain/units/types';
import { isGlassWall } from '@/domain/walls/glass';
import { isParapetWall } from '@/domain/walls/parapet';
import { FURNITURE_KIND_LABELS, WALL_KIND_LABELS } from '@/lib/commands/business/shared';
import { applyBuildx } from '@/pascal-page/realism/buildx';
import { EXTERIOR_SKIRTING, isDetailsEnabled } from '@/pascal-page/realism/details';

import { designAdditionsOf } from './designStyles';
import { ARCADE_COLUMN_MM, ARCADE_END_GAP_MM, arcadeArchOf, arcadeBaysOf, isArcadePier, isArcadeWall } from './arcade';
import { openTerraceCeilings } from './atticCeilings';
import { closeRoofGaps, cutAtticWalls } from './atticWalls';
import { isVoidRoom, openVoidFloors } from './voidFloors';
import { addCanopies } from './canopy';
import { COLUMN_FOOT_M, columnNodeOf, lowerRailColumns } from './columns';
import { dressFacade } from './facade';
import { addFlatRoofs } from './flatRoofs';
import { applyFloorTransforms, floorDisplayTransformsOf, pointBetweenFloors, type StackShift } from './floorAlignment';
import {
  CATALOG_MODELS,
  VARIANT_MODEL,
  isServerModel,
  modelSrcOf,
  thumbnailOf,
} from './furnitureCatalog';
import { bodyOfPascalId, BUILDING_NODE_ID, SITE_NODE_ID, toPascalId } from './ids';
import { expandKitchenRuns, isKitchenRunHost, KITCHEN_RUN_ID_PREFIX } from './kitchenRuns';
import { libRoles2Apply, libRoles2LampOf } from './libraryRoles2';
import { loggiaOpenSpansOf } from './loggiaRailing';
import { isAutoFaced, orientDetectedFurniture } from './orientDetected';
import { roofNodesOf } from './roofs';
import { insideOutline, swingDirectionOf } from './swingDirection';
import {
  ceilingNodesOf,
  floorMaterialOf,
  adoptedFurnitureIdOf,
  ruleAdoptedIdsOf,
  isGeneratedLightId,
  isGeneratedNodeId,
  lightOffIdOf,
  itemSlotsOf,
  MODEL_FOLDER_FIELD,
  adoptedPairOf,
  ADOPTED_FIT_FIELD,
  SHOWN_SIZE_FIELD,
  OUTLINE_PAINT_SLOT,
  lampInteractiveOf,
  GENERATED_DRESS_PREFIX,
  LOGGIA_RAILING_MM,
  RAILING_GLASS_REF,
  SCENE_MATERIALS,
  UNCONFIRMED_MATERIAL_REF,
  wallDressingOf,
} from './sceneDressing';
import { exteriorOf, SCENE_STYLE_MATERIALS, sceneStyleOf, type SceneStyle } from './sceneStyles';
import { facadeRoomsOf, railingFenceOf, windowLookOf, withLoggiaFacade, withStyleTrim } from './styleExterior';
import { clearStairWell, isStrayStair, stairGuardSpansOf, stairLinksOf, stairNodesOf, stairWellOf, type StairWell } from './stairs';
import { dressingOf, hostTopMm } from './sceneDressingRules';
import { furnishEmptyRooms } from './sceneFurnish';
import {
  classOf,
  LAYOUT_VERSION,
  PROV_FIELD,
  provenanceOf,
  REPAIR_FIELD,
  SCENE_LAYER_VERSION,
  type SceneLayerSummary,
  type SceneProvenance,
  type SceneRepair,
  type UnplacedItem,
} from './sceneLayer';
import { span } from '@/lib/perf/span';

import { layoutRoomOf, type MemberPose, type Pose } from './layoutSearch';
import {
  isUserExactModelId,
  isUserSeenModelId,
  itemFitOf,
  REAL_BACK_SHIFT_FIELD,
  REAL_FIT_FIELD,
  realFitModelIdOf,
  userModelFitOf,
  userSeenBaseIdOf,
} from './itemFit';
import { USER_SEEN_FIELD } from './toSpatial';
import {
  furnishingUsageOf,
  isNoiseSuggestion,
  isPlausibleStair,
  lShapedRunArms,
  orphanWallIds,
  weldWallEnds,
} from './structureFixes';
import { doorSwingRects, wallRects } from './placement';
import { planRectOf, ROOMSET_VERSION, roomSetKeysOf, type SetZone } from './roomSet';
import {
  addRoomSetMembers,
  contextRolesOf,
  finishRoomSet,
  isThinHob,
  isThinSink,
  modelFolderOf,
  roleOf,
  roomSetHiddenOf,
  roomSetMoveOf,
  roomSetRejectedOf,
  roomSetRoleOf,
  roomSetSwapOf,
  roomSetUniformOf,
  roomSetUnplaced,
  setRoomSetKeys,
  withoutOverlaps,
} from './sceneVariety';
import type {
  AppFrontOrigin,
  PascalDoorNode,
  PascalFenceNode,
  PascalItemNode,
  PascalLevelNode,
  PascalNode,
  PascalNodeId,
  PascalPoint2,
  PascalSiteNode,
  PascalSlabNode,
  PascalStructuralGridNode,
  PascalVec3,
  PascalWallNode,
  PascalWindowNode,
  PascalZoneNode,
  SkippedEntity,
  PascalSceneResult,
} from './types';

/** Số điểm tối thiểu để một đường bao là một đa giác. */
const MIN_OUTLINE_POINTS = 3;

/**
 * Khoảng lùi từ mép công trình ra mép khu đất, mét: khu đất là cái đế dưới ngôi nhà (nhận
 * bóng đổ, màu nền chủ đề `RENDER_LOOK_PALETTE.ground`), rộng hơn công trình 2,5 m mỗi phía.
 */
const SITE_MARGIN_M = 2.5;

/** Nửa cạnh khu đất khi bản vẽ chưa có hình học nào, mét — bằng mặc định của lược đồ Pascal. */
const SITE_FALLBACK_HALF_SIZE_M = 15;

/**
 * Chiều cao DANH NGHĨA của từng loại đồ nội thất, milimét.
 *
 * `Furniture` của AppFront chỉ lưu hộp bao mặt bằng, không lưu chiều cao. Bản
 * đầu vì thế đặt chiều cao 0 — và 0 không phải "chưa biết", nó là một hộp dày
 * 0 mm: `PreviewModel` (`nodes/item/renderer.tsx:521`) dựng
 * `boxGeometry [w, h, d]` nên đồ nội thất ra một tờ giấy không nhìn thấy.
 *
 * Bảng này là **số danh nghĩa, không phải số đo**, và nó không bao giờ đi
 * ngược về đồ thị: lượt về dựng lại hộp bao từ `metadata.appfront.boundingBox`
 * và `boxAround` chỉ đọc `dimensions[0]` với `dimensions[2]`
 * (`toSpatial.ts:294-302`), nên chiều cao bịa ở đây không thể nhiễm vào dữ
 * liệu người dùng.
 *
 * `stair` không có trong bảng: một thang chiếm trọn chiều cao tầng, và chiều
 * cao tầng thì đồ thị CÓ lưu — nên nó lấy số thật thay vì số danh nghĩa.
 */
// ponytail: chiều cao danh nghĩa theo loại. Ngày nào `Furniture` có `heightMm`
// thì bảng này biến mất và `heightOfFurniture` đọc thẳng trường ấy.
const FURNITURE_HEIGHT_MM: Readonly<Record<Exclude<FurnitureKind, 'stair' | 'column'>, number>> = {
  table: 750,
  chair: 850,
  bed: 500,
  wardrobe: 2000,
  kitchenCabinet: 850,
  sanitaryFixture: 800,
  washingMachine: 850,
  shower: 2000,
  other: 800,
};

/** Bề dày tấm sàn, mét — mặc định của chính lược đồ Pascal. */
const SLAB_THICKNESS_M = 0.05;

/** Một độ dài hữu hạn — điều kiện để được đổi sang mét mà không ném lỗi. */
const isUsable = (...values: readonly number[]): boolean => values.every(Number.isFinite);

/** Milimét sang mét, qua đúng cửa của `domain/units`. */
const metresOf = (valueMm: number): number => millimetresToMetres(millimetres(valueMm));

/**
 * Góc mặt bằng của AppFront thành góc quanh trục `y` của Pascal.
 *
 * Đảo dấu: Pascal dựng tường bằng `setFromAxisAngle(yAxis, -atan2(dz, dx))`,
 * nên một góc mặt bằng θ ngược chiều kim đồng hồ là `-θ` trong hệ của nó.
 */
const yawOf = (valueDeg: number): number => -degreesToRadians(degrees(valueDeg));

/** Siêu dữ liệu gốc của một đối tượng, phần mọi loại đều có. */
const originOf = (
  entity: { confidence: number; source: Building['source']; reviewed: boolean },
  fields?: Readonly<Record<string, unknown>>,
): AppFrontOrigin => ({
  confidence: entity.confidence,
  source: entity.source,
  reviewed: entity.reviewed,
  ...(fields === undefined ? {} : { fields }),
});

const skip = (id: string, kind: string, reason: string): SkippedEntity => ({ id, kind, reason });

/** Thêm trường vào `metadata.appfront.fields` (lớp cảnh v1); node chưa có `appfront` (đèn trần) thì mang khung trung tính. */
const withFields = <N extends PascalNode>(node: N, extra: Readonly<Record<string, unknown>>): N => {
  const origin: AppFrontOrigin = node.metadata?.appfront ?? {
    confidence: 1,
    source: 'ai',
    reviewed: false,
  };
  return {
    ...node,
    metadata: { ...node.metadata, appfront: { ...origin, fields: { ...origin.fields, ...extra } } },
  };
};

/** Món `roomset` đổi mẫu: ghi `prov.model` (đồ sinh giữ luật sinh; đồ AI mang prov hạng `ai`). */
const withRoomSetProv = <N extends PascalNode>(node: N, furnitureId: string): N => {
  const swap = roomSetSwapOf(furnitureId);
  if (swap === undefined) return node;
  const prov = (node.metadata?.appfront?.fields?.[PROV_FIELD] as SceneProvenance | undefined) ?? {
    cls: 'ai',
    rule: 'roomset',
    version: SCENE_LAYER_VERSION,
  };
  return withFields(node, {
    [PROV_FIELD]: {
      ...prov,
      model: { rule: 'roomset', version: ROOMSET_VERSION, from: swap.from },
    },
  });
};

/** Tư thế bộ chọn dời món tới (neo hoặc thành viên cụm, `roomSetMoveOf`), m; undefined = giữ chỗ đã lưu. */
const layoutPoseOf = (id: string): Pose | undefined => {
  const move = roomSetMoveOf(id);
  if (move === undefined) return undefined;
  return move.id === id ? move.to : move.members.find((m: MemberPose) => m.id === id)?.pose;
};

/**
 * Vòng 18 — BẢN SAO món ở tư thế dời (`pose` = tâm mặt bằng CỠ THẬT, m): hộp giữ cỡ (chữ ký bộ không đổi), dời theo tâm,
 * góc theo tư thế. Món dựng cỡ thật tựa tường (`REAL_BACK_SHIFT_FIELD`) có mẫu lệch khỏi tâm hộp `k` theo z cục bộ → tâm hộp
 * lùi `k` để mẫu đứng đúng tư thế; lượt về cộng lại `k` khi người dùng sửa → lưu đúng chỗ đang thấy. Không có tư thế →
 * trả chính món (không ghi gì khi chỉ mở dự án: hộp trong metadata khớp node).
 */
const layoutPlacedOf = (furniture: Furniture, levelHeightMm: number | undefined, usage: RoomUsage | undefined): Furniture => {
  // Đồ người dùng đã xác nhận / ghim mẫu không bao giờ tự dời (hợp đồng W2 §3), kể cả khi sổ lỡ trả tư thế.
  if (furniture.model !== undefined || (!furniture.id.startsWith(GENERATED_DRESS_PREFIX) && classOf(furniture) === 'human')) return furniture;
  const pose = layoutPoseOf(furniture.id);
  if (pose === undefined) return furniture;
  const folder = roomSetMoveOf(furniture.id)?.modelId;
  const { min, max } = furniture.boundingBox;
  // M18 LT4: hộp theo HƯỚNG MẪU ở tư thế mới — cạnh dài hộp theo cạnh dài mẫu (`to`, khung cục bộ). Bộ chọn có thể xoay
  // 90° món mà hộp AI đã lưu nằm ngang mẫu; giữ nguyên hộp thì hộp (khung chọn, `asset.dimensions`, lượt kéo-lưu) vuông góc
  // với mẫu thấy được → tủ áo lưu thành 0,6 × 2,1 m chĩa ra giữa phòng. Đổi rộng ↔ sâu giữ chữ ký bộ (cạnh ngắn/dài).
  const dims = folder === undefined ? undefined : CATALOG_MODELS[folder]?.dimensions;
  const w0 = max.x - min.x;
  const d0 = max.y - min.y;
  const swap = dims !== undefined && w0 !== d0 && dims[0] !== dims[2] && w0 > d0 !== dims[0] > dims[2];
  const w = swap ? d0 : w0;
  const d = swap ? w0 : d0;
  const backM =
    folder !== undefined && levelHeightMm !== undefined && roomSetUniformOf(furniture.id, folder) === 'real'
      ? (itemFitOf(
          folder,
          metresOf(w),
          metresOf(d),
          furniture.heightMm,
          levelHeightMm,
          false,
          'real',
          roomSetRoleOf(furniture.id) ?? roleOf(furniture, usage),
        )?.backShiftM ?? 0)
      : 0;
  const yaw = yawOf(pose.rot);
  const x = Math.round((pose.cx - backM * Math.sin(yaw)) * 1000);
  const y = Math.round((pose.cy - backM * Math.cos(yaw)) * 1000);
  // Tâm hộp giữ đúng độ lệch tâm-hộp ↔ `centre` đã lưu (thường 0).
  const bx = (min.x + max.x) / 2 + x - furniture.centre.x;
  const by = (min.y + max.y) / 2 + y - furniture.centre.y;
  return {
    ...furniture,
    centre: { x: millimetres(x), y: millimetres(y) },
    rotationDeg: degrees(pose.rot),
    boundingBox: {
      min: { x: millimetres(bx - w / 2), y: millimetres(by - d / 2) },
      max: { x: millimetres(bx + w / 2), y: millimetres(by + d / 2) },
    },
  };
};

/** `SceneRepair` rule `layout` của món đã dời (`placed` ≠ `furniture`), lý do = `LayoutMove.why` của bộ chọn. */
const layoutRepairOf = (furniture: Furniture, placed: Furniture): SceneRepair | undefined => {
  if (placed === furniture) return undefined;
  const at = (f: Furniture) => ({
    centre: f.centre,
    rotationDeg: f.rotationDeg,
    ...(f.roomId === undefined ? {} : { roomId: f.roomId }),
    boundingBox: f.boundingBox,
  });
  const moved = placed.centre.x !== furniture.centre.x || placed.centre.y !== furniture.centre.y;
  return {
    furnitureId: furniture.id,
    action: moved ? 'moved' : 'rotated',
    rule: 'layout',
    reasonVi: roomSetMoveOf(furniture.id)?.why ?? 'Dời chỗ để mẫu cỡ thật không cắt tường/đồ khác.',
    before: at(furniture),
    after: at(placed),
  };
};

/** Node của món đã dời: `SceneRepair` (rule `layout`) + `prov.layout`; giữ prov sẵn có (đồ sinh giữ luật sinh). */
const withLayout = <N extends PascalNode>(node: N, repair: SceneRepair | undefined): N => {
  if (repair === undefined) return node;
  const prov = (node.metadata?.appfront?.fields?.[PROV_FIELD] as SceneProvenance | undefined) ?? {
    cls: 'ai',
    rule: 'layout',
    version: SCENE_LAYER_VERSION,
  };
  return withFields(node, {
    [PROV_FIELD]: { ...prov, layout: { rule: 'layout', version: LAYOUT_VERSION } },
    [REPAIR_FIELD]: repair,
  });
};

/** Khung hộp gốc của món "chưa bố trí được" (`roomSetUnplaced`): id `DRESS-unplaced-<id>`, ẩn sẵn, chip bật được. */
export const UNPLACED_OUTLINE_PREFIX = `${GENERATED_DRESS_PREFIX}unplaced-`;

/** Vai nhúng trong id món sinh `DRESS-<vai>-…`. */
const roleInId = (id: string): string =>
  id.slice(GENERATED_DRESS_PREFIX.length).split('-')[0] ?? '';

/** Id chủ dài nhất nằm trong id món sinh (`DRESS-tableLamp-DRESS-nightstand-R-1` → `DRESS-nightstand-R-1`, không phải `R-1`). */
const hostIn = (id: string, pool: readonly string[]): string | undefined =>
  pool
    .filter((hostId) => hostId !== id && id.includes(hostId))
    .sort((a, b) => b.length - a.length)[0];

/** Họ luật chạy ở MỌI lượt (không phụ thuộc `furnish`/`additions`): id của chúng vắng mặt = phần tử gốc đã mất. */
const ALWAYS_RUN_PREFIXES = [
  `${GENERATED_DRESS_PREFIX}railing-`,
  `${GENERATED_DRESS_PREFIX}runLeg-`,
  KITCHEN_RUN_ID_PREFIX,
  lightOffIdOf(''),
];
const AI_ID_PREFIX = `${GENERATED_DRESS_PREFIX}ai-`;

/* -------------------------------------------------------------------------- */
/* Tầng.                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Phần cộng thêm để tầng rơi đúng cao độ AppFront lưu.
 *
 * Pascal **không** lưu cao độ tuyệt đối. Nó xếp chồng theo số thứ tự tăng dần:
 * `baseY = (cao độ đáy của tầng dưới + chiều cao tầng dưới) + baseElevation`
 * (`services/storey.js:62-70`). Muốn `baseY` ra đúng `elevationMm` thì phần
 * cộng thêm phải là **hiệu** giữa cao độ muốn có và đỉnh của tầng ngay dưới —
 * tầng thấp nhất lấy nguyên cao độ của chính nó vì dưới nó không có gì.
 *
 * Viết cách khác cũng được, nhưng phải viết: bỏ trống `baseElevation` là ngầm
 * tuyên bố các tầng khít nhau, và một công trình có tum hay tầng lửng sẽ trôi.
 */
const baseElevationsOf = (ordered: readonly Level[]): readonly number[] => {
  const offsets: number[] = [];
  let topOfLevelBelow = 0;

  for (const level of ordered) {
    const elevation = metresOf(level.elevationMm);

    offsets.push(elevation - topOfLevelBelow);
    topOfLevelBelow = elevation + metresOf(level.heightMm);
  }

  return offsets;
};

const levelNodeOf = (
  level: Level,
  baseElevation: number,
  children: readonly PascalNodeId[],
): PascalLevelNode => ({
  object: 'node',
  id: toPascalId('level', level.id),
  type: 'level',
  name: level.name,
  parentId: BUILDING_NODE_ID,
  children,
  level: level.order,
  baseElevation,
  height: metresOf(level.heightMm),
  // Không chép `order` và `elevationMm` vào đây: `level` và `baseElevation`
  // của chính node đã mang đủ hai thứ ấy, và lượt về tính lại bằng đúng luật
  // xếp chồng của Pascal. Chép thêm một bản là dựng hai nguồn sự thật có thể
  // cãi nhau — cùng lý do `AppFrontOrigin` không có trường `id`.
  metadata: {
    appfront: originOf(level, {
      ...(level.areaM2 === undefined ? {} : { areaM2: level.areaM2 }),
      ...(level.scaleMillimetresPerPixel === undefined
        ? {}
        : { scaleMillimetresPerPixel: level.scaleMillimetresPerPixel }),
    }),
  },
});

/* -------------------------------------------------------------------------- */
/* Tường và ô mở.                                                              */
/* -------------------------------------------------------------------------- */

/** Tên node tường trên cây Pascal — thiếu `name` thì Pascal tự điền "Wall" (A6). */
// Mã tường là khoá nội bộ (vd. W-000101FIXTURE0), không hiển thị: tên là loại + số thứ tự trong tầng.
const wallNodeNameOf = (wall: Wall, ordinal: number): string => {
  const kindLabel = WALL_KIND_LABELS[wall.kind];
  return `${kindLabel.charAt(0).toUpperCase()}${kindLabel.slice(1)} ${ordinal}`;
};

/**
 * Mặt nào của tường quay ra ngoài nhà, như `resolveWallSurfaceSides` của Pascal
 * (`core/src/lib/space-detection.ts:829-875`): từ điểm giữa trục lùi `dày/2 + 80 mm` về hai
 * phía theo pháp tuyến `perp(end - start)`; đúng một phía nằm trong phòng thì phía ấy là
 * `interior`. Pascal chỉ tự tính khi tường được sửa trong phiên, cảnh vừa nạp giữ `unknown`
 * → `cutaway` không ẩn bức nào (`wall-cutout-cache.ts:83-94`) và sơn ngoài luôn dán mặt sau.
 * Vách giữa hai phòng (cả hai phía trong) để trống như Pascal: vẫn đứng nguyên. Sân decking
 * tính là ngoài nhà, như `swingDirectionOf`.
 */
const wallSidesOf = (
  wall: Wall,
  rooms: readonly Room[],
): Pick<PascalWallNode, 'frontSide' | 'backSide'> => {
  const { start, end } = wall.centreline;
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  if (!(length > 0)) return {};
  const normal = { x: -(end.y - start.y) / length, y: (end.x - start.x) / length };
  const reach = wall.thicknessMm / 2 + 80;
  // Tường cong dò ở đỉnh cung (trung điểm dây − s·n), không ở trung điểm dây nằm ngoài thân tường.
  const mid = arcApex(start, end, wall.curveOffsetMm);
  const inside = (sign: number): boolean => {
    const p = { x: mid.x + normal.x * reach * sign, y: mid.y + normal.y * reach * sign };
    return rooms.some(
      (r) => r.levelId === wall.levelId && r.finish !== 'decking' && insideOutline(p, r.outline),
    );
  };
  const front = inside(1);
  const back = inside(-1);
  if (front === back) return {};
  return { frontSide: front ? 'interior' : 'exterior', backSide: back ? 'interior' : 'exterior' };
};

/**
 * Lan can lô gia: tường bao thẳng, không ô mở, một phía là phòng `loggia`, phía kia ngoài căn (không
 * phòng nào). Dò như `wallSidesOf`. Người dùng đã chọn tường kính thì giữ tường kính cao đủ tầng.
 */
export const isLoggiaRailing = (
  wall: Wall,
  rooms: readonly Room[],
  hasOpenings: boolean,
  parapetToo = false,
): boolean => {
  if ((wall.kind !== 'envelope' && !(parapetToo && isParapetWall(wall))) || hasOpenings || wall.curveOffsetMm || isGlassWall(wall))
    return false;
  const { start, end } = wall.centreline;
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  if (!(length > 0)) return false;
  const normal = { x: -(end.y - start.y) / length, y: (end.x - start.x) / length };
  const reach = wall.thicknessMm / 2 + 80;
  const mid = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
  const roomsAt = (sign: number): Room[] => {
    const p = { x: mid.x + normal.x * reach * sign, y: mid.y + normal.y * reach * sign };
    return rooms.filter((r) => r.levelId === wall.levelId && insideOutline(p, r.outline));
  };
  const [front, back] = [roomsAt(1), roomsAt(-1)];
  const loggia = (side: Room[]): boolean => side.some((r) => r.usage === 'loggia');
  return (loggia(front) && back.length === 0) || (loggia(back) && front.length === 0);
};

/** Sàn cao hơn mặt đất chưa tới mức này (mm) thì mép hiên chỉ là bậc thềm, không phải chỗ ngã. */
const GRADE_DROP_MM = 1000;
/** Bề dày tấm lan can ở mép không có tường để lấy số. */
const OPEN_RAILING_THICKNESS_MM = 100;

/**
 * Lan can kính 1,4 m thay chỗ tường bao lô gia, chỉ ở hiển thị: node tường thật giữ nguyên số đo
 * (lượt về đọc `height` của tường) nhưng ẩn; lan can là đồ sinh ra `DRESS-`, chỉ lưu khi người dùng sửa (thành đồ thật) hoặc xoá (`dressingOff`).
 * Phong cách khai `railing` (K19): lan can thanh đứng `fence` thay kính (`styleExterior.railingFenceOf`), `ground` = tầng thấp nhất.
 */
const railingNodeOf = (
  {
    anchor,
    levelId,
    start,
    end,
    thicknessMm,
  }: { anchor: string; levelId: Wall['levelId'] } & Segment & { thicknessMm: number },
  levelNodeId: PascalNodeId,
  levelHeightMm: number,
  style: SceneStyle,
  ground: boolean,
): PascalItemNode | PascalFenceNode => {
  const fence = railingFenceOf({ anchor, start, end }, levelNodeId, style, ground);
  if (fence !== null) return fence;
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  const half = { x: length / 2, y: thicknessMm / 2 };
  const node = itemNodeOf(
    {
      id: `${GENERATED_DRESS_PREFIX}railing-${anchor}` as FurnitureId,
      levelId,
      kind: 'other',
      centre: { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 },
      boundingBox: { min: { x: -half.x, y: -half.y }, max: { x: half.x, y: half.y } },
      rotationDeg: degrees((Math.atan2(end.y - start.y, end.x - start.x) * 180) / Math.PI),
      heightMm: millimetres(Math.min(LOGGIA_RAILING_MM, levelHeightMm)),
      confidence: 1,
      source: 'human',
      reviewed: true,
    } as Furniture,
    levelNodeId,
    levelHeightMm,
    style,
    undefined,
    0,
    'rectangular-carpet',
  );
  const slots = Object.fromEntries(
    Object.keys(node.slots ?? { a: '' }).map((key) => [key, RAILING_GLASS_REF]),
  );
  return {
    ...node,
    name: 'Lan can lô gia',
    slots,
    metadata: { ...node.metadata, generated: 'part' },
  };
};

/**
 * GĐ6 bền qua tải lại: tường bao (đúng một mặt ra ngoài nhà theo `wallSidesOf`) nhận phào chân
 * ngoài như tường vẽ mới (`realismWallDefaults`), dựng lại mỗi lần nạp nên không cần lưu về BE.
 * Vách giữa hai phòng (cả hai mặt trong) và tường thấp kính (không len) giữ nguyên. Pascal mỗi tường
 * chỉ một `skirting` → giữ len trong nhà của phong cách, mở `sides: 'both'` và gắn cỡ phào ngoài vào
 * `skirting.exterior` (luật vá scripts/realism/r9u-skirt-sides.mjs). Lượt về không đọc `skirting`: sửa
 * phào của một tường trong phiên không lưu được, tải lại thì về như cũ.
 */
const exteriorSkirtingOf = (
  wall: Wall,
  style: SceneStyle,
  rooms: readonly Room[],
): Pick<PascalWallNode, 'skirting'> => {
  const interior = wallDressingOf(wall, style).skirting;
  if (!isDetailsEnabled() || interior === undefined) return {};
  const { frontSide, backSide } = wallSidesOf(wall, rooms);
  if (frontSide !== 'exterior' && backSide !== 'exterior') return {};
  const { height, proud, profile } = EXTERIOR_SKIRTING;
  return { skirting: { ...interior, sides: 'both', exterior: { height, proud, profile } } };
};

const wallNodeOf = (
  wall: Wall,
  ordinal: number,
  levelNodeId: PascalNodeId,
  children: readonly PascalNodeId[],
  style: SceneStyle,
  rooms: readonly Room[],
): PascalWallNode => withStyleTrim(withLoggiaFacade({
  object: 'node',
  id: toPascalId('wall', wall.id),
  type: 'wall',
  name: wallNodeNameOf(wall, ordinal),
  parentId: levelNodeId,
  children,
  start: [metresOf(wall.centreline.start.x), metresOf(wall.centreline.start.y)],
  end: [metresOf(wall.centreline.end.x), metresOf(wall.centreline.end.y)],
  /* Cùng quy ước sagitta với máy chủ; mm → m là đủ vì (x, y) mặt bằng sang (x, z) Pascal không lật trục. */
  ...(wall.curveOffsetMm ? { curveOffset: metresOf(wall.curveOffsetMm) } : {}),
  thickness: metresOf(wall.thicknessMm),
  height: metresOf(wall.heightMm),
  ...wallSidesOf(wall, rooms),
  ...wallDressingOf(wall, style),
  ...exteriorSkirtingOf(wall, style, rooms),
  // W3a — khe của phong cách (chưa sơn): lượt về chỉ ghi `Wall.paint` cho mặt khác cái này.
  metadata: {
    appfront: originOf(wall, {
      kind: wall.kind,
      styleSlots: wallDressingOf({ kind: wall.kind, heightMm: wall.heightMm }, style).slots,
    }),
  },
}, wall, rooms, style), style);

/**
 * Vị trí ô mở trong hệ toạ độ của tường.
 *
 * AppFront đo mép **trái** và mép **dưới**; Pascal đọc **tâm** ở cả hai trục.
 * Một nửa kích thước là toàn bộ chỗ khác nhau, và nó chỉ được cộng ở đây.
 */
const openingPositionOf = (opening: Opening): PascalVec3 => [
  metresOf(opening.offsetMm + opening.widthMm / 2),
  metresOf(opening.sillHeightMm + opening.heightMm / 2),
  0,
];

/**
 * Góc hé cánh bản lề (30°): đủ để cửa đọc ra là cửa, không phải mảng tường. 70° cũ để cánh 0,8 m
 * chìa ~0,75 m vào phòng; ở chế độ "Tường: cắt" (cắt 1 m) nó thành tấm đứng chéo giữa phòng —
 * lỗi "cửa xoay lệch" người chấm bench-3d r3 nêu ở 24 ca, dù phía mở đúng luật ở 399/411 cửa.
 */
const DOOR_SWING_ANGLE = Math.PI / 6;

/**
 * Cách mở cánh của AppFront, diễn sang các trường rời của Pascal. Mọi trường
 * khai đích danh vì `setScene` không áp mặc định của lược đồ. Cửa bản lề hé
 * bằng `swingAngle`; `operationState` chỉ cửa trượt đọc (R1-5c). Swing
 * `'fixed'` trên cửa đi là ô trống bộ chuyển đổi để lại → `openingKind:'opening'`.
 */
const doorLeafOf = (
  opening: Opening,
  swingDirection: 'inward' | 'outward' = 'inward',
): Pick<
  PascalDoorNode,
  | 'doorType'
  | 'hingesSide'
  | 'leafCount'
  | 'openingKind'
  | 'swingAngle'
  | 'swingDirection'
  | 'operationState'
  | 'slideDirection'
> => {
  // H4 — "Đổi hướng mở" đã lưu: cánh bản lề sang mặt kia của luật, cửa lùa lùa sang phải.
  const flipped = opening.reversed === true;
  const hinged = {
    doorType: 'hinged',
    leafCount: 1,
    hingesSide: 'left',
    openingKind: 'door',
    swingAngle: DOOR_SWING_ANGLE,
    swingDirection: flipped ? (swingDirection === 'inward' ? 'outward' : 'inward') : swingDirection,
    operationState: 0,
  } as const;
  switch (opening.swing) {
    case 'double':
      // Pascal chỉ vẽ hai cánh khi `doorType` là `double`/`french` (`door-system.tsx`); `hinged` bỏ qua `leafCount`.
      return { ...hinged, doorType: 'double', leafCount: 2 };
    case 'sliding':
      return opening.doorStyle === 'folding'
        ? { ...hinged, doorType: 'folding', leafCount: 4, swingAngle: 0, operationState: 0.65 }
        : {
            ...hinged,
            doorType: opening.doorStyle ?? 'sliding',
            swingAngle: 0,
            operationState: 0.5,
            slideDirection: flipped ? 'right' : 'left',
          };
    case 'right':
      return { ...hinged, hingesSide: 'right' };
    case 'fixed':
      return { ...hinged, openingKind: 'opening', swingAngle: 0 };
    default:
      return hinged;
  }
};

/** Cách mở cánh cửa sổ: trượt, cánh đơn theo bên bản lề, hai cánh kiểu Pháp, hoặc kính cố định. */
const windowStyleOf = (
  opening: Opening,
): Pick<PascalWindowNode, 'openingKind' | 'windowType' | 'casementStyle' | 'hingesSide'> => {
  const fixed = {
    openingKind: 'window',
    windowType: 'fixed',
    casementStyle: 'single',
    hingesSide: 'left',
  } as const;
  switch (opening.swing) {
    case 'sliding':
      return { ...fixed, windowType: 'sliding' };
    case 'left':
    case 'right':
      return { ...fixed, windowType: 'casement', hingesSide: opening.swing };
    case 'double':
      return { ...fixed, windowType: 'casement', casementStyle: 'french' };
    default:
      return fixed;
  }
};

export const openingNodeOf = (
  opening: Opening,
  wallNodeId: PascalNodeId,
  swingDirection: 'inward' | 'outward' = 'inward',
  style: SceneStyle = sceneStyleOf(undefined),
  facesOut = false,
): PascalDoorNode | PascalWindowNode => {
  const shared = {
    object: 'node',
    id: toPascalId(opening.kind, opening.id),
    parentId: wallNodeId,
    wallId: wallNodeId,
    position: openingPositionOf(opening),
    rotation: [0, 0, 0],
    width: metresOf(opening.widthMm),
    height: metresOf(opening.heightMm),
    // `ruleSwing`: hướng luật cho (`swingDirectionOf`) — lượt về so với nó để biết người dùng có đảo không (H4).
    metadata: { appfront: originOf(opening, { swing: opening.swing, ruleSwing: swingDirection }) },
  } as const;

  return opening.kind === 'door'
    ? { ...shared, type: 'door', ...doorLeafOf(opening, swingDirection), slots: exteriorOf(style).doorSlots }
    : { ...shared, type: 'window', ...windowStyleOf(opening), ...windowLookOf(opening, style, facesOut) };
};

/* -------------------------------------------------------------------------- */
/* Phòng và đồ nội thất.                                                            */
/* -------------------------------------------------------------------------- */

/**
 * Tấm sàn của một phòng, dựng từ đúng đường bao mà `zone` dùng.
 *
 * Hai node cho một phòng không phải trùng lặp: `zone` là khối không gian —
 * Pascal đọc nó để đếm phòng, gán công năng, tính thể tích — còn `slab` là vật
 * thể có mặt để nhìn và để đặt đồ lên. Bỏ `slab` thì bản vẽ có phòng mà không
 * có nền.
 */
const slabNodeOf = (room: Room, levelNodeId: PascalNodeId, style: SceneStyle): PascalSlabNode => ({
  object: 'node',
  id: toPascalId('slab', room.id),
  type: 'slab',
  parentId: levelNodeId,
  polygon: room.outline.map((point): PascalPoint2 => [metresOf(point.x), metresOf(point.y)]),
  holes: [],
  holeMetadata: [],
  elevation: 0,
  thickness: SLAB_THICKNESS_M,
  recessed: false,
  autoFromWalls: false,
  // Khai đích danh — xem `PascalSlabNode.slots`; quy tắc chọn ở `sceneDressing.ts`.
  slots: { surface: floorMaterialOf(room, style) },
  // W3a — phong cách + mặt sàn nó cho (chưa đè): lượt về chỉ ghi `finish`/`floorMaterial` khi sàn khác cái này.
  metadata: {
    appfront: originOf(room, {
      usage: room.usage,
      style: style.id,
      styleSurface: floorMaterialOf(
        { usage: room.usage, ...(room.finish === undefined ? {} : { finish: room.finish }) },
        style,
      ),
    }),
  },
});

/**
 * Phòng thành `zone`. `occupancy`/`ceilingHeight` phải ghi tay: vắng thì lược đồ
 * Pascal điền `''`/2,7 m, và bảng "Diện tích phòng" gom mọi phòng vào "Chưa đặt
 * công năng" với chiều cao sai (23R-A-014/020). `Room` không có số phòng nên
 * `roomNumber` để mặc định.
 */
const zoneNodeOf = (
  room: Room,
  levelNodeId: PascalNodeId,
  levelHeightMm: number,
): PascalZoneNode => ({
  object: 'node',
  id: toPascalId('zone', room.id),
  type: 'zone',
  name: room.name,
  parentId: levelNodeId,
  polygon: room.outline.map((point): PascalPoint2 => [metresOf(point.x), metresOf(point.y)]),
  spaceRole: 'room',
  boundaryWallIds: room.wallIds.map((wallId) => toPascalId('wall', wallId)),
  occupancy: describeUsage(room.usage),
  ceilingHeight: metresOf(levelHeightMm),
  metadata: {
    appfront: originOf(room, { usage: room.usage, areaM2: room.areaM2 }),
  },
});

/** Độ dài tối đa của nhãn trục trong lược đồ Pascal (`structural-grid.ts`). */
const GRID_LABEL_MAX = 12;

const gridNodeOf = (axis: Axis, levelNodeId: PascalNodeId): PascalStructuralGridNode => ({
  object: 'node',
  id: toPascalId('structural-grid', axis.id),
  type: 'structural-grid',
  parentId: levelNodeId,
  start: [metresOf(axis.line.start.x), metresOf(axis.line.start.y)],
  end: [metresOf(axis.line.end.x), metresOf(axis.line.end.y)],
  label: axis.label.trim().slice(0, GRID_LABEL_MAX) || '?',
  showStartBubble: true,
  showEndBubble: true,
  metadata: { appfront: originOf(axis, { direction: axis.direction, label: axis.label }) },
});

/** Chiều cao dựng hình của một món đồ, mét: thang và cột lấy chiều cao tầng, còn lại lấy bảng. */
const heightOfFurniture = (furniture: Furniture, levelHeightMm: number): number =>
  furniture.kind === 'stair' || furniture.kind === 'column'
    ? metresOf(levelHeightMm)
    : metresOf(furniture.heightMm ?? FURNITURE_HEIGHT_MM[furniture.kind]);

/** Phòng mà tủ thiết bị (`kitchenCabinet`/`cabinet`: máy giặt, máy sấy…) dựng thành máy giặt; bếp giữ mô hình cũ. */
const WASHER_ROOM_USAGES: ReadonlySet<RoomUsage> = new Set(['bathroom', 'utility']);

/**
 * Thư mục mô hình Pascal cho một món đồ theo phong cách (J7, `sceneVariety.ts`);
 * `null` = không có mô hình (thang) → chỗ giữ chỗ `asset://`.
 */
const furnitureFolderOf = (
  furniture: Furniture,
  style: SceneStyle,
  usage: RoomUsage | undefined,
): string | null =>
  furniture.kind === 'kitchenCabinet' &&
  furniture.variant === 'cabinet' &&
  usage !== undefined &&
  WASHER_ROOM_USAGES.has(usage)
    ? 'washing-machine'
    : modelFolderOf(furniture, style, usage);

/**
 * Thảm phải nằm trong phòng của nó: có `roomId` thì phòng ấy phải dựng được và chứa tâm thảm; không có thì
 * tâm phải trong một phòng cùng tầng. Phòng thiếu (BE chưa dò ra phòng khách) / AI đặt lệch → thảm "lạc"
 * nằm trên nền trống ngoài nhà (04/11, ba tấm quanh f-22).
 */
const isStrayRug = (f: Furniture, rooms: readonly Room[]): boolean => {
  const role = roleOf(f);
  if (role !== 'rug' && role !== 'roundRug') return false;
  const homes =
    f.roomId === undefined
      ? rooms.filter((r) => r.levelId === f.levelId)
      : rooms.filter((r) => r.id === f.roomId);
  return !homes.some((r) => insideOutline(f.centre, r.outline));
};
/** Tâm `p` nằm trong mặt bằng (đã xoay) của `host`. */
const coversPoint = (host: Furniture, p: { readonly x: number; readonly y: number }): boolean => {
  const t = (host.rotationDeg * Math.PI) / 180;
  const dx = p.x - host.centre.x;
  const dy = p.y - host.centre.y;
  const b = host.boundingBox;
  return (
    Math.abs(dx * Math.cos(t) + dy * Math.sin(t)) <= (b.max.x - b.min.x) / 2 &&
    Math.abs(-dx * Math.sin(t) + dy * Math.cos(t)) <= (b.max.y - b.min.y) / 2
  );
};

/**
 * Dãy tủ bếp dưới (vai trò `counter`) có chậu mỏng nằm trên → dựng bằng mẫu của variant `sink` (dãy bếp
 * có chậu; realism: `kitchen-sink-gen` khoét lỗ mặt đá). Chỉ đổi mẫu, không đổi variant (variant lưu
 * ngược ra). Chậu mỏng tự nó co về 20 mm, nằm khuất trong tủ.
 * ponytail: chậu luôn ở giữa mô-đun, không theo tâm chậu trên bản vẽ — tách mô-đun nếu bản vẽ đặt chậu lệch.
 */
const sinkFolderOf = (
  counter: Furniture,
  all: readonly Furniture[],
  usageOf: (f: Furniture) => RoomUsage | undefined,
): string | undefined =>
  counter.kind === 'kitchenCabinet' &&
  roleOf(counter, usageOf(counter)) === 'counter' &&
  all.some(
    (s) =>
      s !== counter &&
      s.levelId === counter.levelId &&
      isThinSink(s) &&
      coversPoint(counter, s.centre),
  )
    ? VARIANT_MODEL.sink?.folder
    : undefined;

/** Mặt bếp mỏng: độ nâng = mặt đá của tủ bếp dưới (vai trò `counter`) chứa tâm nó; không có tủ thì 0 (sàn). */
const counterTopMmOf = (
  hob: Furniture,
  all: readonly Furniture[],
  style: SceneStyle,
  usageOf: (f: Furniture) => RoomUsage | undefined,
): number => {
  if (!isThinHob(hob)) return 0;
  const host = all.find(
    (h) =>
      h !== hob &&
      h.levelId === hob.levelId &&
      h.kind === 'kitchenCabinet' &&
      roleOf(h, usageOf(h)) === 'counter' &&
      coversPoint(h, hob.centre),
  );
  return host === undefined ? 0 : Math.round(hostTopMm(host, style, usageOf(host)));
};

const SWAPPED_MODEL_SRC = /^\/items\/([a-z0-9_-]+)\/model\.glb$/;

/** Bản sao món bỏ `model` (exactOptionalPropertyTypes không cho gán `undefined`). */
const withoutModel = (f: Furniture): Furniture => {
  const copy = { ...f };
  delete copy.model;
  return copy;
};

const itemNodeOf = (
  furniture: Furniture,
  levelNodeId: PascalNodeId,
  levelHeightMm: number,
  style: SceneStyle,
  usage?: RoomUsage,
  /** Độ nâng khi cả món lẫn variant không có `liftMm` (mặt bếp trên mặt đá). */
  baseLiftMm = 0,
  /** Mẫu thay cho mẫu tự chọn (dãy tủ có chậu mỏng nằm trên). `null` = bộ chọn đã từ chối mọi mẫu (khung giữ chỗ), không chọn lại. */
  folderOverride?: string | null,
  /** Cặp nhận: khớp đúng hộp bao + `heightMm` từng trục (hộp là cỡ nhìn thấy lúc lưu, kể cả khi người dùng co giãn). */
  exactFit = false,
): PascalItemNode => {
  const label = FURNITURE_KIND_LABELS[furniture.kind];
  const widthM = metresOf(furniture.boundingBox.max.x - furniture.boundingBox.min.x);
  const depthM = metresOf(furniture.boundingBox.max.y - furniture.boundingBox.min.y);
  // Mẫu đã đổi (thẻ "Đổi mẫu") vẫn khớp hộp bao theo thư mục của nó; `asset.id/src` giữ `model`.
  const swappedFolder = furniture.model?.src.match(SWAPPED_MODEL_SRC)?.[1];
  const folder =
    furniture.model === undefined
      ? folderOverride === undefined
        ? furnitureFolderOf(furniture, style, usage)
        : folderOverride
      : swappedFolder !== undefined &&
          Object.prototype.hasOwnProperty.call(CATALOG_MODELS, swappedFolder)
        ? swappedFolder
        : null;
  const model =
    folder === null
      ? null
      : {
          folder,
          liftMm:
            furniture.variant === undefined ? undefined : VARIANT_MODEL[furniture.variant]?.liftMm,
        };

  // Khớp mô hình vào hộp bao CỤC BỘ bằng `asset.scale` (`itemFitOf`, itemFit.ts) — `node.scale` phải giữ
  // [1, 1, 1] vì lượt về đọc lệch khỏi 1 là "người dùng vừa kéo" (toSpatial `isUnscaled`).
  // `asset.id` cũng giữ nguyên `appfront-<kind>`: đổi nó là lượt về sinh `model` (R1-3b).
  // Mẫu concept roomSet giữ dù lệch tỉ lệ hộp → co đều (không kéo giãn từng trục), kể cả khi thư mục đến qua vai ngữ cảnh
  // (`folderOverride` = kết quả modelFolderOf của chính món). Chỉ khi thư mục dựng ĐÚNG là quyết định co đều của sổ:
  // mẫu khác (chậu mỏng, mẫu luật đã lưu, món có `model`) giữ phép khớp cũ (Codex M16-3 #1).
  const setUniform =
    model !== null && furniture.model === undefined && roomSetUniformOf(furniture.id, model.folder);
  // Cặp nhận đã lưu cỡ nhìn thấy + tâm đã gồm độ áp lưng: không dựng CỠ THẬT lần nữa (áp lưng hai lần = trôi mỗi lượt lưu).
  const uniform = exactFit && setUniform === 'real' ? false : setUniform;
  // LF2: mẫu NGƯỜI DÙNG (hậu tố `model.id`) dựng bằng đúng phép thẻ "Đổi mẫu" dùng trong phiên (`userModelFitOf`).
  const userModel = furniture.model !== undefined && isUserSeenModelId(furniture.model.id);
  const fit =
    model === null
      ? null
      : userModel
        ? userModelFitOf(model.folder, furniture.boundingBox, furniture.heightMm, levelHeightMm, exactFit)
        : itemFitOf(
          model.folder,
          widthM,
          depthM,
          furniture.heightMm,
          levelHeightMm,
          exactFit,
          uniform,
          // Codex M17-3 #2: cùng vai hiệu lực như roomSet.realRectOf (áp lưng tường của mẫu dựng sẵn).
          uniform === 'real'
            ? (roomSetRoleOf(furniture.id) ?? roleOf(furniture, usage))
            : undefined,
        );
  const heightM = fit?.heightM ?? heightOfFurniture(furniture, levelHeightMm);
  const liftMm = furniture.liftMm ?? model?.liftMm ?? baseLiftMm;
  const liftM = metresOf(liftMm);
  // Khe phong cách cho, rồi khe người dùng đã sơn đè lên (W3b `Furniture.slots`).
  const styleSlots = fit === null ? {} : itemSlotsOf(fit.folder, style);
  const wholePaint =
    styleSlots?.[OUTLINE_PAINT_SLOT] === undefined
      ? furniture.slots?.[OUTLINE_PAINT_SLOT]
      : undefined;
  const slots = {
    ...styleSlots,
    ...(wholePaint === undefined
      ? {}
      : Object.fromEntries(Object.keys(styleSlots ?? {}).map((slot) => [slot, wholePaint]))),
    ...furniture.slots,
  };
  const lampOf =
    fit === null
      ? undefined
      : (libRoles2LampOf(furniture, style) ?? lampInteractiveOf(fit.folder, style));

  return {
    object: 'node',
    id: toPascalId('item', furniture.id),
    type: 'item',
    name: label,
    parentId: levelNodeId,
    ...(Object.keys(slots).length === 0 ? {} : { slots }),
    // Đồ trần (pendant) tạm đặt dưới tầng ở độ cao `lift`; T16 lo trần.
    position: [metresOf(furniture.centre.x), liftM, metresOf(furniture.centre.y)],
    rotation: [0, yawOf(furniture.rotationDeg), 0],
    scale: [1, 1, 1],
    asset: {
      id: furniture.model === undefined ? `appfront-${furniture.kind}` : userSeenBaseIdOf(furniture.model.id),
      category: furniture.kind,
      name: label,
      thumbnail: fit === null ? '' : thumbnailOf(fit.folder),
      // `asset://…` là dạng nội bộ mà `AssetUrl` nhận (`schema/asset-url.js`);
      // chỉ còn `stair` dùng nó làm chỗ giữ chỗ — chưa có mô hình thang (ngoài C2).
      // Mẫu máy chủ lưu đường `/items/<id>/…`; URL thật là URL ký mới của lượt mở này.
      src:
        fit !== null && isServerModel(fit.folder)
          ? modelSrcOf(fit.folder)
          : (furniture.model?.src ??
            (fit === null ? `asset://appfront/${furniture.kind}` : modelSrcOf(fit.folder))),
      // Mẫu người dùng: cỡ hiển thị (như thẻ "Đổi mẫu" đặt) — co giãn rồi lưu thì lượt về lưu đúng cỡ đang thấy.
      dimensions: userModel && fit !== null ? fit.shownM : [widthM, heightM, depthM],
      ...(fit === null ? {} : { offset: fit.offset, rotation: fit.rotation, scale: fit.scale }),
      // Đèn của bản vẽ (cây/bàn/trần/tường) phát sáng thật, bật sẵn, theo phong cách.
      ...(lampOf === undefined ? {} : { interactive: lampOf }),
    },
    metadata: {
      appfront: originOf(furniture, {
        kind: furniture.kind,
        boundingBox: furniture.boundingBox,
        ...(furniture.roomId === undefined ? {} : { roomId: furniture.roomId }),
        // W3b: lượt về chỉ ghi khe / độ cao / độ nâng khác những số này — cảnh chưa chạm thì không đổi.
        rotationDeg: furniture.rotationDeg,
        ...(isAutoFaced(furniture) ? { autoFacing: true } : {}),
        styleSlots,
        styleLiftMm: liftMm,
        ...(furniture.variant === undefined ? {} : { variant: furniture.variant }),
        ...(furniture.heightMm === undefined ? {} : { heightMm: furniture.heightMm }),
        ...(furniture.liftMm === undefined ? {} : { liftMm: furniture.liftMm }),
        // M18 LA/LF2: mẫu người dùng (hậu tố `model.id`) → lượt về giữ hậu tố.
        ...(userModel ? { [USER_SEEN_FIELD]: true } : {}),
        ...(uniform === 'real' && fit !== null && fit.backShiftM !== 0
          ? { [REAL_BACK_SHIFT_FIELD]: fit.backShiftM }
          : {}),
        // Món AI cỡ thật: mẫu + cỡ hiển thị, để lượt về lưu đúng cỡ ấy khi người dùng sửa món (Codex M17-2 #3).
        ...(uniform === 'real' && fit !== null && !furniture.id.startsWith(GENERATED_DRESS_PREFIX)
          ? { [REAL_FIT_FIELD]: { folder: fit.folder, shownM: fit.shownM } }
          : {}),
        // Món sinh: mẫu đang dựng, để lượt về lưu đúng mẫu ấy khi món được nhận (`toSpatial`: `MODEL_FOLDER_FIELD` khi lưu, `SHOWN_SIZE_FIELD` trong `seenSizeM`).
        ...(fit !== null &&
        furniture.model === undefined &&
        furniture.id.startsWith(GENERATED_DRESS_PREFIX)
          ? { [MODEL_FOLDER_FIELD]: fit.folder, [SHOWN_SIZE_FIELD]: fit.shownM }
          : {}),
      }),
    },
  };
};

/** C6 — viền đồ chưa xác nhận: tấm phẳng 4 mm, vật liệu bán trong suốt. */
const SUGGESTED_OUTLINE_MM = 4;
export const SUGGESTED_OUTLINE_PREFIX = `${GENERATED_DRESS_PREFIX}suggested-`;

/**
 * C6 — đồ `suggested` không dựng khối 3D: thay bằng tấm phẳng mờ phủ mặt bằng hộp bao để người dùng
 * thấy chỗ máy chưa nhận ra. Id `DRESS-` (lượt về bỏ qua), không `roomId` (không nhận nuôi được).
 */
const suggestedOutlineOf = (
  furniture: Furniture,
  levelNodeId: PascalNodeId | undefined,
  levelHeightMm: number | undefined,
  style: SceneStyle,
  /** Vòng 18: khung hộp gốc của món chưa bố trí được dùng cùng tấm mỏng, khác tiền tố/nhãn. */
  prefix = SUGGESTED_OUTLINE_PREFIX,
  suffix = ' (chưa xác nhận)',
): PascalItemNode | null => {
  if (levelNodeId === undefined || levelHeightMm === undefined) return null;
  const { centre, rotationDeg, boundingBox: b } = furniture;
  if (!isUsable(centre.x, centre.y, rotationDeg, b.min.x, b.min.y, b.max.x, b.max.y)) return null;
  const { levelId, kind, confidence, source, reviewed } = furniture;
  const node = itemNodeOf(
    {
      ...{ levelId, kind, centre, rotationDeg, boundingBox: b, confidence, source, reviewed },
      id: `${prefix}${furniture.id}` as FurnitureId,
      heightMm: millimetres(SUGGESTED_OUTLINE_MM),
    },
    levelNodeId,
    levelHeightMm,
    style,
    undefined,
    0,
    'rectangular-carpet',
  );
  const slots = Object.fromEntries(
    Object.keys(node.slots ?? { a: '' }).map((key) => [key, UNCONFIRMED_MATERIAL_REF]),
  );
  const [widthM, , depthM] = node.asset.dimensions;
  return {
    ...node,
    name: `${node.name}${suffix}`,
    slots,
    // Tấm mỏng do `asset.scale`; `dimensions` mang chiều cao thật để ô Cao của thẻ đọc đúng món đồ, không phải 4 mm.
    asset: {
      ...node.asset,
      dimensions: [widthM, heightOfFurniture(furniture, levelHeightMm), depthM],
    },
    metadata: { ...node.metadata, generated: 'part', unconfirmed: true },
  };
};

/**
 * V1 — node thật của dãy tủ chữ L dựng theo nhánh dài: mô hình dời bằng `asset.offset` (hộp không
 * xoay nên khung riêng = mặt bằng), còn `position` và hộp bao trong metadata giữ đúng món đồ gốc
 * để lượt về không thấy gì đổi.
 */
const longArmNodeOf = (
  furniture: Furniture,
  arm: Pick<Furniture, 'centre'>,
  armNode: PascalItemNode,
): PascalItemNode => {
  const [ox, oy, oz] = armNode.asset.offset ?? [0, 0, 0];
  const origin = armNode.metadata?.appfront;

  return {
    ...armNode,
    position: [metresOf(furniture.centre.x), armNode.position[1], metresOf(furniture.centre.y)],
    asset: {
      ...armNode.asset,
      offset: [
        ox + metresOf(arm.centre.x - furniture.centre.x),
        oy,
        oz + metresOf(arm.centre.y - furniture.centre.y),
      ],
    },
    ...(origin === undefined
      ? {}
      : {
          metadata: {
            ...armNode.metadata,
            appfront: {
              ...origin,
              fields: { ...origin.fields, boundingBox: furniture.boundingBox },
            },
          },
        }),
  };
};

/* -------------------------------------------------------------------------- */
/* Lượt đổi.                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Đổi cả đồ thị sang một cảnh Pascal.
 *
 * Không đọc store, không chạm mạng, không ném lỗi: cùng một đồ thị vào thì
 * cùng một cảnh ra, kể cả khi đồ thị có tham chiếu gãy.
 */
/**
 * Đường bao khu đất, tính từ chính hình học đã dựng.
 *
 * Bắt buộc phải có: `setScene` không parse qua zod nên mặc định `.default()`
 * của lược đồ không bao giờ được áp, và bộ vẽ khu đất trả `null` — **bỏ luôn
 * cả cây con, im lặng** — khi không dựng được đường bao
 * (`nodes/dist/site/renderer.js:293`). Mặc định của lược đồ là ô vuông 30×30
 * quanh gốc, nhỏ hơn nhiều công trình thật, nên không mượn được.
 */
const sitePolygonOf = (nodes: Record<PascalNodeId, PascalNode>): PascalSiteNode['polygon'] => {
  const xs: number[] = [];
  const zs: number[] = [];

  for (const node of Object.values(nodes)) {
    if (node.type === 'wall') {
      xs.push(node.start[0], node.end[0]);
      zs.push(node.start[1], node.end[1]);
    } else if (node.type === 'zone') {
      for (const [x, z] of node.polygon) {
        xs.push(x);
        zs.push(z);
      }
    }
  }

  if (xs.length === 0 || zs.length === 0) {
    const half = SITE_FALLBACK_HALF_SIZE_M;
    return {
      type: 'polygon',
      points: [
        [-half, -half],
        [half, -half],
        [half, half],
        [-half, half],
      ],
    };
  }

  const minX = Math.min(...xs) - SITE_MARGIN_M;
  const maxX = Math.max(...xs) + SITE_MARGIN_M;
  const minZ = Math.min(...zs) - SITE_MARGIN_M;
  const maxZ = Math.max(...zs) + SITE_MARGIN_M;

  return {
    type: 'polygon',
    points: [
      [minX, minZ],
      [maxX, minZ],
      [maxX, maxZ],
      [minX, maxZ],
    ],
  };
};

export const toPascalScene = (
  graph: SpatialGraph,
  {
    style = sceneStyleOf(undefined),
    furnish = 'off',
    additions = [],
    repairs,
    relayout = true,
    stackShifts,
  }: {
    readonly style?: SceneStyle;
    /** Đồ tự bày (bày phòng trống + bày biện) — mặc định tắt: cảnh chỉ có đồ của bản vẽ (C1). */
    readonly furnish?: 'off' | 'on';
    /** AID-01 — đồ AI bổ sung của concept đang dùng: đồ sinh ra như đồ tự bày, chạy cả khi `furnish: 'off'`. */
    readonly additions?: readonly DesignAddition[];
    /** Sửa cảnh cho đồ AI chưa xác nhận (làn sửa cảnh tính): chỉ GHI lên node đồ (`fields.repair`), không tính ở đây. */
    readonly repairs?: ReadonlyMap<FurnitureId, SceneRepair>;
    /**
     * M19 — thang dời chỗ T1–T3 (vòng 18). `false` = CHỈ chọn mẫu, không món nào bị dời: dùng cho cảnh "đích hoàn tác"
     * (`touchedTargetFor`), nơi node phải đứng ĐÚNG dữ liệu đã lưu. Bật thì một vị trí do máy dời sẽ bị Ctrl+Z ghi vào
     * dữ liệu của món, tức là máy sửa dữ liệu sau lưng người dùng.
     */
    readonly relayout?: boolean;
    readonly stackShifts?: ReadonlyMap<string, StackShift>; // NHA-11b: độ dời chồng tầng tin được, chỉ hiển thị
  } = {},
): PascalSceneResult & { readonly layer: SceneLayerSummary } => {
  const nodes: Record<PascalNodeId, PascalNode> = {};
  const skipped: SkippedEntity[] = [];
  const childrenOf = new Map<PascalNodeId, PascalNodeId[]>();

  /**
   * Mảng con của một node, **dùng chung**: node giữ đúng mảng này, nên một
   * đứa con thêm vào sau khi node đã dựng vẫn có mặt. Nhờ vậy không cần lượt
   * quét thứ hai để vá lại `children`.
   */
  /* H4 — món tự bày / đèn người dùng đã xoá hoặc đã thành đồ thật: không sinh lại ở bất kỳ đường nào dưới đây. */
  const offIds = new Set(graph.rooms.flatMap((room) => room.dressingOff ?? []));
  /** Chỗ đèn trần tự chọn của từng phòng (m), để lượt về biết đèn đã dời chưa. */
  const roomsWithLight = new Set<string>();

  const childrenFor = (nodeId: PascalNodeId): PascalNodeId[] => {
    const existing = childrenOf.get(nodeId);

    if (existing !== undefined) {
      return existing;
    }

    const created: PascalNodeId[] = [];

    childrenOf.set(nodeId, created);

    return created;
  };

  const adopt = (parentId: PascalNodeId, childId: PascalNodeId): void => {
    childrenFor(parentId).push(childId);
  };

  const orderedLevels = [...graph.levels].sort((left, right) => left.order - right.order);
  const baseElevations = baseElevationsOf(
    orderedLevels.filter((level) => isUsable(level.elevationMm, level.heightMm)),
  );
  const levelNodeIdOf = new Map<string, PascalNodeId>();
  /* Chiều cao tầng: cái thang dựng cao trọn tầng, và trần của phòng. */
  const levelHeightMmOf = new Map<string, number>();
  /* Công năng để BÀY ĐỒ (V2): phòng `other` đoán theo tên; zone/slab/metadata vẫn giữ `room.usage`. */
  const roomUsageOf = new Map<string, RoomUsage>(
    graph.rooms.map((room) => [room.id, furnishingUsageOf(room)]),
  );
  /* Phòng và đồ thật đã dựng được: đồ sinh ra chỉ suy từ chúng (toạ độ hỏng thì không vào). */
  const builtWalls: Wall[] = [];
  const builtOpenings: Opening[] = [];
  const builtRooms: Room[] = [];
  const builtFurniture: Furniture[] = [];
  let elevationIndex = 0;

  for (const level of orderedLevels) {
    if (!isUsable(level.elevationMm, level.heightMm)) {
      skipped.push(skip(level.id, 'tầng', 'Cao độ hoặc chiều cao tầng không phải một số đo được.'));
      continue;
    }

    const node = levelNodeOf(
      level,
      baseElevations[elevationIndex] ?? 0,
      childrenFor(toPascalId('level', level.id)),
    );

    elevationIndex += 1;
    nodes[node.id] = node;
    levelNodeIdOf.set(level.id, node.id);
    levelHeightMmOf.set(level.id, level.heightMm);
    adopt(BUILDING_NODE_ID, node.id);
  }

  const wallNodeIdOf = new Map<string, PascalNodeId>();
  const wallCountOfLevel = new Map<string, number>();
  /* V6 — đầu tường gần nhau dồn một điểm để vendor nối góc (tường cong dò thành chuỗi đoạn). Chỉ
     node mang toạ độ dồn; `builtWalls` (cửa, bày đồ) giữ tường gốc. */
  const weldedWallOf = weldWallEnds(
    graph.walls.filter(
      (w) =>
        levelNodeIdOf.has(w.levelId) &&
        isUsable(
          w.centreline.start.x,
          w.centreline.start.y,
          w.centreline.end.x,
          w.centreline.end.y,
          w.thicknessMm,
          w.heightMm,
        ),
    ),
  );

  /* Tường trôi ngoài nhà: node vẫn có (thiếu = lượt lưu đọc thành xoá) nhưng ẩn, và không vào
     `builtWalls` để không ảnh hưởng bày đồ, cửa, khung bóng. */
  const orphanWalls = orphanWallIds(graph);
  const levelsUp = [...graph.levels].sort((a, b) => a.elevationMm - b.elevationMm);
  const groundLevelId = levelsUp[0]?.id;
  /** Tầng ngang mặt đất: thấp nhất không kể tầng hầm (`groundLevelId` là tầng thấp nhất, kể cả hầm). */
  const gradeLevelId = levelsUp.find((level) => level.elevationMm >= 0)?.id;
  const addRailing = (
    span: Parameters<typeof railingNodeOf>[0],
    levelNodeId: PascalNodeId,
    levelHeightMm: number,
    hostId: string,
  ): void => {
    const rail = railingNodeOf(span, levelNodeId, levelHeightMm, style, span.levelId === groundLevelId);
    if (offIds.has(bodyOfPascalId(rail.id))) return;
    nodes[rail.id] = withFields(rail, { [PROV_FIELD]: provenanceOf('railing', hostId) });
    adopt(levelNodeId, rail.id);
  };
  /* K19 L3 — hiên vòm (`arcade.ts`): tường gốc ẩn như tường lan can; tường dày 450 `DRESS-arcade-` mang các ô vòm
     không cánh (cột = phần tường giữa hai vòm), lan can mỗi nhịp trừ nhịp lối đi. Dựng lại mỗi lần nạp, không lưu.
     shortcut: dời/sơn hiên vòm trong Pascal không lưu, tải lại về như cũ; cần sửa được thì đưa hiên vào hợp đồng bản vẽ. */
  const arcadeWalls = exteriorOf(style).arcade ? graph.walls.filter((w) => isArcadeWall(w, graph.walls, graph.rooms)) : [];
  const addArcade = (wall: Wall, levelNodeId: PascalNodeId, levelHeightMm: number): void => {
    const { start, end } = wall.centreline;
    const length = Math.hypot(end.x - start.x, end.y - start.y);
    const at = (mm: number) => ({ x: start.x + ((end.x - start.x) * mm) / length, y: start.y + ((end.y - start.y) * mm) / length });
    const id = `${GENERATED_DRESS_PREFIX}arcade-${wall.id}`;
    const bays = arcadeBaysOf(length, graph.openings.filter((o) => o.wallId === wall.id));
    const arches = bays.map((bay, i): PascalDoorNode => {
      const { heightMm, archHeightMm } = arcadeArchOf(bay.endMm - bay.startMm, wall.heightMm);
      const arch = { id: `${id}-${i}`, kind: 'door', offsetMm: bay.startMm - ARCADE_END_GAP_MM, widthMm: bay.endMm - bay.startMm, heightMm, sillHeightMm: 0, swing: 'fixed', confidence: 1, source: 'human', reviewed: true };
      return { ...openingNodeOf(arch as Opening, toPascalId('wall', id)), openingShape: 'arch', archHeight: metresOf(archHeightMm) } as PascalDoorNode;
    });
    const centreline = { start: at(ARCADE_END_GAP_MM), end: at(length - ARCADE_END_GAP_MM) };
    const built = wallNodeOf({ ...wall, id: id as Wall['id'], thicknessMm: millimetres(ARCADE_COLUMN_MM), centreline }, 0, levelNodeId, arches.map((a) => a.id), style, graph.rooms);
    nodes[built.id] = { ...built, name: 'Hiên vòm' };
    adopt(levelNodeId, built.id);
    for (const arch of arches) nodes[arch.id] = arch;
    bays.forEach((bay, i) => {
      if (bay.passage) return;
      const span = { anchor: `arcade-${wall.id}-${i}`, levelId: wall.levelId, start: at(bay.startMm), end: at(bay.endMm), thicknessMm: OPEN_RAILING_THICKNESS_MM };
      addRailing(span, levelNodeId, levelHeightMm, wall.id);
    });
  };

  const facadeRooms = facadeRoomsOf(graph.walls, graph.rooms);

  for (const wall of graph.walls) {
    const levelNodeId = levelNodeIdOf.get(wall.levelId);

    if (levelNodeId === undefined) {
      skipped.push(
        skip(
          wall.id,
          'tường',
          `Tường thuộc tầng ${wall.levelId} mà tầng ấy không có trong bản vẽ.`,
        ),
      );
      continue;
    }

    if (
      !isUsable(
        wall.centreline.start.x,
        wall.centreline.start.y,
        wall.centreline.end.x,
        wall.centreline.end.y,
        wall.thicknessMm,
        wall.heightMm,
      )
    ) {
      skipped.push(
        skip(wall.id, 'tường', 'Trục tường hoặc kích thước tường không phải một số đo được.'),
      );
      continue;
    }

    const ordinal = (wallCountOfLevel.get(wall.levelId) ?? 0) + 1;
    wallCountOfLevel.set(wall.levelId, ordinal);
    const welded = weldedWallOf.get(wall.id);
    const built = wallNodeOf(
      welded ?? wall,
      ordinal,
      levelNodeId,
      childrenFor(toPascalId('wall', wall.id)),
      style,
      facadeRooms,
    );
    const origin = built.metadata?.appfront;
    /* Trục gốc + trục đã dồn (mm) để lượt về trả lại trục gốc khi người dùng chưa dời tường. */
    const node: PascalWallNode =
      welded === undefined || origin === undefined
        ? built
        : {
            ...built,
            metadata: {
              ...built.metadata,
              appfront: {
                ...origin,
                fields: {
                  ...origin.fields,
                  weldedFrom: wall.centreline,
                  weldedTo: welded.centreline,
                },
              },
            },
          };

    if (orphanWalls.has(wall.id)) {
      nodes[node.id] = { ...node, visible: false };
      wallNodeIdOf.set(wall.id, node.id);
      adopt(levelNodeId, node.id);
      continue;
    }

    builtWalls.push(wall);
    const arcade = arcadeWalls.includes(wall);
    const railing =
      !arcade &&
      isLoggiaRailing(wall, graph.rooms, graph.openings.some((o) => o.wallId === wall.id), exteriorOf(style).railingRead === true && wall.levelId !== groundLevelId) &&
      !isArcadePier(wall, arcadeWalls);
    nodes[node.id] = railing || arcade ? { ...node, visible: false } : node;
    wallNodeIdOf.set(wall.id, node.id);
    adopt(levelNodeId, node.id);
    const levelHeightMm = levelHeightMmOf.get(wall.levelId);
    if (arcade && levelHeightMm !== undefined) addArcade(welded ?? wall, levelNodeId, levelHeightMm);
    else if (railing && levelHeightMm !== undefined) {
      const source = welded ?? wall;
      addRailing(
        {
          anchor: wall.id,
          levelId: wall.levelId,
          ...source.centreline,
          thicknessMm: source.thicknessMm,
        },
        levelNodeId,
        isParapetWall(wall) ? wall.heightMm : levelHeightMm,
        wall.id,
      );
    }
  }

  const builtWallOf = new Map(builtWalls.map((w) => [w.id, w]));
  for (const opening of graph.openings) {
    const wallNodeId = wallNodeIdOf.get(opening.wallId);

    if (wallNodeId === undefined) {
      skipped.push(
        skip(
          opening.id,
          'ô mở',
          `Ô mở nằm trên tường ${opening.wallId} mà tường ấy không sang được.`,
        ),
      );
      continue;
    }

    if (!isUsable(opening.offsetMm, opening.widthMm, opening.heightMm, opening.sillHeightMm)) {
      skipped.push(
        skip(opening.id, 'ô mở', 'Vị trí hoặc kích thước ô mở không phải một số đo được.'),
      );
      continue;
    }

    const wall = builtWallOf.get(opening.wallId);
    const facesOut = wall !== undefined && wallSidesOf(wall, graph.rooms).frontSide !== undefined;
    const node = openingNodeOf(opening, wallNodeId, swingDirectionOf(opening, wall, graph.rooms), style, facesOut);

    builtOpenings.push(opening);
    nodes[node.id] = node;
    adopt(wallNodeId, node.id);
  }

  for (const room of graph.rooms) {
    const levelNodeId = levelNodeIdOf.get(room.levelId);
    const levelHeightMm = levelHeightMmOf.get(room.levelId);

    if (levelNodeId === undefined || levelHeightMm === undefined) {
      skipped.push(
        skip(
          room.id,
          'phòng',
          `Phòng thuộc tầng ${room.levelId} mà tầng ấy không có trong bản vẽ.`,
        ),
      );
      continue;
    }

    if (room.outline.length < MIN_OUTLINE_POINTS) {
      skipped.push(
        skip(room.id, 'phòng', 'Đường bao phòng có ít hơn ba điểm nên không thành đa giác.'),
      );
      continue;
    }

    if (!room.outline.every((point) => isUsable(point.x, point.y))) {
      skipped.push(
        skip(room.id, 'phòng', 'Đường bao phòng có điểm không phải một toạ độ đo được.'),
      );
      continue;
    }

    builtRooms.push(room);

    for (const node of [
      zoneNodeOf(room, levelNodeId, levelHeightMm),
      slabNodeOf(room, levelNodeId, style),
    ]) {
      nodes[node.id] = node;
      adopt(levelNodeId, node.id);
    }

    /* Trần + đèn sinh từ phòng (sân ngoài trời thì không); đèn là con của trần (trần tự giữ `children`). */
    const generated = ceilingNodesOf(room, levelNodeId, style);

    if (generated !== undefined) {
      const [ceiling, light] = generated;
      const lightOn = !offIds.has(lightOffIdOf(room.id));

      nodes[ceiling.id] = lightOn ? ceiling : { ...ceiling, children: [] };
      adopt(levelNodeId, ceiling.id);
      if (lightOn) {
        nodes[light.id] = withFields(light, {
          [PROV_FIELD]: provenanceOf('light:ceiling', room.id),
        });
        roomsWithLight.add(room.id);
      }
    }
  }

  /* Mép lô gia máy chủ cố ý để hở (không có tường): cùng kiểu lan can với tường bao lô gia ở trên. Ô thông tầng trên tầng
     thấp nhất không có sàn (`openVoidFloors`): mép hở nào cũng có lan can, kể cả mép giáp lối đi. */
  const lowestMm = Math.min(...graph.levels.map((level) => level.elevationMm));
  /* Hiên tầng trệt bước thẳng ra sân: không có gì để ngã nên không dựng lan can, trừ khi hồ sơ ghi loại lan can.
     shortcut: một mặt bằng không có mái có thể là căn hộ trên cao nên vẫn giữ lan can; cần đúng hơn thì hồ sơ phải ghi loại nhà. */
  const isHouse = graph.levels.length > 1 || (graph.roofs ?? []).length > 0;
  const atGrade = (levelId: string): boolean =>
    isHouse && exteriorOf(style).railing === null && graph.levels.some((level) => level.id === levelId && level.elevationMm < GRADE_DROP_MM);
  for (const room of builtRooms) {
    const levelNodeId = levelNodeIdOf.get(room.levelId);
    const levelHeightMm = levelHeightMmOf.get(room.levelId);
    const isVoid = isVoidRoom(room) && graph.levels.some((level) => level.id === room.levelId && level.elevationMm > lowestMm);
    if ((room.usage !== 'loggia' && !isVoid) || levelNodeId === undefined || levelHeightMm === undefined)
      continue;
    for (const { key, start, end } of loggiaOpenSpansOf(room, builtWalls, isVoid ? [room] : graph.rooms)) {
      // Mép hở đủ dài, hai đầu tựa tường: hiên vòm như mép có tường bao (`isArcadeWall` trên một tường ảo).
      const edge = { id: `${room.id}-${key}`, levelId: room.levelId, kind: 'envelope', thicknessMm: OPEN_RAILING_THICKNESS_MM, heightMm: levelHeightMm, centreline: { start, end } } as unknown as Wall;
      if (!isVoid && exteriorOf(style).arcade && isArcadeWall(edge, graph.walls, graph.rooms)) {
        addArcade(edge, levelNodeId, levelHeightMm);
        continue;
      }
      if (!isVoid && atGrade(room.levelId)) continue;
      addRailing(
        {
          anchor: `${room.id}-${key}`,
          levelId: room.levelId,
          start,
          end,
          thicknessMm: OPEN_RAILING_THICKNESS_MM,
        },
        levelNodeId,
        levelHeightMm,
        room.id,
      );
    }
  }

  /* Đồ AI chưa duyệt còn góc 0 quay theo bàn/tường (`orientDetected`); quầy bếp cỡ khối đặc tách thành dãy tủ
     sát tường (`kitchenRuns`) — cả hai chỉ ở cảnh, không ghi về BE khi chưa sửa. */
  const expanded = expandKitchenRuns(
    orientDetectedFurniture(graph.furniture, graph.walls),
    builtWalls,
  );
  const furnitureToBuild = expanded.filter((f) => !offIds.has(f.id));
  const graphFurnitureIds = graph.furniture.map((f) => f.id as string);
  /* V4 — món sinh đã thành đồ thật RIÊNG LẺ (`dressingOff` có `DRESS-x` + đồ thật id `adoptedFurnitureIdOf(x)`): lớp
     dẫn xuất tính như khi nó còn là đồ sinh — đồ thật ấy không chặn bày phòng, bản sinh ("twin") vẫn dự phần đăng ký
     bộ/chủ trang trí nhưng không dựng (đồ thật dựng thay). Nhờ vậy anh em giữ chỗ và mẫu sau khi lưu. Dữ liệu cũ (cả
     phòng đã nhận, id ngẫu nhiên) không có cặp nào: đọc y như trước. */
  const graphIdSet = new Set<string>(graphFurnitureIds);
  const twinIds = new Set([...offIds].filter((id) => graphIdSet.has(adoptedFurnitureIdOf(id))));
  const adoptedIds = new Set<string>([...twinIds].map(adoptedFurnitureIdOf));
  const ruleAdopted = ruleAdoptedIdsOf(graph.rooms, graph.furniture);
  const isAdoptedPair = adoptedPairOf(graph.rooms);
  /** Món AI cỡ thật người dùng đã sửa (Codex M17-2 #3): hộp đã lưu là cỡ nhìn thấy → dựng khớp đúng hộp như cặp nhận. */
  const isRealFit = (f: Pick<Furniture, 'kind' | 'model'>): boolean =>
    f.model?.id === realFitModelIdOf(f.kind);
  /** Mẫu LUẬT CHỌN của món đã nhận (cặp chắc chắn, `ruleAdoptedIdsOf`; không phải mẫu người dùng đổi): thư mục, hoặc undefined. */
  const ruleFolderOf = (f: Furniture): string | undefined => {
    if (f.model === undefined || !(ruleAdopted.has(f.id) || isRealFit(f))) return undefined;
    const folder = SWAPPED_MODEL_SRC.exec(f.model.src)?.[1];
    return folder !== undefined && Object.prototype.hasOwnProperty.call(CATALOG_MODELS, folder)
      ? folder
      : undefined;
  };

  /* Vai trò theo ngữ cảnh phòng (bồn cầu thừa → lavabo, bàn nhỏ xa giường → bàn phụ): chỉ đổi mẫu. */
  const contextUsageOf = (f: Pick<Furniture, 'roomId'>) =>
    f.roomId === undefined ? undefined : roomUsageOf.get(f.roomId);
  // `roomset` băm theo nội dung phòng, không theo id (chép sang dự án khác giữ nguyên nội thất).
  // Trần phòng = chiều cao tầng dựng tường (`roomset` chừa hở trần cho món cao).
  // Vùng chặn của tầng (m): vùng mở cửa đi + thân tường — mẫu chọn không được lấn thêm vào đó (`roomSetOf`).
  const zonesOfLevel = new Map<string, SetZone[]>();
  const builtGraph = { ...graph, walls: builtWalls, openings: builtOpenings };
  const zonesOf = (levelId: Room['levelId']): SetZone[] => {
    const hit = zonesOfLevel.get(levelId);
    if (hit !== undefined) return hit;
    const zones = [...doorSwingRects(builtGraph, levelId), ...wallRects(builtGraph, levelId)].map(
      (r) => planRectOf(r.cx / 1000, r.cy / 1000, r.w / 1000, r.d / 1000, r.rotationDeg),
    );
    zonesOfLevel.set(levelId, zones);
    return zones;
  };
  setRoomSetKeys(
    roomSetKeysOf(
      builtRooms.map((room) => ({
        id: room.id,
        levelId: room.levelId,
        usage: roomUsageOf.get(room.id),
        outline: room.outline,
      })),
    ),
    new Map(
      builtRooms.flatMap((room) => {
        const mm = levelHeightMmOf.get(room.levelId);
        return mm === undefined ? [] : [[room.id as string, mm / 1000] as const];
      }),
    ),
    new Map(builtRooms.map((room) => [room.id as string, zonesOf(room.levelId)] as const)),
    // Vòng 18: hình học phòng (m) cho tầng dời chỗ T1–T3. ponytail: chưa truyền `extra` (đồ cố định) — bộ chọn đã có
    // đồ ngoài bộ/đồ ghim làm vật cản (`planRoom` obstacles); thêm khi cần chặn đồ không thuộc sổ.
    relayout
      ? span('derive:layoutRooms', () => new Map(builtRooms.map((room) => [room.id as string, layoutRoomOf(room, builtGraph)] as const)))
      : new Map(),
  );
  // Món đã nhận còn mẫu luật chọn: twin đại diện trong sổ bộ (như trước khi nhận), không thành đồ cố định của bảng màu.
  const contextRoles = contextRolesOf(
    // Món AI cỡ thật đã sửa (`isRealFit`) vẫn vào sổ: đồ ghim, chiếm chỗ của nó.
    furnitureToBuild.filter(
      (f) => f.suggested !== true && !(ruleAdopted.has(f.id) && ruleFolderOf(f) !== undefined),
    ),
    contextUsageOf,
    (f) => isAdoptedPair(f) || isRealFit(f),
  );
  // M18 LT4: chốt bộ của MỌI phòng (mẫu + dời chỗ) trước node đầu tiên. Lập lười (món đầu tiên hỏi `modelFolderOf`, thường
  // trong `itemNodeOf`) chạy SAU `layoutPlacedOf` của chính món ấy → món dựng ở hộp đã lưu trong khi sổ ghi nó đã dời; anh
  // em chọn trên giả định sai. Cùng thành viên (đồ đã lưu, `contextRolesOf`) → cùng quyết định như lập lười; đồ sinh vào sổ
  // sau (`addRoomSetMembers`) nhận quyết định này làm đã chốt, không dời lại món đã dựng.
  span('derive:finishRoomSet1', () => finishRoomSet(style));

  /** Vòng 18: món đã dời (bản sao ở tư thế mới) theo id + các lần dời, cho trang trí/chặn chồng/chip. */
  const layoutShown = new Map<string, Furniture>();
  const layoutRepairs: SceneRepair[] = [];

  const floorTransforms = floorDisplayTransformsOf(graph, stackShifts);
  const stairLinks = stairLinksOf(graph, floorTransforms);
  const stairWells: StairWell[] = [];

  for (const furniture of furnitureToBuild) {
    /* Gợi ý của máy chưa được nhận thì chưa vào cảnh 3D (B3, C6): chỉ một viền mỏng trên sàn,
       đồ sinh ra (`DRESS-`) nên không bao giờ lưu, không tính là đồ. */
    if (furniture.suggested === true) {
      skipped.push(skip(furniture.id, 'đồ nội thất', 'Gợi ý của máy chưa được nhận.'));
      if (isNoiseSuggestion(furniture, graph.rooms)) continue;
      const outlineLevel = levelNodeIdOf.get(furniture.levelId);
      const outline = suggestedOutlineOf(
        furniture,
        outlineLevel,
        levelHeightMmOf.get(furniture.levelId),
        style,
      );
      if (outline !== null && outlineLevel !== undefined) {
        nodes[outline.id] = withFields(outline, {
          [PROV_FIELD]: provenanceOf('suggested', furniture.id),
        });
        adopt(outlineLevel, outline.id);
      }
      continue;
    }

    const levelNodeId = levelNodeIdOf.get(furniture.levelId);
    /* Hai bảng luôn được đặt cùng lúc, nên `undefined` ở đây nghĩa là tầng đã bị
       bỏ qua — cùng một lý do, không phải hai. */
    const levelHeightMm = levelHeightMmOf.get(furniture.levelId);

    if (levelNodeId === undefined || levelHeightMm === undefined) {
      skipped.push(
        skip(
          furniture.id,
          'đồ nội thất',
          `Đồ nội thất thuộc tầng ${furniture.levelId} mà tầng ấy không có trong bản vẽ.`,
        ),
      );
      continue;
    }

    if (
      !isUsable(
        furniture.centre.x,
        furniture.centre.y,
        furniture.rotationDeg,
        furniture.boundingBox.min.x,
        furniture.boundingBox.min.y,
        furniture.boundingBox.max.x,
        furniture.boundingBox.max.y,
      )
    ) {
      skipped.push(
        skip(furniture.id, 'đồ nội thất', 'Vị trí, góc quay hoặc hộp bao không phải một số đo được.'),
      );
      continue;
    }

    builtFurniture.push(furniture);

    if (furniture.kind === 'stair') {
      const link = stairLinks.get(furniture.id);
      const built = stairNodesOf(
        furniture,
        levelNodeId,
        levelHeightMm,
        style.floor.wood,
        (fields) => originOf(furniture, fields),
        link,
        graph.rooms.filter((room) => room.levelId === furniture.levelId),
        link?.to === undefined ? null : (levelNodeIdOf.get(link.to.levelId) ?? null),
      );
      const [stair, ...segments] = built;

      /* V5 — ký hiệu dò nhầm (0,25 × 0,84 m) không dựng cột thang, nhưng node vẫn phải có:
         thiếu node là lượt lưu đọc thành xoá. Ẩn đi; lượt về không đọc `visible`. Hộp "thang tới" của tầng trên
         cùng (STAIR-U) cũng ẩn: thang ấy đã dựng từ tầng dưới. */
      const shown = isPlausibleStair({ boundingBox: link?.box ?? furniture.boundingBox }) && link?.arrival !== true && !isStrayStair(furniture, link, graph);
      nodes[stair.id] = shown ? stair : { ...stair, visible: false };
      for (const segment of segments) nodes[segment.id] = segment;
      adopt(levelNodeId, stair.id);
      const well = stairWellOf(built, link);
      const upperNodeId = link?.to === undefined ? undefined : levelNodeIdOf.get(link.to.levelId);
      if (!shown || well === null || link?.to === undefined || upperNodeId === undefined) continue;
      const upperId = link.to.levelId as Wall['levelId'];
      const [from, to] = [floorTransforms.get(furniture.levelId), floorTransforms.get(upperId)];
      const upperWell = well.map((point) => pointBetweenFloors(point, from, to)) as Point[];
      stairWells.push({ levelNodeId, well, upperWell, upperFurniture: graph.furniture.filter((f) => f.levelId === upperId) });
      for (const { key, start, end } of stairGuardSpansOf(upperWell, upperId, link.onward === true, builtWalls, graph.rooms)) {
        const span = { anchor: `${furniture.id}-${key}`, levelId: upperId, start, end, thicknessMm: OPEN_RAILING_THICKNESS_MM };
        addRailing(span, upperNodeId, levelHeightMmOf.get(upperId) ?? levelHeightMm, furniture.id);
      }
      continue;
    }

    if (furniture.kind === 'column') {
      // Chân cột chờm ra ngoài mọi phòng (phòng nào cũng có sàn) thì không có gì đỡ: kéo xuống tới mặt đất.
      const { min, max } = furniture.boundingBox;
      const onSlab = [min, max, { x: min.x, y: max.y }, { x: max.x, y: min.y }].every((corner) =>
        builtRooms.some((r) => r.levelId === furniture.levelId && insideOutline(corner, r.outline)),
      );
      const column = columnNodeOf(
        furniture,
        levelNodeId,
        levelHeightMm,
        furniture.levelId === gradeLevelId && !onSlab ? COLUMN_FOOT_M : 0,
        yawOf(furniture.rotationDeg),
        (furniture.levelId === groundLevelId ? exteriorOf(style).groundWall : undefined) ?? style.wall.exterior,
        (fields) => originOf(furniture, fields),
      );
      nodes[column.id] = column;
      adopt(levelNodeId, column.id);
      continue;
    }

    const usage = furniture.roomId === undefined ? undefined : roomUsageOf.get(furniture.roomId);
    const room =
      builtRooms.find((r) => r.id === furniture.roomId) ??
      builtRooms.find(
        (r) => r.levelId === furniture.levelId && insideOutline(furniture.centre, r.outline),
      );
    const arms = lShapedRunArms(furniture, room, {
      ...graph,
      walls: builtWalls,
      openings: builtOpenings,
    });
    const usageOf = (f: Furniture) =>
      f.roomId === undefined ? undefined : roomUsageOf.get(f.roomId);
    const contextRole = contextRoles.get(furniture.id);
    const sinkFolder =
      sinkFolderOf(furniture, furnitureToBuild, usageOf) ??
      (contextRole === undefined
        ? undefined
        : // Codex M17-4 #2: bộ chọn đã TỪ CHỐI rõ mọi mẫu (sổ `to: null`) → giữ null (khung giữ chỗ), không để itemNodeOf
          // chọn lại theo vai gốc. `null` thường (dùng mẫu mặc định) vẫn như cũ.
          (modelFolderOf(furniture, style, usage, contextRole) ??
          (roomSetRejectedOf(furniture.id) ? null : undefined)));
    // Mẫu luật chọn của món đã nhận dựng như đồ sinh (cùng đường hoán đổi hiển thị) + ghi lại thư mục để lượt về giữ.
    const ruleFolder = ruleFolderOf(furniture);
    // Vòng 18: bộ chọn dời món (tư thế cỡ thật) — áp vào BẢN SAO trước itemNodeOf: hộp/góc trong metadata khớp node,
    // mở dự án không ghi gì. Dãy tủ chữ L không dời (ponytail: bếp là đồ cố định, bộ chọn không dời).
    const laidOut = arms === null ? layoutPlacedOf(furniture, levelHeightMm, usage) : furniture;
    if (laidOut !== furniture) layoutShown.set(furniture.id, laidOut);
    const built = ruleFolder === undefined ? laidOut : withoutModel(laidOut);
    const folderFor = ruleFolder ?? sinkFolder;
    // Cặp nhận: hộp đã lưu là cỡ nhìn thấy (`toSpatial`) → dựng khớp đúng hộp, giữ cỡ người dùng co giãn.
    // LF2: mẫu người dùng đã co giãn (`USER_EXACT_SUFFIX`: hộp đã lưu = cỡ đang thấy) → khớp đúng hộp + `heightMm`. Chỉ đổi
    // mẫu (`USER_SEEN_SUFFIX`) → `userModelFitOf` thường vào hộp đã lưu. Bản lưu cũ (có `model`, không hậu tố) như trước.
    const exact =
      isAdoptedPair(furniture) ||
      isRealFit(furniture) ||
      (furniture.model !== undefined && isUserExactModelId(furniture.model.id));
    const rawNode =
      arms === null
        ? itemNodeOf(
            built,
            levelNodeId,
            levelHeightMm,
            style,
            usage,
            counterTopMmOf(furniture, furnitureToBuild, style, usageOf),
            folderFor,
            exact,
          )
        : longArmNodeOf(
            built,
            arms.long,
            itemNodeOf(
              { ...built, ...arms.long },
              levelNodeId,
              levelHeightMm,
              style,
              usage,
              0,
              folderFor,
              exact,
            ),
          );
    const node = withFields(rawNode, {
      ...(ruleFolder === undefined ? {} : { [MODEL_FOLDER_FIELD]: ruleFolder }),
      ...(exact ? { [ADOPTED_FIT_FIELD]: true } : {}),
      ...(ruleFolder !== undefined && isRealFit(furniture)
        ? { [REAL_FIT_FIELD]: { folder: ruleFolder } }
        : {}),
    });

    /* Hộp quầy gốc vẫn phải có node (thiếu = lượt lưu đọc thành xoá) nhưng ẩn; dãy tủ thay nó là đồ sinh ra.
       Thảm lạc ngoài phòng (`isStrayRug`) cũng vậy: giữ node để lưu không xoá, chỉ không trải ra sân trống. */
    const shown =
      isKitchenRunHost(furniture) ||
      isStrayRug(furniture, builtRooms) ||
      roomSetHiddenOf(furniture.id)
        ? { ...node, visible: false }
        : isGeneratedNodeId(node.id)
          ? withFields(
              { ...node, metadata: { ...node.metadata, generated: 'dressing' } },
              {
                [PROV_FIELD]: provenanceOf(
                  roleInId(furniture.id),
                  hostIn(furniture.id, graphFurnitureIds),
                ),
              },
            )
          : node;
    const repair = repairs?.get(furniture.id);
    const layoutRepair = layoutRepairOf(furniture, laidOut);
    if (layoutRepair !== undefined) layoutRepairs.push(layoutRepair);
    const provShown = withRoomSetProv(shown, furniture.id);
    nodes[node.id] =
      layoutRepair !== undefined
        ? withLayout(provShown, layoutRepair)
        : repair === undefined
          ? provShown
          : withFields(provShown, { [REPAIR_FIELD]: repair });
    adopt(levelNodeId, node.id);

    /* V1 — nhánh thứ hai của dãy tủ chữ L: đồ sinh ra (`isGeneratedNodeId`). */
    if (arms !== null && !offIds.has(arms.leg.id)) {
      const leg = itemNodeOf(arms.leg, levelNodeId, levelHeightMm, style, usage);

      nodes[leg.id] = withFields(
        { ...leg, metadata: { ...leg.metadata, generated: 'dressing' } },
        { [PROV_FIELD]: provenanceOf('runLeg', furniture.id) },
      );
      adopt(levelNodeId, leg.id);
    }
  }

  /*
   * Đồ sinh ra (J10): bày phòng trống rồi bày biện, cùng đường `itemNodeOf` với đồ thật, sau
   * đồ thật. Không bao giờ được lưu (`isGeneratedNodeId`), không tính vào `skipped`: món nào
   * không dựng được thì bỏ im lặng. Chỉ chạy khi `furnish: 'on'` — mặc định cảnh không tự thêm đồ.
   */
  const baseFurniture = builtFurniture.filter((f) => !adoptedIds.has(f.id));
  const usable = {
    ...graph,
    walls: builtWalls,
    openings: builtOpenings,
    rooms: builtRooms.map((room) => ({ ...room, usage: furnishingUsageOf(room) })),
    furniture: baseFurniture,
  };
  /* H4 — món tự bày người dùng đã xoá (`offIds`) không bày lại; lọc trước `dressingOf`
     để gối/đèn không bày lên một cái giường đã xoá. Twin thì giữ tới lúc dựng (`notOff`). */
  const notOff = (furniture: Furniture): boolean => !offIds.has(furniture.id);
  const inLayer = (furniture: Furniture): boolean => notOff(furniture) || twinIds.has(furniture.id);
  const furnishedAll = furnish === 'on' ? furnishEmptyRooms({ ...usable, rooms: usable.rooms.filter((r) => !isVoidRoom(r)) }, style) : [];
  const builtById = new Map<string, Furniture>(builtFurniture.map((f) => [f.id, f]));
  /* Twin đứng ở chỗ/góc của đồ thật (giữ cỡ gốc: chữ ký bộ không đổi) → chăn, thảm, đèn trên mặt đi theo món đã dời/xoay. */
  const atAdopted = (f: Furniture): Furniture => {
    const real = twinIds.has(f.id) ? builtById.get(adoptedFurnitureIdOf(f.id)) : undefined;
    if (real === undefined) return f;
    const dx = real.centre.x - f.centre.x;
    const dy = real.centre.y - f.centre.y;
    const { min, max } = f.boundingBox;
    return {
      ...f,
      centre: real.centre,
      rotationDeg: real.rotationDeg,
      boundingBox: { min: { x: min.x + dx, y: min.y + dy }, max: { x: max.x + dx, y: max.y + dy } },
    };
  };
  const furnishedRaw = furnishedAll.filter(inLayer).map(atAdopted);
  // `roomset`: đồ bày phòng trống vào sổ bộ của phòng trước lớp trang trí (đèn bàn/chăn đọc mẫu món chủ).
  // Cặp đã nhận: MỘT đại diện (món thật, mẫu và hình hiện tại); twin ghim vào mẫu của món thật, không bao giờ đổi mẫu.
  addRoomSetMembers(
    furnishedRaw,
    (f) => (f.roomId === undefined ? undefined : roomUsageOf.get(f.roomId)),
    (f) => (twinIds.has(f.id) ? builtById.get(adoptedFurnitureIdOf(f.id)) : undefined),
  );
  // Sổ `roomset` đủ mục (phòng chỉ có món ghim) — không đổi mẫu nào đã dựng. Vòng 18: chạy TRƯỚC lớp trang trí (cùng kết
  // quả như lập lười khi trang trí hỏi mẫu chủ) để tư thế dời của đồ sinh có sẵn: gối/chăn/đèn bàn đi theo món đã dời.
  span('derive:finishRoomSet2', () => finishRoomSet(style));
  const layoutRepairById = new Map<string, SceneRepair>();
  const furnished = furnishedRaw.map((f) => {
    // Twin của cặp đã nhận đứng theo đồ thật (`atAdopted`), không dời riêng.
    if (twinIds.has(f.id)) return f;
    const laid = layoutPlacedOf(f, levelHeightMmOf.get(f.levelId), f.roomId === undefined ? undefined : roomUsageOf.get(f.roomId));
    const repair = layoutRepairOf(f, laid);
    if (repair !== undefined) {
      layoutRepairById.set(f.id, repair);
      layoutRepairs.push(repair);
    }
    return laid;
  });
  /** Đồ thật ở chỗ đang thấy (đã dời) — chủ trang trí + vật chặn chồng của đồ sinh. */
  const laidBase = baseFurniture.map((f) => layoutShown.get(f.id) ?? f);
  const dressedAll =
    furnish === 'on'
      ? dressingOf({ ...usable, furniture: [...laidBase, ...furnished] }, style)
      : [];
  const dressed = dressedAll.filter(inLayer);
  const builtRoomIds = new Set(builtRooms.map((room) => room.id));
  const aiAll = designAdditionsOf(
    additions.filter((addition) => builtRoomIds.has(addition.roomId as Room['id'])),
    [...laidBase, ...furnished],
  );
  const aiAdded = aiAll.filter(inLayer);
  /* Provenance: bày phòng trống = vai + phòng; đồ AI = phòng; trang trí = vai + món/ô mở/phòng chủ (id dài nhất khớp). */
  const furnishedIds = new Set<string>(furnishedAll.map((f) => f.id));
  const aiIds = new Set<string>(aiAll.map((f) => f.id));
  const hostPool = [...builtFurniture, ...furnished, ...builtOpenings, ...builtRooms].map(
    (e) => e.id as string,
  );
  const provOfGenerated = (f: Furniture): SceneProvenance =>
    furnishedIds.has(f.id)
      ? provenanceOf(`furnish:${roleInId(f.id)}`, f.roomId)
      : aiIds.has(f.id)
        ? provenanceOf('ai', f.roomId)
        : provenanceOf(`dress:${roleInId(f.id)}`, hostIn(f.id, hostPool));
  const dressIdsOf = new Map<string, string[]>();
  // AI (designAdditionsOf) đặt thảm theo tâm nó tự chọn và thảm không bị chặn chồng: tâm ngoài phòng → bỏ.
  /* Chặn chồng: twin không dự (đồ thật dựng thay; anh em giữ nguyên dù người dùng dời món sát chúng). Món đã nhận mà
     twin không còn sinh (đổi công năng phòng…) là đồ thật thường: đồ sinh mới không được chồng lên nó. */
  // Twin còn được sinh ở đâu đó lượt này: lớp dẫn xuất hoặc dãy tủ tách từ quầy (`expanded`).
  const layerIds = new Set<string>(
    [...furnished, ...dressed, ...aiAdded, ...expanded].map((f) => f.id),
  );
  const orphans = builtFurniture.filter(
    (f) =>
      adoptedIds.has(f.id) &&
      ![...twinIds].some((id) => layerIds.has(id) && adoptedFurnitureIdOf(id) === f.id),
  );
  const generatedAll = withoutOverlaps(
    [...furnished, ...dressed, ...aiAdded].filter((f) => notOff(f) && !isStrayRug(f, builtRooms)),
    [...laidBase, ...orphans],
  );
  /* Chậu/mặt bếp sinh ra nằm trên mặt đá dãy tủ sinh ra (hoặc thật), như đường đồ thật ở trên. */
  const counterPool = [...builtFurniture, ...generatedAll];
  const usageOfGenerated = (f: Furniture) =>
    f.roomId === undefined ? undefined : roomUsageOf.get(f.roomId);

  // Vòng 11 b2 `?enable=libroles2`: đèn sinh dựng bằng mẫu thư viện có texture lọt chỗ đặt (`libraryRoles2.ts`).
  for (const furniture of libRoles2Apply(generatedAll, style)) {
    const levelNodeId = levelNodeIdOf.get(furniture.levelId);
    const levelHeightMm = levelHeightMmOf.get(furniture.levelId);

    if (levelNodeId === undefined || levelHeightMm === undefined) continue;

    const usage = furniture.roomId === undefined ? undefined : roomUsageOf.get(furniture.roomId);
    const node = itemNodeOf(
      furniture,
      levelNodeId,
      levelHeightMm,
      style,
      usage,
      counterTopMmOf(furniture, counterPool, style, usageOfGenerated),
      sinkFolderOf(furniture, counterPool, usageOfGenerated),
    );

    nodes[node.id] = withRoomSetProv(
      withFields(
        {
          ...node,
          // Codex M17-6 #1: đồ sinh bị bộ chọn từ chối mọi mẫu cũng ẩn (giữ node + dressIds), như vòng lặp đồ thật.
          ...(roomSetHiddenOf(furniture.id) ? { visible: false } : {}),
          metadata: { ...node.metadata, generated: 'dressing' },
        },
        { [PROV_FIELD]: provOfGenerated(furniture) },
      ),
      furniture.id,
    );
    const layoutRepair = layoutRepairById.get(furniture.id);
    if (layoutRepair !== undefined) nodes[node.id] = withLayout(nodes[node.id] as PascalItemNode, layoutRepair);
    adopt(levelNodeId, node.id);
    if (furniture.roomId !== undefined)
      dressIdsOf.set(furniture.roomId, [...(dressIdsOf.get(furniture.roomId) ?? []), furniture.id]);
  }

  /* Vòng 18 — món bộ chọn không tìm được chỗ: node vẫn ẩn (như vòng 17) nhưng có khung hộp gốc mỏng trên sàn, ẩn sẵn,
     chip "Chưa bố trí được" bật được (thay ẩn im lặng). Id `DRESS-` + `unconfirmed`: không lưu, không nhận nuôi. */
  const unplaced: UnplacedItem[] = [];
  const furnishedById = new Map<string, Furniture>(furnished.map((f) => [f.id, f]));
  for (const entry of roomSetUnplaced()) {
    const source = builtById.get(entry.id) ?? furnishedById.get(entry.id);
    if (source === undefined) continue;
    const levelNodeId = levelNodeIdOf.get(source.levelId);
    const outline = suggestedOutlineOf(
      source,
      levelNodeId,
      levelHeightMmOf.get(source.levelId),
      style,
      UNPLACED_OUTLINE_PREFIX,
      ' (hộp gốc, chưa bố trí được)',
    );
    if (outline === null || levelNodeId === undefined) continue;
    nodes[outline.id] = withFields(
      { ...outline, visible: false },
      { [PROV_FIELD]: provenanceOf('layout:unplaced', source.id) },
    );
    adopt(levelNodeId, outline.id);
    unplaced.push({
      furnitureId: source.id,
      label: FURNITURE_KIND_LABELS[source.kind],
      reason: entry.reason,
      outlineId: outline.id,
    });
  }

  /* Món sinh ra không `roomId` (lan can, dãy tủ, nhánh chữ L, đồ trang trí) cũng phải có phòng khai hộ, không
     thì xoá/sửa nó không nhớ được: phòng chứa tâm món, không có thì phòng đầu của tầng. Tầng không có phòng nào
     thì không ai khai (`usePascalEdits` chặn). */
  const declared = new Set([...builtRoomIds].flatMap((roomId) => dressIdsOf.get(roomId) ?? []));

  for (const node of Object.values(nodes)) {
    if (
      node.type !== 'item' ||
      !isGeneratedNodeId(node.id) ||
      isGeneratedLightId(node.id) ||
      node.metadata?.unconfirmed === true
    )
      continue;
    const dressId = bodyOfPascalId(node.id);
    if (declared.has(dressId)) continue;
    const onLevel = builtRooms.filter((room) => levelNodeIdOf.get(room.levelId) === node.parentId);
    const centre = { x: node.position[0] * 1000, y: node.position[2] * 1000 };
    const holder = onLevel.find((room) => insideOutline(centre, room.outline)) ?? onLevel[0];
    if (holder !== undefined)
      dressIdsOf.set(holder.id, [...(dressIdsOf.get(holder.id) ?? []), dressId]);
  }

  /* H4 — zone mang danh sách món tự bày của phòng (`dressIds`, kể cả đèn trần) và danh sách đã bỏ (`dressingOff`):
     lượt về thấy món nào trong `dressIds` vắng khỏi cảnh thì thêm vào `dressingOff` (`toSpatial`).
     `dressingOff` tự dọn theo SỰ TỒN TẠI của đầu vào luật, không theo kết quả bố trí lượt này: id bị bỏ khi họ luật
     của nó có chạy mà không còn phần tử gốc nào (phòng, ô mở, tường, đồ) nằm trong id. Món chủ đã tắt (thảm theo giường
     đã tắt) hay món bị đồ khác chặn tạm vẫn giữ trạng thái tắt. Họ luật không chạy lượt này (tự bày tắt vì có concept,
     không có đồ AI) thì giữ nguyên: vắng mặt không có nghĩa là gốc đã mất. */
  const ranFor = (id: string): boolean =>
    id.startsWith(AI_ID_PREFIX)
      ? additions.length > 0
      : furnish === 'on' || ALWAYS_RUN_PREFIXES.some((prefix) => id.startsWith(prefix));
  const sourceIds = new Set<string>(
    [...graph.rooms, ...graph.openings, ...graph.walls, ...graph.furniture].map((e) => e.id),
  );
  /** Có phần tử gốc nào trong đồ thị nằm trong id (khớp trọn đoạn giữa các dấu `-`, nên `R-1` không khớp `R-10`). */
  const hasSource = (id: string): boolean => {
    const parts = id.split('-');
    for (let from = 0; from < parts.length; from += 1) {
      for (let to = from + 1; to <= parts.length; to += 1)
        if (sourceIds.has(parts.slice(from, to).join('-'))) return true;
    }
    return false;
  };
  for (const room of builtRooms) {
    const zoneId = toPascalId('zone', room.id);
    const zone = nodes[zoneId];
    const origin = zone?.metadata?.appfront;

    if (zone === undefined || origin === undefined) continue;
    nodes[zoneId] = {
      ...zone,
      metadata: {
        ...zone.metadata,
        appfront: {
          ...origin,
          fields: {
            ...origin.fields,
            dressIds: [
              ...(dressIdsOf.get(room.id) ?? []),
              ...(roomsWithLight.has(room.id) ? [lightOffIdOf(room.id)] : []),
            ],
            dressingOff: (room.dressingOff ?? []).filter((id) => !ranFor(id) || hasSource(id)),
          },
        },
      },
    };
  }

  for (const axis of graph.axes) {
    const levelNodeId = levelNodeIdOf.get(axis.levelId);

    if (levelNodeId === undefined) {
      skipped.push(
        skip(
          axis.id,
          'trục định vị',
          `Trục thuộc tầng ${axis.levelId} mà tầng ấy không có trong bản vẽ.`,
        ),
      );
      continue;
    }

    const { start, end } = axis.line;

    if (!isUsable(start.x, start.y, end.x, end.y)) {
      skipped.push(skip(axis.id, 'trục định vị', 'Toạ độ hai đầu trục không phải một số đo được.'));
      continue;
    }

    const node = gridNodeOf(axis, levelNodeId);

    nodes[node.id] = node;
    adopt(levelNodeId, node.id);
  }

  /* Mái: node Pascal nguyên dạng từ `Roof.nodes` (`roofs.ts`), gắn dưới tầng của nó. */
  for (const roof of graph.roofs ?? []) {
    const levelNodeId = levelNodeIdOf.get(roof.levelId);

    if (levelNodeId === undefined) {
      skipped.push(
        skip(roof.id, 'mái', `Mái thuộc tầng ${roof.levelId} mà tầng ấy không có trong bản vẽ.`),
      );
      continue;
    }

    const built = roofNodesOf(roof, levelNodeId, style);

    if (typeof built === 'string') {
      skipped.push(skip(roof.id, 'mái', built));
      continue;
    }

    for (const node of built) nodes[node.id] = node;
    adopt(levelNodeId, toPascalId('roof', roof.id));
  }

  for (const dimension of graph.dimensions) {
    skipped.push(
      skip(
        dimension.id,
        'kích thước',
        'Kích thước của bản vẽ chưa được chuyển sang Pascal ở bản đầu.',
      ),
    );
  }

  for (const note of graph.notes) {
    skipped.push(
      skip(note.id, 'ghi chú', 'Ghi chú gắn với đối tượng chưa được chuyển sang Pascal ở bản đầu.'),
    );
  }

  nodes[BUILDING_NODE_ID] = {
    object: 'node',
    id: BUILDING_NODE_ID,
    type: 'building',
    name: graph.building.name,
    parentId: SITE_NODE_ID,
    children: childrenFor(BUILDING_NODE_ID),
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    metadata: {
      appfront: originOf(graph.building, {
        name: graph.building.name,
        datumElevationMm: graph.building.datumElevationMm,
        ...(graph.building.address === undefined ? {} : { address: graph.building.address }),
        ...(graph.building.grossFloorAreaM2 === undefined
          ? {}
          : { grossFloorAreaM2: graph.building.grossFloorAreaM2 }),
      }),
    },
  };

  nodes[SITE_NODE_ID] = {
    object: 'node',
    id: SITE_NODE_ID,
    type: 'site',
    name: 'Khu đất',
    parentId: null,
    children: [BUILDING_NODE_ID],
    polygon: sitePolygonOf(nodes),
    // Khu đất HIỆN để có nền đỡ + bóng đổ; đường ranh vàng bị tắt lúc dựng
    // (`scripts/pascal-render.mjs` luật 5) — nhà mẫu trang đăng nhập không có ranh đất.
  };

  const materials = Object.fromEntries(
    [...SCENE_MATERIALS, ...SCENE_STYLE_MATERIALS, ...(style.materials ?? [])].map((material) => [material.id, material]),
  );
  /* Báo cáo 2.8.2: tầng căn được theo lưới trục chung thì xoay + dời khi HIỂN THỊ; lượt về gỡ ra. */
  for (const well of stairWells) clearStairWell(nodes, well);
  applyFloorTransforms(nodes, floorTransforms, (levelId) => toPascalId('level', levelId));
  cutAtticWalls(nodes, style);
  openTerraceCeilings(nodes);
  lowerRailColumns(nodes, graph, facadeRooms);
  addCanopies(nodes, style, adopt);
  addFlatRoofs(nodes, style, adopt);
  openVoidFloors(nodes);
  dressFacade(nodes, style, groundLevelId && levelNodeIdOf.get(groundLevelId), adopt);
  closeRoofGaps(nodes);
  applyBuildx(nodes); // M5 làn 3c — thử nghiệm `?buildx=trim|win` (mặc định không đổi gì)

  const generatedByRule: Record<string, number> = {};
  let repaired = 0;
  for (const node of Object.values(nodes)) {
    const fields = node.metadata?.appfront?.fields;
    const prov = fields?.[PROV_FIELD] as SceneProvenance | undefined;
    if (prov !== undefined && prov.cls === 'generated')
      generatedByRule[prov.rule] = (generatedByRule[prov.rule] ?? 0) + 1;
    if (fields?.[REPAIR_FIELD] !== undefined) repaired += 1;
  }

  return {
    scene: { nodes, rootNodeIds: [SITE_NODE_ID], materials },
    skipped,
    layer: { version: SCENE_LAYER_VERSION, generatedByRule, repairs: repaired, layout: layoutRepairs, unplaced },
  };
};
