// @vitest-environment node
/** APMAI-01: tường, trần, ô cửa tầng áp mái theo mặt dưới mái; nhà thường y nguyên; lượt về không ra sửa ma. */

import { describe, expect, it } from 'vitest';

import { createSampleBuilding, sampleLevelId } from '@/domain/spatial/__fixtures__/sampleBuilding';
import { normalizeSpatial } from '@/domain/spatial/normalize';
import type { Opening, Room, SpatialGraph, Wall } from '@/domain/spatial/types';

import { createPascalEditCommand } from '../fromPascal';
import { undersideAt, type Plane, type RoofPatch } from '../roofUnderside';
import { toPascalScene } from '../toPascal';
import { toSpatialGraph } from '../toSpatial';
import type { PascalCeilingNode, PascalDormerNode, PascalItemNode, PascalNode, PascalRoofSegmentNode, PascalScene, PascalWallNode, PascalWindowNode } from '../types';

const LEVEL = sampleLevelId(0);
const UPPER = sampleLevelId(1);
const meta = { source: 'ai', reviewed: false, confidence: 0.9 } as const;
const [SOUTH, EAST, NORTH, WEST] = ['W-WALL0000011', 'W-WALL0000012', 'W-WALL0000013', 'W-WALL0000014'] as const;

const wallOf = (id: string, [x0, y0]: readonly number[], [x1, y1]: readonly number[], rest: object = {}): Wall =>
  ({ ...meta, id, levelId: LEVEL, kind: 'envelope', thicknessMm: 200, heightMm: 3300, centreline: { start: { x: x0, y: y0 }, end: { x: x1, y: y1 } }, ...rest }) as unknown as Wall;
const windowOf = (id: string, wallId: string, offsetMm: number, widthMm: number): Opening =>
  ({ ...meta, id, wallId, kind: 'window', offsetMm, widthMm, heightMm: 1400, sillHeightMm: 900, swing: 'left' }) as unknown as Opening;
const roomOf = (id: string, levelId: string, usage = 'livingRoom'): Room =>
  ({ ...meta, id, levelId, name: 'Phòng', usage, outline: [{ x: 0, y: 0 }, { x: 10000, y: 0 }, { x: 10000, y: 7000 }, { x: 0, y: 7000 }], areaM2: 70, wallIds: [] }) as unknown as Room;

type Segment = Readonly<Record<string, unknown>>;
const segment = (index: number, rest: Segment): Segment =>
  ({ object: 'node', id: `rseg_RF-ROOF000001_${String(index)}`, type: 'roof-segment', position: [0, 0, 0], rotation: 0, wallHeight: 0, wallThickness: 0.1, deckThickness: 0.1, shingleThickness: 0.05, overhang: 0, metadata: {}, ...rest });
/** Nhà chữ A: mép mái cao 0,6 m trên sàn, nóc theo chiều dài. */
const GABLE = [segment(1, { roofType: 'gable', width: 10, depth: 7, pitch: 55, wallHeight: 0.6 })];
/** Mansard: bốn sườn 72° đứng ngay trên tường ngoài, mái bằng ở trên. */
const side = (index: number, width: number, position: readonly number[], rotation: number) =>
  segment(index, { roofType: 'shed', width, depth: 0.8, pitch: 72, position, rotation });
const MANSARD = [
  side(1, 10, [0, 0.9, 3.1], 0), side(2, 10, [0, 0.9, -3.1], Math.PI), side(3, 7, [4.6, 0.9, 0], Math.PI / 2), side(4, 7, [-4.6, 0.9, 0], -Math.PI / 2),
  segment(5, { roofType: 'flat', width: 8.4, depth: 5.4, pitch: 40, position: [0, 3.36, 0] }),
];

