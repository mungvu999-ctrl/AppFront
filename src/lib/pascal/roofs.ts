/**
 * Mái: `Roof` của bản vẽ ⇄ node Pascal `roof` + `roof-segment` (roof-contract.md).
 *
 * Máy chủ không hiểu hình học mái, và AppFront cũng không: `Roof.nodes` là node Pascal nguyên
 * dạng bỏ `parentId`/`children`. Lượt đi gắn lại cây (mái dưới tầng, mặt mái dưới mái); lượt
 * về gỡ cây ra. Id node mái theo lệ `ids.ts` (`roof_RF-…`), id mặt mái giữ nguyên `rseg_…`.
 *
 * GĐ6: cờ realism details bật mà mặt mái thiếu `fascia` / `metadata.autoGutter` thì lượt đi
 * bật chúng, và ghi tên khoá đã bật vào `metadata.appfrontDefaults` để lượt về gỡ đúng các
 * khoá còn giữ giá trị mặc định ấy: nạp rồi đọc ngược ra vẫn 0 lệnh. K19: phong cách khai `roofTop` thì node MÁI
 * chưa sơn nhận `topMaterialPreset` ấy theo cùng cách (khoá `topMaterialPreset`). Không đặt lên mặt mái: Pascal coi mặt
 * mái có vật liệu riêng là "đã sơn", bỏ nó khỏi vỏ mái gộp (`hasSegmentMaterialOverride`) và mái biến mất (K19, f14).
 * ponytail: ống máng (gutter) và phụ kiện con của mặt mái không lưu; Pascal chỉ sinh lại máng
 * khi mặt mái được sửa. Cần giữ thì nới hợp đồng cho node cháu.
 */

import type { LevelId, ReviewMetadata, Roof, RoofId } from '@/domain/spatial/types';
import { isDetailsEnabled } from '@/pascal-page/realism/details';

import { toPascalId } from './ids';
import { DOCUMENT_MATERIAL_PREFIX } from './documentLook';
import { exteriorOf, SCENE_STYLE_MATERIALS, SCENE_STYLES, sceneStyleOf, type SceneStyle } from './sceneStyles';
import type { PascalNode, PascalNodeId, PascalRoofNode, PascalRoofSegmentNode, PascalScene } from './types';

/** Node mái + tối đa 32 mặt mái (roof-contract.md). */
export const ROOF_MAX_NODES = 33;
/** JSON của cả mái ≤ 64 KB (roof-contract.md). */
export const ROOF_MAX_BYTES = 64 * 1024;

const DEFAULTED_KEY = 'appfrontDefaults';

type Blob = Readonly<Record<string, unknown>>;

const recordOf = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? { ...(value as Blob) } : {};

/** Id node Pascal của một mái. */
export const roofNodeIdOf = (roofId: RoofId): PascalNodeId => toPascalId('roof', roofId);

const isSegmentBlob = (node: Blob): boolean =>
  node.type === 'roof-segment' && typeof node.id === 'string' && node.id.startsWith('rseg_');

/** `topMaterialPreset` mà một phong cách có thể đặt: lượt về gỡ đúng các giá trị này (người dùng sơn khác thì giữ). */
const STYLE_ROOF_TOPS: ReadonlySet<unknown> = new Set(Object.values(SCENE_STYLES).flatMap((style) => exteriorOf(style).roofTop ?? []));

const STYLE_MATERIAL_IDS: ReadonlySet<string> = new Set(SCENE_STYLE_MATERIALS.map((material) => material.id));
/** Ván diềm khi phong cách không có màu phào: đúng màu Pascal tự lấy, khai ra để nó không chép màu đầu hồi sang. */
const PLAIN_FASCIA = 'library:preset-softwhite';

/** Node mái đã khai vật liệu cho mặt trên hay tường hồi (riêng hay chung) — Pascal lấy nó trước mặc định. */
const paints = (node: Blob, role: 'top' | 'edge' | 'wall'): boolean =>
  ['material', 'materialPreset', `${role}Material`, `${role}MaterialPreset`].some((key) => node[key] !== undefined);

/** Vật liệu cảnh mà phong cách trỏ tới; đi vào node mái nguyên khối vì `*MaterialPreset` của Pascal chỉ tra thư viện. */
const ownMaterialOf = (style: SceneStyle, ref: string | null) =>
  [...SCENE_STYLE_MATERIALS, ...(style.materials ?? [])].find((material) => `scene:${material.id}` === ref);

/** Cả tấm mái phẳng suy ra (`canopy.ts`) mang màu phào, diềm của phong cách. */
export const flatRoofPaintOf = (style: SceneStyle): Blob => {
  const trim = ownMaterialOf(style, exteriorOf(style).trim);
  return trim === undefined ? { materialPreset: PLAIN_FASCIA } : { material: { id: trim.id, ...trim.material } };
};

