// @vitest-environment node
/**
 * K19 — node mặt ngoài AppFront sinh cho phong cách Đông Dương (cửa chớp đầu vòm, đai tầng, lan can `fence`,
 * hiên vòm) phải qua đúng lược đồ zod của Pascal: Pascal parse cửa lúc nạp, node sai lược đồ thì bị bỏ im lặng.
 */

import {
  AnyNode,
  getEffectiveRoofSurfaceMaterial,
  getMaterialPresetByRef,
  hasSegmentMaterialOverride,
  type RoofNode,
  type RoofSegmentNode,
} from '@pascal-app/core';
import { describe, expect, it } from 'vitest';

import { createSampleBuilding, sampleLevelId } from '@/domain/spatial/__fixtures__/sampleBuilding';
import type { Opening, Point, Roof, Room, SpatialGraph, Wall } from '@/domain/spatial/types';
import { roofNodesOf } from '@/lib/pascal/roofs';
import { exteriorOf, SCENE_STYLE_IDS, SCENE_STYLES } from '@/lib/pascal/sceneStyles';
import { toPascalScene } from '@/lib/pascal/toPascal';

const LEVEL = sampleLevelId(0);
const meta = { source: 'ai', reviewed: false, confidence: 0.9 } as const;
const box = (x0: number, y0: number, x1: number, y1: number): Point[] => [
  { x: x0, y: y0 },
  { x: x1, y: y0 },
  { x: x1, y: y1 },
  { x: x0, y: y1 },
];
const wall = (id: string, kind: Wall['kind'], [x0, y0]: readonly number[], [x1, y1]: readonly number[]): Wall =>
  ({ ...meta, id, levelId: LEVEL, kind, thicknessMm: 200, heightMm: 3600, centreline: { start: { x: x0, y: y0 }, end: { x: x1, y: y1 } } }) as unknown as Wall;
const room = (id: string, usage: Room['usage'], outline: Point[]): Room =>
  ({ ...meta, id, levelId: LEVEL, name: id, usage, outline, areaM2: 10, wallIds: [] }) as unknown as Room;

/** Lô gia 6,6 × 2,4 m trước phòng khách; tường sau phòng khách có một cửa sổ đứng (thành chớp đầu vòm). */
const GRAPH: SpatialGraph = {
  ...createSampleBuilding(),
  furniture: [],
  openings: [
    { ...meta, id: 'O-OPEN0000011', wallId: 'W-WALL0000015', kind: 'window', offsetMm: 2000, widthMm: 800, heightMm: 1400, sillHeightMm: 900, swing: 'left' } as unknown as Opening,
    { ...meta, id: 'O-OPEN0000012', wallId: 'W-WALL0000014', kind: 'door', offsetMm: 3000, widthMm: 900, heightMm: 2100, sillHeightMm: 0, swing: 'left' } as unknown as Opening,
  ],
  walls: [
    wall('W-WALL0000011', 'envelope', [0, 0], [6600, 0]),
    wall('W-WALL0000012', 'envelope', [0, 0], [0, 6000]),
    wall('W-WALL0000013', 'envelope', [6600, 0], [6600, 6000]),
    wall('W-WALL0000014', 'partition', [0, 2400], [6600, 2400]),
    wall('W-WALL0000015', 'envelope', [0, 6000], [6600, 6000]),
  ],
  rooms: [room('R-ROOM0000011', 'loggia', box(0, 0, 6600, 2400)), room('R-ROOM0000012', 'livingRoom', box(0, 2400, 6600, 6000))],
};

describe('K19 — node mặt ngoài qua lược đồ Pascal', () => {
  const { scene } = toPascalScene(GRAPH, { style: SCENE_STYLES['dong-duong'] });
  const nodes = Object.values(scene.nodes).filter((node) => ['wall', 'door', 'window', 'fence'].includes(node.type));

  it('có đủ loại node mặt ngoài để kiểm', () => {
    const fields = nodes as unknown as Record<string, unknown>[];
    expect(fields.some((n) => n['windowType'] === 'louvered' && n['openingShape'] === 'arch')).toBe(true);
    expect(fields.some((n) => n['type'] === 'fence')).toBe(true);
    expect(fields.some((n) => n['chairRail'] !== undefined)).toBe(true);
    expect(fields.some((n) => String(n['id']).startsWith('wall_DRESS-arcade-'))).toBe(true);
  });

  it.each(nodes.map((node) => [node.id, node] as const))('%s', (_id, node) => {
    const parsed = AnyNode.safeParse(node);
    expect(parsed.success, parsed.success ? '' : JSON.stringify(parsed.error.issues.slice(0, 3))).toBe(true);
  });
});

/**
 * K19 (f14, 21/12): ngói của phong cách đặt lên MẶT mái làm mái biến mất — Pascal coi mặt mái có vật liệu riêng là
 * "đã sơn", bỏ nó khỏi vỏ mái gộp (`updateMergedRoofGeometry` lọc `hasSegmentMaterialOverride`), vỏ còn 1 tam giác.
 */
describe.each(SCENE_STYLE_IDS)('mái theo phong cách %s vẫn vào vỏ mái gộp', (id) => {
  const roof = {
    id: 'RF-1',
    levelId: LEVEL,
    confidence: 1,
    source: 'ai',
    reviewed: false,
    nodes: [
      { object: 'node', id: 'roof_x', type: 'roof', metadata: {} },
      { object: 'node', id: 'rseg_A', type: 'roof-segment', roofType: 'hip', width: 8, depth: 6, pitch: 30, metadata: {} },
    ],
  } as unknown as Roof;
  const [head, ...segments] = roofNodesOf(roof, `level_${LEVEL}`, SCENE_STYLES[id]) as unknown as [RoofNode, ...RoofSegmentNode[]];

  it('không mặt mái nào mang vật liệu riêng; ngói nằm trên node mái và là vật liệu thư viện có thật', () => {
    expect(segments.length).toBeGreaterThan(0);
    for (const segment of segments) expect(hasSegmentMaterialOverride(segment)).toBe(false);
    const roofTop = exteriorOf(SCENE_STYLES[id]).roofTop;
    expect(getEffectiveRoofSurfaceMaterial(head, 'top').materialPreset).toBe(roofTop ?? undefined);
    if (roofTop !== null) expect(getMaterialPresetByRef(roofTop)).not.toBeNull();
  });
});