const graphOf = (segments: readonly Segment[], extra: Partial<Record<'walls' | 'openings' | 'rooms', readonly unknown[]>> = {}): SpatialGraph => {
  const sample = createSampleBuilding();
  const nodes = [{ object: 'node', id: 'roof_RF-ROOF000001', type: 'roof', position: [5, 0, 3.5], rotation: 0, metadata: {} }, ...segments];
  return {
    ...sample,
    levels: sample.levels.filter((level) => ([LEVEL, UPPER] as string[]).includes(level.id)).map((level) => ({ ...level, heightMm: 3300 })),
    furniture: [],
    walls: [wallOf(SOUTH, [0, 0], [10000, 0]), wallOf(EAST, [10000, 0], [10000, 7000]), wallOf(NORTH, [10000, 7000], [0, 7000]), wallOf(WEST, [0, 7000], [0, 0]), ...(extra.walls ?? [])],
    openings: [windowOf('D-OPEN0000011', SOUTH, 4000, 1200), windowOf('D-OPEN0000012', EAST, 500, 6000), ...(extra.openings ?? [])],
    rooms: [roomOf('R-ROOM0000011', LEVEL), ...(extra.rooms ?? [])],
    roofs: segments.length === 0 ? [] : [{ ...meta, id: 'RF-ROOF000001', levelId: LEVEL, nodes }],
  } as unknown as SpatialGraph;
};
const nodesOf = <T extends PascalNode>(scene: PascalScene, type: T['type']) => Object.values(scene.nodes).filter((node) => node.type === type) as T[];
const wallIn = (scene: PascalScene, id: string) => scene.nodes[`wall_${id}`] as PascalWallNode;
const windowIn = (scene: PascalScene, id: string) => scene.nodes[`window_${id}`] as PascalWindowNode;

describe('nhà thường', () => {
  it.each([
    ['không mái', []],
    ['mái ngang đỉnh tường', [segment(1, { roofType: 'hip', width: 10, depth: 7, pitch: 30, wallHeight: 3.3, overhang: 0.6 })]],
    ['mái chìm trong đỉnh tường một gang', [segment(1, { roofType: 'gable', width: 10, depth: 7, pitch: 30, wallHeight: 3.1 })]],
    ['mái hiên thấp tựa cạnh cao vào mặt ngoài tường', [segment(1, { roofType: 'shed', width: 10, depth: 2, pitch: 20, position: [0, 2, 4.6] })]],
  ])('%s: không tường, trần, ô cửa nào đổi', (_name, segments) => {
    const { scene } = toPascalScene(graphOf(segments));
    const bare = toPascalScene(graphOf([])).scene;
    for (const type of ['wall', 'ceiling', 'window', 'item'] as const) expect(nodesOf(scene, type)).toEqual(nodesOf(bare, type));
    expect(nodesOf(scene, 'dormer')).toHaveLength(0);
  });

  it('mái dốc nằm dưới phòng tầng trên: tường đỡ tầng trên nên giữ nguyên', () => {
    const { scene } = toPascalScene(graphOf(GABLE, { rooms: [roomOf('R-ROOM0000021', UPPER)] }));
    expect(nodesOf<PascalWallNode>(scene, 'wall').some((wall) => wall.roofCut !== undefined)).toBe(false);
  });
});

