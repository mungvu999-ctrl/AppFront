// @vitest-environment node
/** Cột đứng riêng (COT-01): một món `column` = một nút `column` trơn của Pascal, đi về ra đúng món ấy. */

import { describe, expect, it } from 'vitest';

import { FurnitureSchema } from '@/api/schemas/spatial';
import { checkFurnitureClash } from '@/domain/rules/function';
import { createSampleBuilding, sampleLevelId, sampleWallId } from '@/domain/spatial/__fixtures__/sampleBuilding';
import { normalizeSpatial } from '@/domain/spatial/normalize';
import type { Furniture, Roof, Room, SpatialGraph, Wall } from '@/domain/spatial/types';
import { STUDIO_GROUND_Y } from '@/pascal-page/realism/studio';

import { COLUMN_FOOT_M, type PascalColumnNode } from '../columns';
import { createPascalEditCommand } from '../fromPascal';
import { scenePlacementIssues } from '../placement';
import { repairScene } from '../sceneRepair';
import { SCENE_STYLES } from '../sceneStyles';
import { toPascalScene } from '../toPascal';
import { toSpatialGraph } from '../toSpatial';
import type { PascalNode, PascalScene } from '../types';

const LEVEL_MM = 3600;

/** Cột tiết diện `size` (mm), tâm (x, y); mặc định trong phòng 0 của tầng trệt (0..4000 × 0..4250). */
const columnAt = (size: readonly [number, number], x = 2000, y = 3000, extra: Partial<Furniture> = {}): Furniture => ({
  id: 'F-COLUMN0001',
  levelId: sampleLevelId(0),
  kind: 'column',
  centre: { x, y },
  boundingBox: { min: { x: x - size[0] / 2, y: y - size[1] / 2 }, max: { x: x + size[0] / 2, y: y + size[1] / 2 } },
  rotationDeg: 0,
  confidence: 0.9,
  source: 'ai',
  reviewed: false,
  ...extra,
});
const graphWith = (...columns: Furniture[]): SpatialGraph => ({ ...createSampleBuilding(), furniture: columns });
const nodeOf = (scene: PascalScene, column: Furniture): PascalColumnNode => {
  const node = scene.nodes[`column_${column.id}`];
  if (node?.type !== 'column') throw new Error('thiếu nút cột');
  return node;
};
const built = (column: Furniture): PascalColumnNode => nodeOf(toPascalScene(graphWith(column)).scene, column);
const withNode = (scene: PascalScene, node: PascalNode): PascalScene => ({ ...scene, nodes: { ...scene.nodes, [node.id]: node } });

/** Lệnh lưu của một lượt sửa cột trên trang 3D; `after` của thay đổi đầu tiên. */
const saved = (column: Furniture, patch: Partial<PascalColumnNode>) => {
  const graph = graphWith(column);
  const { scene } = toPascalScene(graph);
  const node = nodeOf(scene, column);
  const edit = createPascalEditCommand({
    graph: normalizeSpatial(graph),
    scene: withNode(scene, { ...node, ...patch }),
    commit: { origin: 'local', changedNodeIds: [node.id] },
    actorId: 'U-1',
  });
  return edit.ok ? (edit.data.changes[0]?.after as Furniture | null) : edit.error.code;
};

describe('cột → nút Pascal', () => {
  it('vuông: đúng một nút, tiết diện thật, cao bằng tầng, thân trơn không đế không đầu', () => {
    const column = columnAt([300, 300]);
    const { scene } = toPascalScene(graphWith(column));
    const node = nodeOf(scene, column);

    expect(Object.keys(scene.nodes).filter((id) => id.includes(column.id))).toEqual([node.id]);
    expect(node).toMatchObject({ crossSection: 'square', width: 0.3, depth: 0.3, height: LEVEL_MM / 1000, position: [2, 0, 3] });
    expect(node).toMatchObject({ baseStyle: 'none', capitalStyle: 'none', shaftStartScale: 1, shaftEndScale: 1 });
    expect(node.slots).toEqual({ shaft: SCENE_STYLES['am-ap'].wall.exterior });
  });

  it('chữ nhật và tròn', () => {
    expect(built(columnAt([200, 400]))).toMatchObject({ crossSection: 'rectangular', width: 0.2, depth: 0.4 });
    expect(built(columnAt([300, 300], 2000, 3000, { variant: 'roundColumn' }))).toMatchObject({ crossSection: 'round', radius: 0.15 });
  });

  it('ngoài nhà ở tầng trệt: chân kéo xuống mặt đất, đỉnh giữ nguyên; tầng trên thì không', () => {
    expect(COLUMN_FOOT_M).toBeCloseTo(-STUDIO_GROUND_Y);
    const porch = built(columnAt([300, 300], 2000, -2000));
    expect(porch.position[1]).toBeCloseTo(-COLUMN_FOOT_M);
    expect(porch.position[1] + porch.height).toBeCloseTo(LEVEL_MM / 1000);
    expect(built(columnAt([300, 300], 2000, -2000, { levelId: sampleLevelId(1) })).position[1]).toBe(0);
  });

  it('tầng trệt có ốp chân nhà theo hồ sơ: cột mang cùng lớp ốp', () => {
    const base = SCENE_STYLES['am-ap'];
    const column = columnAt([300, 300]);
    const style = { ...base, exterior: { ...base.exterior, groundWall: 'library:stone-x' } } as typeof base;
    expect(nodeOf(toPascalScene(graphWith(column), { style }).scene, column).slots).toEqual({ shaft: 'library:stone-x' });
  });
});