/**
 * Node mái chưa sơn nhận ngói `roofTop` của phong cách, ghi tên khoá vào `appfrontDefaults`. Vật liệu của cảnh (của
 * phong cách, hay theo hồ sơ: `style.materials`, MAU-01) đi vào nguyên khối vì `*MaterialPreset` của Pascal chỉ tra
 * thư viện. Ô của Pascal: `edge` là tam giác đầu hồi (màu tường ngoài), `wall` là ván diềm và mặt dưới mái (màu phào).
 */
const withStyleRoof = (roof: Blob, style: SceneStyle): Blob => {
  const { roofTop, trim } = exteriorOf(style);
  const [top, wall, fascia] = [roofTop, style.wall.exterior, trim].map((ref) => ownMaterialOf(style, ref));
  const paint: Blob = {
    ...(roofTop === null || paints(roof, 'top') ? {} : top === undefined ? { topMaterialPreset: roofTop } : { topMaterial: { id: top.id, ...top.material } }),
    ...(wall === undefined || paints(roof, 'edge') || paints(roof, 'wall')
      ? {}
      : { edgeMaterial: { id: wall.id, ...wall.material }, ...(fascia === undefined ? { wallMaterialPreset: PLAIN_FASCIA } : { wallMaterial: { id: fascia.id, ...fascia.material } }) }),
  };
  if (Object.keys(paint).length === 0) return roof;
  const metadata = recordOf(roof.metadata);
  const defaulted = Array.isArray(metadata[DEFAULTED_KEY]) ? (metadata[DEFAULTED_KEY] as unknown[]) : [];

  return { ...roof, ...paint, metadata: { ...metadata, [DEFAULTED_KEY]: [...defaulted, ...Object.keys(paint)] } };
};

/**
 * Bật diềm + máng tự động cho mặt mái thiếu chúng khi cờ details bật. Mái máy dựng (`drawn` sai) không bật máng: Pascal
 * lùi ống xả về tường theo độ đua, mà khối mái đọc từ tờ mái đua mỗi phía một khác nên ống rơi trước cửa sổ.
 */
const withDetailDefaults = (segment: Blob, drawn: boolean): Blob => {
  if (!isDetailsEnabled()) return segment;

  const metadata = recordOf(segment.metadata);
  const gutter = drawn && metadata.autoGutter === undefined;
  const defaulted = [
    ...(segment.fascia === undefined ? ['fascia'] : []),
    ...(gutter ? ['autoGutter'] : []),
  ];

  if (defaulted.length === 0) return segment;

  return {
    ...segment,
    ...(segment.fascia === undefined ? { fascia: true } : {}),
    metadata: {
      ...metadata,
      ...(gutter ? { autoGutter: true } : {}),
      [DEFAULTED_KEY]: defaulted,
    },
  };
};

/**
 * Node Pascal của một mái, gắn dưới `levelNodeId`, hoặc lý do không dựng được.
 * Phần tử đầu là node `roof`, các phần tử sau là `roof-segment` của nó.
 */
export const roofNodesOf = (
  roof: Roof,
  levelNodeId: PascalNodeId,
  style: SceneStyle = sceneStyleOf(undefined),
): readonly PascalNode[] | string => {
  const [head, ...rest] = roof.nodes;

  if (head?.type !== 'roof') return 'Mái này thiếu dữ liệu nên chưa lưu được.';
  if (!rest.every(isSegmentBlob)) return 'Mái có phần tử không phải một mặt mái ("roof-segment") hợp lệ.';

  const roofNodeId = roofNodeIdOf(roof.id);
  const segments = rest.map(
    (segment) =>
      ({
        ...withDetailDefaults(segment, roof.source !== 'ai'),
        object: 'node',
        parentId: roofNodeId,
        children: [],
      }) as unknown as PascalRoofSegmentNode,
  );
  const styled = withStyleRoof(head, style);
  const roofNode = {
    ...styled,
    object: 'node',
    id: roofNodeId,
    type: 'roof',
    parentId: levelNodeId,
    children: segments.map((segment) => segment.id),
    metadata: {
      ...recordOf(styled.metadata),
      appfront: { confidence: roof.confidence, source: roof.source, reviewed: roof.reviewed },
    },
  } as unknown as PascalRoofNode;

  return [roofNode, ...segments];
};