describe('nhà chữ A', () => {
  const graph = graphOf(GABLE);
  const { scene } = toPascalScene(graph);

  it('bốn tường nhận vết cắt đúng mặt dưới mái, giữ chiều cao gốc, bỏ phào và đai ở đỉnh', () => {
    for (const id of [SOUTH, EAST, NORTH, WEST]) {
      const wall = wallIn(scene, id);
      expect(wall.height).toBe(3.3);
      expect(wall).not.toHaveProperty('crown');
      expect(wall).not.toHaveProperty('chairRail');
      for (const [, y, z] of (wall.roofCut ?? []).flat()) expect(y).toBeCloseTo(0.6 + Math.min(z, 7 - z) * Math.tan((55 * Math.PI) / 180), 1);
      expect(wall.roofCut?.length).toBeGreaterThan(0);
    }
  });

  it('cửa sổ hồi rộng thu vào dưới dốc, giữ bậu; mảng hồi của mái khoét theo nó', () => {
    const window = windowIn(scene, 'D-OPEN0000012');
    const [low, top] = [window.position[1] - window.height / 2, window.position[1] + window.height / 2];
    expect(low).toBeCloseTo(0.9);
    expect(window.width).toBeLessThan(6);
    for (const corner of [window.position[0] - window.width / 2, window.position[0] + window.width / 2]) {
      expect(top).toBeLessThan(0.6 + Math.min(corner, 7 - corner) * Math.tan((55 * Math.PI) / 180));
    }
    const holes = nodesOf<PascalRoofSegmentNode>(scene, 'roof-segment')[0]?.shellHoles;
    expect(holes).toHaveLength(1);
    expect(holes?.[0]?.center[0]).toBeCloseTo(5);
    expect(holes?.[0]?.size[2]).toBeCloseTo(window.width);
  });

  it('trần dừng ở dốc mái, đèn nằm dưới mái', () => {
    const reach = (3.3 - 0.6) / Math.tan((55 * Math.PI) / 180);
    const depths = nodesOf<PascalCeilingNode>(scene, 'ceiling')[0]!.polygon.map(([, z]) => z);
    expect(Math.min(...depths)).toBeCloseTo(reach);
    expect(Math.max(...depths)).toBeCloseTo(7 - reach);
    const light = nodesOf<PascalItemNode>(scene, 'item').find((node) => node.id.includes('LIGHT-'))!;
    expect(light.position[2]).toBeGreaterThan(reach);
    expect(light.position[2]).toBeLessThan(7 - reach);
  });

  it('lượt về trả đúng bản vẽ: không tường, ô cửa, mái nào thành người dùng sửa', () => {
    const back = toSpatialGraph(scene).graph;
    const plain = toSpatialGraph(toPascalScene({ ...graph, roofs: [] }).scene).graph;
    expect(back.walls).toEqual(plain.walls);
    expect(back.openings).toEqual(plain.openings);
    expect(back.roofs).toEqual(graph.roofs);
  });

  it('kéo ô cửa đã thu thì lưu đúng chỗ người dùng kéo tới', () => {
    const window = windowIn(scene, 'D-OPEN0000012');
    const moved = { ...scene, nodes: { ...scene.nodes, [window.id]: { ...window, position: [window.position[0] + 0.1, window.position[1], 0] } } } as PascalScene;
    const opening = toSpatialGraph(moved).graph.openings.find((one) => one.id === 'D-OPEN0000012');
    expect(opening?.widthMm).toBeCloseTo(window.width * 1000);
  });
});

describe('Mansard', () => {
  const graph = graphOf(MANSARD);
  const { scene } = toPascalScene(graph);

  it('cửa sổ nấp sau sườn thành mái cửa sổ mang bản sao của nó, nhìn ra ngoài', () => {
    const [dormer, ...others] = nodesOf<PascalDormerNode>(scene, 'dormer').filter((node) => node.id.includes('D-OPEN0000011'));
    expect(others).toHaveLength(0);
    expect(windowIn(scene, 'D-OPEN0000011').visible).toBe(false);
    const copy = scene.nodes[dormer!.children[0]!] as PascalWindowNode;
    expect(copy).toMatchObject({ dormerId: dormer!.id, dormerFace: 'front', width: 1.2, height: 1.4 });
    expect(copy).not.toHaveProperty('wallId');
    const host = scene.nodes[dormer!.roofSegmentId] as unknown as { rotation: number; children: readonly string[] };
    expect(host.children).toContain(dormer!.id);
    // Mặt trước (+z của mái cửa sổ) quay về phía y âm của bản vẽ, tức ra ngoài tường nam.
    expect(Math.cos(host.rotation + dormer!.rotation)).toBeCloseTo(-1);
  });

  it('lượt về giữ cửa sổ gốc, không lưu mái cửa sổ', () => {
    const back = toSpatialGraph(scene);
    expect(back.graph.openings).toHaveLength(2);
    expect(back.graph.openings.find((one) => one.id === 'D-OPEN0000011')).toMatchObject({ widthMm: 1200, heightMm: 1400, sillHeightMm: 900, offsetMm: 4000 });
    expect(back.graph.roofs).toEqual(graph.roofs);
    expect(back.skipped).toHaveLength(0);
  });
});