describe('trụ lan can: cột chạm tường thấp', () => {
  // Tầng 3 (trên cùng) và tầng 0 của mẫu, chỉ giữ phòng cần xét; lan can 1 m dọc y = 0, cột ngồi trên lan can.
  const railed = (top: number, extra: Partial<SpatialGraph> = {}, wallPatch: Partial<Wall> = {}): { graph: SpatialGraph; column: Furniture } => {
    const sample = createSampleBuilding();
    const levelId = sampleLevelId(top);
    const wall = { ...(sample.walls[0] as Wall), levelId, kind: 'partition', heightMm: 1000, thicknessMm: 200, centreline: { start: { x: 0, y: 0 }, end: { x: 4000, y: 0 } }, openingIds: [], ...wallPatch } as Wall;
    const terrace = { ...(sample.rooms[0] as Room), levelId, usage: 'loggia' } as Room;
    const column = columnAt([300, 300], 2000, 0, { levelId });
    return { graph: { ...sample, axes: [], dimensions: [], notes: [], openings: [], walls: [wall], rooms: [terrace], furniture: [column], ...extra }, column };
  };
  const heightOf = ({ graph, column }: ReturnType<typeof railed>): number => {
    const node = nodeOf(toPascalScene(graph).scene, column);
    return Math.round((node.height + node.position[1]) * 1000);
  };

  it('phía trên lộ thiên: cao bằng lan can, đi về không sinh `heightMm`; chiều cao riêng thì giữ', () => {
    const open = railed(3);
    expect(heightOf(open)).toBe(1000);
    expect(toSpatialGraph(toPascalScene(open.graph).scene).graph.furniture).toEqual([open.column]);
    const own = { ...open.column, heightMm: 2500 as NonNullable<Furniture['heightMm']> };
    expect(heightOf({ graph: { ...open.graph, furniture: [own] }, column: own })).toBe(2500);
  });

  it('có phòng tầng trên hoặc mái phủ tim cột, tường cao hết tầng, hay không chạm tường: cao bằng tầng', () => {
    const below = railed(0);
    const over = { ...(below.graph.rooms[0] as Room), id: 'R-OVER000001', levelId: sampleLevelId(1), outline: [{ x: 0, y: -1000 }, { x: 4000, y: -1000 }, { x: 4000, y: 4000 }, { x: 0, y: 4000 }] } as Room;
    expect(heightOf({ ...below, graph: { ...below.graph, rooms: [...below.graph.rooms, over] } })).toBe(LEVEL_MM);

    const meta = { source: 'ai', reviewed: false, confidence: 0.9 } as const;
    const roof = {
      ...meta,
      id: 'RF-ROOF000001',
      levelId: sampleLevelId(3),
      nodes: [
        { type: 'roof', position: [2, 3.6, 2], rotation: 0 },
        { type: 'roof-segment', id: 'rseg_1', position: [0, 0, 0], rotation: 0, roofType: 'flat', width: 6, depth: 6, wallHeight: 0.1, pitch: 5 },
      ],
    } as unknown as Roof;
    expect(heightOf(railed(3, { roofs: [roof] }))).toBe(LEVEL_MM);
    expect(heightOf(railed(3, {}, { heightMm: LEVEL_MM as Wall['heightMm'] }))).toBe(LEVEL_MM);
    expect(heightOf(railed(3, {}, { centreline: { start: { x: 0, y: 1000 }, end: { x: 4000, y: 1000 } } }))).toBe(LEVEL_MM);
  });
});