/** Node Pascal → phần tử của `Roof.nodes`: bỏ cây, bỏ túi AppFront, gỡ mặc định GĐ6 còn nguyên. */
const storedNodeOf = (node: PascalNode): Blob => {
  const rest = { ...(node as unknown as Record<string, unknown>) };

  delete rest.parentId;
  delete rest.children;
  delete rest.shellHoles;
  // Pascal nạp mái có `topMaterialPreset` thì thêm các khoá vai còn lại bằng `undefined` (`migrateRoofSurfaceMaterials`).
  for (const key of Object.keys(rest)) if (rest[key] === undefined) delete rest[key];
  const metadata = recordOf(rest.metadata);
  const defaulted = metadata[DEFAULTED_KEY];

  delete metadata.appfront;
  delete metadata[DEFAULTED_KEY];

  if (Array.isArray(defaulted)) {
    if (defaulted.includes('fascia') && rest.fascia === true) delete rest.fascia;
    if (defaulted.includes('autoGutter') && metadata.autoGutter === true) delete metadata.autoGutter;
    if (defaulted.includes('topMaterialPreset') && STYLE_ROOF_TOPS.has(rest.topMaterialPreset)) delete rest.topMaterialPreset;
    if (defaulted.includes('wallMaterialPreset') && rest.wallMaterialPreset === PLAIN_FASCIA) delete rest.wallMaterialPreset;
    for (const key of ['topMaterial', 'edgeMaterial', 'wallMaterial']) {
      const id = String(recordOf(rest[key]).id);
      if (defaulted.includes(key) && (id.startsWith(DOCUMENT_MATERIAL_PREFIX) || STYLE_MATERIAL_IDS.has(id))) delete rest[key];
    }
  }

  return { ...rest, metadata };
};

/** Mặt mái con của một node mái, theo đúng thứ tự `children`. */
export const roofSegmentsOf = (scene: PascalScene, roofNode: PascalRoofNode): readonly PascalRoofSegmentNode[] =>
  roofNode.children
    .map((childId) => scene.nodes[childId])
    .filter((node): node is PascalRoofSegmentNode => node?.type === 'roof-segment');

/** Một mái của bản vẽ từ node Pascal, hoặc lý do không lưu được. */
export const roofOf = (
  scene: PascalScene,
  roofNode: PascalRoofNode,
  id: RoofId,
  levelId: LevelId,
  review: ReviewMetadata,
): Roof | string => {
  const segments = roofSegmentsOf(scene, roofNode);

  if (segments.length + 1 > ROOF_MAX_NODES) {
    return `Mái có ${String(segments.length)} mặt, quá ${String(ROOF_MAX_NODES - 1)} mặt mà bản vẽ lưu được.`;
  }

  const roof: Roof = {
    ...review,
    id,
    levelId,
    nodes: [storedNodeOf({ ...roofNode, id: roofNodeIdOf(id) }), ...segments.map(storedNodeOf)],
  };

  if (JSON.stringify(roof).length > ROOF_MAX_BYTES) {
    return 'Mái quá lớn (quá 64 KB) nên chưa lưu được.';
  }

  return roof;
};

/** Mặt mái `rseg_…` của mái nào trong danh sách, theo `Roof.nodes`. */
export const roofIdOfSegment = (roofs: readonly Roof[], segmentNodeId: PascalNodeId): RoofId | null =>
  roofs.find((roof) => roof.nodes.some((node) => node.id === segmentNodeId))?.id ?? null;

/**
 * NHA-09 - "Duyệt mái" là ngoại lệ DUY NHẤT của hàng rào A5 ở `fromPascal.ts` (phán quyết duyệt luôn lấy từ ảnh
 * chụp "trước", không lấy từ cảnh). Thẻ `RoofTrustCard` đổi túi `metadata.appfront` của node mái, và chỉ hai bước
 * chuyển sau được nhận từ cảnh: mái máy dựng chưa duyệt -> người đã duyệt (bấm "Duyệt mái"), và chiều ngược lại
 * (hoàn tác đúng cú bấm đó). Mọi cặp khác, và mọi loại thực thể khác, trả `null`: giữ phán quyết của "trước".
 *
 * Phán quyết nhận được là của chính lượt lưu này, kể cả khi mái vừa được sửa trong cùng lượt: `changeBetween`
 * nhận ra nó qua `reviewed` khác "trước" và không áp C2 lên lượt đó.
 *
 * shortcut: một lượt lưu (bộ tự lưu gom 1 giây) không cho biết sửa trước hay duyệt trước, nên "duyệt rồi sửa ngay
 * trong cùng lượt" cũng được ghi là đã duyệt. Cùng một người, cách nhau dưới 1 giây. Nâng cấp khi cần phân biệt:
 * ghi dấu hình mái lúc duyệt vào túi và so lại ở lượt lưu.
 */
export const roofVerdictOf = (
  kind: string,
  before: Pick<ReviewMetadata, 'source' | 'reviewed'>,
  after: Pick<ReviewMetadata, 'source' | 'reviewed'>,
): Pick<ReviewMetadata, 'source' | 'reviewed'> | null => {
  if (kind !== 'roof') return null;
  const approved =
    before.source === 'ai' && !before.reviewed && after.source === 'human' && after.reviewed;
  const undone =
    before.source === 'human' && before.reviewed && after.source === 'ai' && !after.reviewed;

  return approved || undone ? { source: after.source, reviewed: after.reviewed } : null;
};