describe('tường rào, tường lan can thấp', () => {
  const FENCE = 'W-FENCE000001';
  const PARAPET = 'W-FENCE000002';
  const low = { kind: 'partition', heightMm: 1100, thicknessMm: 100 };
  const gate = { ...windowOf('D-GATE0000001', FENCE, 1000, 1500), kind: 'door', heightMm: 2000, sillHeightMm: 0 };
  const graph = graphOf([], {
    walls: [wallOf(FENCE, [-3000, -4000], [6000, -4000], low), wallOf(PARAPET, [10100, 7100], [10100, 9000], low)],
    openings: [gate],
  });
  const { scene } = toPascalScene(graph);

  it('màu mặt tiền cả hai mặt, không phào không len, đứng rời nhà vẫn hiện', () => {
    const exterior = wallIn(scene, SOUTH).slots?.['exterior'];
    for (const id of [FENCE, PARAPET]) {
      const wall = wallIn(scene, id);
      expect(wall.slots).toEqual({ interior: exterior, exterior });
      expect(wall.visible).not.toBe(false);
      for (const key of ['crown', 'skirting', 'chairRail']) expect(wall).not.toHaveProperty(key);
    }
  });

  it('rào sân cao 1,8 m (NO-1102) cũng là rào khi hai phía ngoài nhà; cao 2,1 m hay kề phòng thì vẫn là tường nhà', () => {
    const [YARD, BESIDE, TALL] = ['W-FENCE000003', 'W-FENCE000004', 'W-FENCE000005'];
    const at = (heightMm: number) => ({ ...low, heightMm });
    const built = toPascalScene(graphOf([], {
      walls: [wallOf(YARD, [-3000, -4000], [6000, -4000], at(1800)), wallOf(BESIDE, [10100, 1000], [10100, 3000], at(1800)), wallOf(TALL, [-3000, -6000], [6000, -6000], at(2100))],
      openings: [],
    })).scene;
    const exterior = wallIn(built, SOUTH).slots?.['exterior'];
    const yard = wallIn(built, YARD);
    expect([yard.slots, yard.visible, 'crown' in yard, 'skirting' in yard]).toEqual([{ interior: exterior, exterior }, undefined, false, false]);
    for (const id of [BESIDE, TALL]) expect(wallIn(built, id)).toHaveProperty('crown');
    expect(toSpatialGraph(built).graph.walls.find((wall) => wall.id === YARD)).not.toHaveProperty('paint');
  });

  it('lượt về không đọc màu ấy thành người dùng sơn; sơn tường có cổng cao hơn tường không bị từ chối', () => {
    expect(toSpatialGraph(scene).graph.walls.find((wall) => wall.id === FENCE)).not.toHaveProperty('paint');
    const wall = wallIn(scene, FENCE);
    const painted = { ...scene, nodes: { ...scene.nodes, [wall.id]: { ...wall, slots: { ...wall.slots, exterior: 'library:preset-white' } } } } as PascalScene;
    const result = createPascalEditCommand({ graph: normalizeSpatial(graph), scene: painted, commit: { origin: 'local', changedNodeIds: [wall.id] }, actorId: 'U-1' });
    expect(result.ok ? null : result.error).toBeNull();
  });

  it('mép lô gia đã có tường lan can thấp thì không đặt thêm lan can trùng lên', () => {
    const loggia = { ...roomOf('R-ROOM0000012', LEVEL, 'loggia'), outline: [{ x: 0, y: -1500 }, { x: 4000, y: -1500 }, { x: 4000, y: -100 }, { x: 0, y: -100 }] };
    // Sàn cao 3 m: hiên sát đất của nhà nhiều tầng không dựng lan can (DIEU-TRA-2712).
    const raised = (graph: SpatialGraph): SpatialGraph => ({ ...graph, levels: graph.levels.map((level) => ({ ...level, elevationMm: level.elevationMm + 3000 })) }) as SpatialGraph;
    const rails = (walls: readonly Wall[]) =>
      Object.keys(toPascalScene(raised(graphOf([], { rooms: [loggia], walls }))).scene.nodes).filter((id) => /railing/i.test(id)).length;
    const edge = wallOf(PARAPET, [0, -1500], [4000, -1500], low);
    expect(rails([])).toBe(3);
    expect(rails([edge])).toBe(2);
  });
});