describe('nút Pascal → cột', () => {
  it.each([
    ['vuông', columnAt([300, 300])],
    ['tròn', columnAt([302, 300], 2000, 3000, { variant: 'roundColumn' })],
    ['chữ nhật quay, có chiều cao riêng', columnAt([200, 400], 2000, 3000, { rotationDeg: 30, heightMm: 2500 as Furniture['heightMm'] & number })],
    ['ngoài nhà', columnAt([300, 300], 2000, -2000)],
  ])('khứ hồi nguyên vẹn — %s', (_label, column) => {
    const back = toSpatialGraph(toPascalScene(graphWith(column)).scene);
    expect(back.graph.furniture.filter((f) => f.id === column.id)).toEqual([column]);
    expect(back.skipped.filter((s) => s.id.startsWith('column_'))).toEqual([]);
  });

  it('dời, kéo cỡ, đổi cao, đổi tròn ↔ vuông: vẫn là cột, số mới', () => {
    const column = columnAt([300, 300], 2000, -2000);
    const node = built(column);
    expect(saved(column, {})).toBe('PASCAL_NO_CHANGE');
    expect(saved(column, { position: [3, node.position[1], -2] })).toMatchObject({
      kind: 'column',
      centre: { x: 3000, y: -2000 },
      boundingBox: { min: { x: 2850, y: -2150 }, max: { x: 3150, y: -1850 } },
    });
    expect(saved(column, { width: 0.5 })).toMatchObject({ boundingBox: { min: { x: 1750, y: -2150 }, max: { x: 2250, y: -1850 } } });
    expect(saved(column, { height: node.height - 1 })).toMatchObject({ heightMm: LEVEL_MM - 1000 });
    expect(saved(column, { crossSection: 'round' })).toMatchObject({ kind: 'column', variant: 'roundColumn' });
    const round = saved({ ...column, variant: 'roundColumn' }, { crossSection: 'square' });
    expect(round).toMatchObject({ kind: 'column' });
    expect(round).not.toHaveProperty('variant');
  });

  it('sơn thân cột lưu vào `slots` và dựng lại đúng màu', () => {
    const paint = SCENE_STYLES['am-ap'].floor.wood;
    const painted = saved(columnAt([300, 300]), { slots: { shaft: paint } }) as Furniture;
    expect(painted.slots).toEqual({ shaft: paint });
    expect(built(painted).slots).toEqual({ shaft: paint });
  });

  it('xoá nút thì xoá cột; cột vẽ mới bằng công cụ của Pascal bị từ chối chứ không thành đồ khác', () => {
    const column = columnAt([300, 300]);
    const graph = graphWith(column);
    const { scene } = toPascalScene(graph);
    const node = nodeOf(scene, column);
    const level = scene.nodes[node.parentId ?? ''];
    if (level?.type !== 'level') throw new Error('thiếu tầng');

    const nodes: Record<string, PascalNode> = { ...scene.nodes, [level.id]: { ...level, children: level.children.filter((id) => id !== node.id) } };
    delete nodes[node.id];
    const removal = createPascalEditCommand({
      graph: normalizeSpatial(graph),
      scene: { ...scene, nodes },
      commit: { origin: 'local', changedNodeIds: [node.id], removedNodeIds: [node.id] },
      actorId: 'U-1',
    });
    expect(removal.ok && removal.data.changes.map((c) => [c.before?.id, c.after])).toEqual([[column.id, null]]);

    const drawn = { ...node, id: 'column_abc123' } as { -readonly [K in keyof PascalColumnNode]: PascalColumnNode[K] };
    delete (drawn as { metadata?: unknown }).metadata;
    const withDrawn = withNode({ ...scene, nodes: { ...scene.nodes, [level.id]: { ...level, children: [...level.children, drawn.id] } } }, drawn);
    const back = toSpatialGraph(withDrawn);
    expect(back.graph.furniture.map((f) => f.id)).toEqual([column.id]);
    expect(back.skipped.map((s) => s.id)).toContain('column_abc123');
  });
});

describe('cột là kết cấu', () => {
  it('lược đồ nhận `column` và `roundColumn`; `roundColumn` trên loại khác là lỗi', () => {
    const round = columnAt([300, 300], 2000, 3000, { variant: 'roundColumn' });
    expect(FurnitureSchema.parse(round)).toEqual(round);
    expect(FurnitureSchema.parse(columnAt([300, 300]))).not.toHaveProperty('variant');
    expect(FurnitureSchema.safeParse({ ...round, kind: 'table' }).success).toBe(false);
    expect(FurnitureSchema.safeParse({ ...round, variant: 'spiral' }).success).toBe(false);
  });

  it('ngoài nhà hay chồng đồ: không báo lỗi bày đồ, không dời, không ẩn', () => {
    const outside = columnAt([300, 300], 2000, -20000);
    const inside = columnAt([300, 300], 2000, 3000, { id: 'F-COLUMN0002' });
    const twin = columnAt([300, 300], 2010, 3000, { id: 'F-COLUMN0003' });
    const graph = graphWith(outside, inside, twin);
    expect(scenePlacementIssues(graph)).toEqual([]);
    expect(repairScene(graph).repairs).toEqual([]);
    const { scene } = toPascalScene(graph);
    for (const column of [outside, inside, twin]) expect(nodeOf(scene, column).visible).not.toBe(false);
  });

  it('cột nằm trong tường không bị luật chồng lấn đòi dời', () => {
    const graph = createSampleBuilding();
    const wall = graph.walls.find((w) => w.id === sampleWallId(0));
    if (wall === undefined) throw new Error('thiếu tường');
    const { start } = wall.centreline;
    const clash = (piece: Furniture) => checkFurnitureClash({ graph: normalizeSpatial({ ...graph, furniture: [piece] }), levelId: null });
    const column = columnAt([300, 300], start.x, start.y);
    expect(clash({ ...column, kind: 'table' })).not.toEqual([]);
    expect(clash(column)).toEqual([]);
  });
});