describe('trần sân thượng (KHUNG-01)', () => {
  const FLAT = [segment(1, { roofType: 'flat', width: 10, depth: 7, pitch: 40, wallHeight: 3.3 })];
  const terrace = (id: string, levelId: string) => roomOf(id, levelId, 'loggia');
  it.each([
    ['lộ thiên', [], [], false],
    ['có tầng trên che', [], [roomOf('R-ROOM0000021', UPPER)], undefined],
    ['có mái che', FLAT, [], undefined],
  ])('%s', (_name, roofs, upper, visible) => {
    const graph = { ...graphOf(roofs), rooms: [terrace('R-ROOM0000011', LEVEL), ...upper] } as unknown as SpatialGraph;
    const { scene } = toPascalScene(graph);
    const ceiling = scene.nodes['ceiling_R-ROOM0000011'] as PascalCeilingNode;
    expect(ceiling.children).toHaveLength(1);
    expect([ceiling.visible, scene.nodes[ceiling.children[0]!]?.visible]).toEqual([visible, visible]);
  });
});

describe('khe giữa đỉnh tường và mái dốc (DIEU-TRA-2712)', () => {
  /** Mái hông phủ diềm 0,5 m quanh nhà, mép diềm ngang đỉnh tường: ở tim tường mặt dưới mái cao hơn 0,5·tan 30°. */
  const EAVES = [segment(1, { roofType: 'hip', width: 11, depth: 8, pitch: 30, wallHeight: 3.3 })];
  const AT_WALL = 3.3 + 0.5 * Math.tan(Math.PI / 6);
  /** Mặt dưới thấp nhất của các mảng cắt ngay trên điểm (x, z). */
  const cutAt = (wall: PascalWallNode, x: number, z: number): number =>
    undersideAt((wall.roofCut ?? []).map((patch) => ({ plane: planeOf(patch), outline: patch.map(([px, , pz]) => [px, pz] as const) }) as unknown as RoofPatch), [x, z]);
  /** Mặt phẳng qua đa giác (Newell). */
  const planeOf = (patch: readonly (readonly [number, number, number])[]): Plane => {
    const [nx, ny, nz] = patch.reduce(([a, b, c], [x, y, z], i) => {
      const [u, v, w] = patch[(i + 1) % patch.length]!;
      return [a + (y - v) * (z + w), b + (z - w) * (x + u), c + (x - u) * (y + v)] as const;
    }, [0, 0, 0] as readonly [number, number, number]);
    const [x, y, z] = patch[0]!;
    return [-nx / ny, -nz / ny, y + (nx * x + nz * z) / ny];
  };

  it('tường ngoài nối lên sát mặt dưới mái, lượt về đọc ra đúng tường như khi không có mái', () => {
    const { scene } = toPascalScene(graphOf(EAVES));
    for (const id of [SOUTH, EAST, NORTH, WEST]) {
      expect(wallIn(scene, id).roofTop).toBeGreaterThan(AT_WALL);
      expect(wallIn(scene, id).height).toBe(3.3);
    }
    expect(cutAt(wallIn(scene, SOUTH), 5, 0)).toBeCloseTo(AT_WALL, 6);
    expect(toSpatialGraph(scene).graph.walls).toEqual(toSpatialGraph(toPascalScene(graphOf([])).scene).graph.walls);
  });

  it('chỗ không có mái thì đỉnh tường giữ nguyên', () => {
    const half = [segment(1, { roofType: 'shed', width: 5, depth: 8, pitch: 20, position: [-2.5, 3.3, 0] })];
    const wall = wallIn(toPascalScene(graphOf(half)).scene, SOUTH);
    expect(wall.roofTop).toBeGreaterThan(3.5);
    expect(cutAt(wall, 8, 0)).toBeCloseTo(3.36, 6);
    // Dải chặn bắt đầu đúng ở mép mái, không khoét vào phần tường đã nối lên.
    const caps = wall.roofCut!.filter((patch) => patch.every(([, y]) => Math.abs(y - 3.36) < 1e-9));
    const edge = Math.max(...wall.roofCut!.filter((patch) => !caps.includes(patch)).flatMap((patch) => patch.map(([px]) => px)));
    const beyond = caps.find((patch) => patch.some(([px]) => px > 8))!;
    const begin = Math.min(...beyond.map(([px]) => px));
    expect(begin).toBeCloseTo(edge, 2);
    expect(begin).toBeLessThan(edge); // phải chồng nhau, hở là còn một màng tường cao tới `roofTop`
  });

  it.each([100, 300, 400, 600])('mẩu tường ngoài dài %i mm cũng nối lên mái', (mm) => {
    const stub = wallOf('W-WALL0000017', [4000, 0], [4000 + mm, 0]);
    const graph = graphOf(EAVES);
    const walls = [wallOf(SOUTH, [0, 0], [4000, 0]), stub, wallOf('W-WALL0000018', [4000 + mm, 0], [10000, 0]), ...graph.walls.slice(1)];
    const wall = wallIn(toPascalScene({ ...graph, walls, openings: [] } as SpatialGraph).scene, stub.id);
    expect(wall.roofTop).toBeGreaterThan(AT_WALL);
  });

  // `drop`: hạ cả mái; 3,95 m thì mặt dưới mái chỉ cao hơn đỉnh tường (3,55 m) ở ngay đầu cao rồi chìm xuống dưới tường.
  it.each([...[100, 200, 300, 400, 600, 3000].flatMap((mm) => [[mm, 1, 0], [mm, -1, 0]] as const), [3000, 1, 3.95], [3000, -1, 3.95]] as const)('tường dài %i mm dưới mái dốc 45° dọc tường (hướng %i, hạ %f m): đỉnh sát mái suốt chiều dài', (mm, way, drop) => {
    const slope = [segment(1, { roofType: 'shed', width: 8, depth: 11, pitch: 45, wallHeight: 0, position: [0, -drop, 0], rotation: (way * Math.PI) / 2 })];
    const graph = graphOf(slope);
    const start = way > 0 ? 3000 : 7000 - mm; // đầu cao luôn cách mép thấp 7,5 m
    const wall = wallIn(toPascalScene({ ...graph, walls: [wallOf(SOUTH, [start, 0], [start + mm, 0])], openings: [] } as SpatialGraph).scene, SOUTH);
    // Mặt dưới mái thật: thấp nhất ở mép 5,5 m cách tim nhà, dốc lên 1:1 theo trục tường.
    const under = (x: number): number => (way > 0 ? 10.5 - x : x + 0.5) - drop;
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const x = (start + mm * t) / 1000;
      expect(Math.min(wall.roofTop ?? wall.height, cutAt(wall, x, 0))).toBeCloseTo(under(x), 3);
    }
  });

  it('tường lửng, tường trong nhà, tường đỡ phòng tầng trên và mái bằng sát đỉnh tường: y nguyên', () => {
    const parapet = wallOf('W-WALL0000015', [0, 2000], [0, 5000], { heightMm: 1100 });
    const inner = wallOf('W-WALL0000016', [5000, 0], [5000, 7000], { kind: 'partition' });
    const { scene } = toPascalScene(graphOf(EAVES, { walls: [parapet, inner] }));
    for (const id of [parapet.id, inner.id]) expect(wallIn(scene, id).roofTop).toBeUndefined();
    const carried = toPascalScene(graphOf(EAVES, { rooms: [roomOf('R-ROOM0000021', UPPER)] })).scene;
    expect(wallIn(carried, SOUTH).roofTop).toBeUndefined();
    const flat = toPascalScene(graphOf([segment(1, { roofType: 'flat', width: 11, depth: 8, position: [0, 3.3, 0] })])).scene;
    expect(wallIn(flat, SOUTH).roofTop).toBeUndefined();
  });
});
