// @vitest-environment node
/** Mặt ngoài theo phong cách (K19): năm phong cách cũ không đổi, Đông Dương ra cửa chớp, đai ngà, ngói, lan can sắt. */

import { describe, expect, it } from 'vitest';

import { SpatialGraphDocumentSchema } from '@/api/schemas/spatialGraph';
import type { LevelId, Roof, RoofId } from '@/domain/spatial/types';

import { fixtureF2 } from '../__fixtures__';
import { roofNodesOf, roofOf } from '../roofs';
import { DEFAULT_EXTERIOR, exteriorOf, SCENE_STYLE_IDS, SCENE_STYLES } from '../sceneStyles';
import { facadeRoomsOf, railingFenceOf, windowLookOf, withLoggiaFacade, withStyleTrim } from '../styleExterior';
import { toPascalScene } from '../toPascal';
import { toSpatialGraph } from '../toSpatial';
import type { PascalNode, PascalRoofNode, PascalScene, PascalWallNode } from '../types';

const DONG_DUONG = SCENE_STYLES['dong-duong'];
const AM_AP = SCENE_STYLES['am-ap'];
const WOOD = 'scene:mat_style_dong_duong_wood';
const TRIM = 'scene:mat_style_dong_duong_trim';

describe('SceneExterior — năm phong cách cũ giữ đúng giá trị trước K19', () => {
  it('mặc định ghim bằng giá trị thật, không qua hằng số', () => {
    expect(DEFAULT_EXTERIOR).toEqual({
      trim: null,
      roofTop: null,
      windowSlots: { frame: 'library:preset-white', glass: 'scene:mat_appfront_glass' },
      doorSlots: { panel: 'library:wood-woodfine1', frame: 'library:preset-white', hardware: 'library:metal-brass' },
      shutters: false,
      railing: null,
      arcade: false,
    });
  });

  it.each(SCENE_STYLE_IDS.filter((id) => id !== 'dong-duong'))('%s không khai mặt ngoài', (id) => {
    expect(SCENE_STYLES[id].exterior).toBeUndefined();
    expect(exteriorOf(SCENE_STYLES[id])).toBe(DEFAULT_EXTERIOR);
  });

  it('Đông Dương: ngói vảy cá, cửa gỗ nâu sẫm, chớp, lan can con tiện / sắt', () => {
    expect(exteriorOf(DONG_DUONG)).toMatchObject({
      trim: TRIM,
      roofTop: 'library:roof-weatheredshingles',
      windowSlots: { frame: WOOD },
      doorSlots: { panel: WOOD, frame: WOOD },
      shutters: true,
      railing: { ground: TRIM, upper: 'scene:mat_style_dong_duong_iron' },
      arcade: true,
    });
  });
});

describe('windowLookOf', () => {
  const tall = { widthMm: 800, heightMm: 1400 };

  it('phong cách không chớp, hay tường trong: chỉ khe', () => {
    expect(windowLookOf(tall, AM_AP, true)).toEqual({ slots: DEFAULT_EXTERIOR.windowSlots });
    expect(windowLookOf(tall, DONG_DUONG, false)).toEqual({ slots: exteriorOf(DONG_DUONG).windowSlots });
  });

  it('tường ngoài: chớp lật, nan cùng gỗ khung, đầu vòm bán nguyệt khi ô cao hơn rộng', () => {
    expect(windowLookOf(tall, DONG_DUONG, true)).toEqual({
      slots: { frame: WOOD, glass: WOOD },
      windowType: 'louvered',
      openingShape: 'arch',
      archHeight: 0.4,
    });
    expect(windowLookOf({ widthMm: 1800, heightMm: 1400 }, DONG_DUONG, true)).not.toHaveProperty('openingShape');
  });
});

describe('withStyleTrim', () => {
  const wall = (sides: Partial<PascalWallNode>): PascalWallNode =>
    ({
      object: 'node',
      id: 'wall_W-1',
      type: 'wall',
      parentId: 'level_L-1',
      children: [],
      start: [0, 0],
      end: [4, 0],
      thickness: 0.2,
      height: 3.6,
      slots: { interior: 'a', exterior: 'b' },
      crown: { enabled: true, sides: 'interior', height: 0.09, proud: 0.035, profile: 'crown-cove' },
      ...sides,
    }) as PascalWallNode;

  it('tường có mặt ngoài: đai ngà sát đỉnh + chân tường ngoài ngà, khe mặt tường giữ nguyên', () => {
    const out = withStyleTrim(wall({ frontSide: 'exterior', backSide: 'interior' }), DONG_DUONG);
    expect(out.chairRail).toMatchObject({ enabled: true, sides: 'exterior', profile: 'flat', offsetY: 99 });
    expect(out.slots).toEqual({ interior: 'a', exterior: 'b', chairRailExterior: TRIM, skirtingExterior: TRIM });
  });

  it('vách trong, tường không phào, hay phong cách cũ: nguyên node', () => {
    const inner = wall({});
    // Tường kính/tường thấp: `wallDressingOf` không cho phào.
    const glass = Object.fromEntries(Object.entries(wall({ frontSide: 'exterior' })).filter(([key]) => key !== 'crown')) as unknown as PascalWallNode;
    const outer = wall({ backSide: 'exterior' });
    expect(withStyleTrim(inner, DONG_DUONG)).toBe(inner);
    expect(withStyleTrim(glass, DONG_DUONG)).toBe(glass);
    expect(withStyleTrim(outer, AM_AP)).toBe(outer);
  });
});

describe('withLoggiaFacade', () => {
  const box = (usage: string, y0: number, y1: number) =>
    ({ id: `R-${usage}`, levelId: 'L-1', usage, outline: [{ x: 0, y: y0 }, { x: 4000, y: y0 }, { x: 4000, y: y1 }, { x: 0, y: y1 }] }) as never;
  const rooms = [box('loggia', -2000, 0), box('livingRoom', 0, 4000)];
  const geometry = { levelId: 'L-1', thicknessMm: 200, centreline: { start: { x: 0, y: 0 }, end: { x: 4000, y: 0 } } } as never;
  const node = (exterior: string) =>
    ({
      type: 'wall',
      slots: { interior: 'in', exterior },
      crown: { enabled: true },
      metadata: { appfront: { confidence: 1, source: 'ai', reviewed: false, fields: { styleSlots: { interior: 'in', exterior: 'in' } } } },
    }) as unknown as PascalWallNode;
  const OCHRE = 'scene:mat_style_dong_duong_exterior';

  it('mặt phía lô gia thành mặt ngoài vàng đất, `styleSlots` theo cùng (lượt về không ra sơn)', () => {
    const out = withLoggiaFacade(node('in'), geometry, rooms, DONG_DUONG);
    expect(out).toMatchObject({ frontSide: 'interior', backSide: 'exterior', slots: { exterior: OCHRE } });
    expect(out.metadata?.appfront?.fields?.['styleSlots']).toEqual({ interior: 'in', exterior: OCHRE });
  });

  it('không giáp phòng trong nhà ở phía nào (đầu lô gia, tường sân): cả hai mặt là mặt ngoài, mặt người dùng sơn thì giữ', () => {
    const yard = { ...(box('other', -2000, 0) as Record<string, unknown>), finish: 'decking' } as never;
    for (const around of [[], [box('loggia', -2000, 0)], [yard]]) {
      const out = withLoggiaFacade(node('in'), geometry, around, DONG_DUONG);
      expect(out.slots).toEqual({ interior: OCHRE, exterior: OCHRE });
      expect(out.metadata?.appfront?.fields?.['styleSlots']).toEqual({ interior: OCHRE, exterior: OCHRE });
    }
    expect(withLoggiaFacade(node('library:preset-sage'), geometry, [], DONG_DUONG).slots).toEqual({ interior: OCHRE, exterior: 'library:preset-sage' });
  });

  it('người dùng đã sơn mặt ấy thì giữ; phong cách cũ, hay hai phía đều phòng thường: nguyên node', () => {
    expect(withLoggiaFacade(node('library:preset-sage'), geometry, rooms, DONG_DUONG).slots?.['exterior']).toBe('library:preset-sage');
    const plain = node('in');
    expect(withLoggiaFacade(plain, geometry, rooms, AM_AP)).toBe(plain);
    expect(withLoggiaFacade(plain, geometry, [box('bedroom', -2000, 0), box('livingRoom', 0, 4000)], DONG_DUONG)).toBe(plain);
  });
});

describe('facadeRoomsOf', () => {
  const room = (usage: string) =>
    ({ id: 'R-1', levelId: 'L-1', usage, outline: [{ x: 0, y: 0 }, { x: 4000, y: 0 }, { x: 4000, y: 3000 }, { x: 0, y: 3000 }] }) as never;
  const wall = (x0: number, y0: number, x1: number, y1: number) =>
    ({ id: `W-${x0}-${y0}`, levelId: 'L-1', thicknessMm: 200, centreline: { start: { x: x0, y: y0 }, end: { x: x1, y: y1 } } }) as never;
  const three = [wall(0, 0, 4000, 0), wall(4000, 0, 4000, 3000), wall(0, 0, 0, 3000)];
  const usageOf = (usage: string, walls: never[]) => facadeRoomsOf(walls, [room(usage)])[0]?.usage;

  it('nhà xe hở một mép tính như lô gia; đủ tường, khe hẹp hay phòng ở thì giữ nguyên', () => {
    expect(usageOf('other', three)).toBe('loggia');
    expect(usageOf('other', [...three, wall(0, 3000, 4000, 3000)])).toBe('other');
    expect(usageOf('other', [...three, wall(0, 3000, 3200, 3000)])).toBe('other');
    expect(usageOf('livingRoom', three)).toBe('livingRoom');
  });
});

describe('railingFenceOf', () => {
  const span = { anchor: 'W-9', start: { x: 0, y: 0 }, end: { x: 3000, y: 0 } };

  it('phong cách cũ: null (giữ lan can kính)', () => {
    expect(railingFenceOf(span, 'level_L-1', AM_AP, false)).toBeNull();
  });

  it('tầng trệt con tiện ngà 0,8 m, tầng trên sắt 1,1 m; id DRESS như món lan can cũ', () => {
    const ground = railingFenceOf(span, 'level_L-1', DONG_DUONG, true);
    const upper = railingFenceOf(span, 'level_L-2', DONG_DUONG, false);
    expect(ground).toMatchObject({ id: 'fence_DRESS-railing-W-9', type: 'fence', style: 'guard', height: 0.8, start: [0, 0], end: [3, 0] });
    expect(ground?.slots).toEqual({ posts: TRIM, infill: TRIM, base: TRIM, rail: TRIM });
    expect(upper).toMatchObject({ parentId: 'level_L-2', height: 1.1, guardInfill: 'balusters' });
    expect(upper?.slots['infill']).toBe('scene:mat_style_dong_duong_iron');
  });
});

describe('mái theo phong cách (roofs.ts)', () => {
  const segment = (extra: Record<string, unknown> = {}) => ({ object: 'node', id: 'rseg_A', type: 'roof-segment', roofType: 'hip', metadata: {}, ...extra });
  const roof = (head: Record<string, unknown>, seg: Record<string, unknown>): Roof =>
    ({ id: 'RF-1', levelId: 'L-1', confidence: 1, source: 'ai', reviewed: false, nodes: [{ object: 'node', id: 'roof_x', type: 'roof', metadata: {}, ...head }, seg] }) as unknown as Roof;
  const build = (r: Roof) => roofNodesOf(r, 'level_L-1', DONG_DUONG) as readonly PascalNode[];
  const saved = (nodes: readonly PascalNode[]) => {
    const scene = { nodes: Object.fromEntries(nodes.map((n) => [n.id, n])), rootNodeIds: [] } as unknown as PascalScene;
    const out = roofOf(scene, nodes[0] as PascalRoofNode, 'RF-1' as RoofId, 'L-1' as LevelId, { confidence: 1, source: 'ai', reviewed: false });
    return typeof out === 'string' ? out : out.nodes;
  };

  it('node MÁI chưa sơn nhận ngói, mặt mái không (mặt mái có vật liệu riêng bị Pascal bỏ khỏi vỏ gộp → mất mái)', () => {
    const nodes = build(roof({}, segment()));
    expect(nodes[0]).toMatchObject({ topMaterialPreset: 'library:roof-weatheredshingles', edgeMaterial: { id: 'mat_style_dong_duong_exterior' }, wallMaterial: { id: 'mat_style_dong_duong_trim' }, metadata: { appfrontDefaults: ['topMaterialPreset', 'edgeMaterial', 'wallMaterial'] } });
    expect(nodes[1]).not.toHaveProperty('topMaterialPreset');
    expect(saved(nodes)[0]).toEqual({ object: 'node', id: 'roof_RF-1', type: 'roof', metadata: {} });
  });

  it('khoá `undefined` Pascal thêm lúc nạp không thành sửa; người dùng sơn khác thì giữ; mái đã sơn thì không đè', () => {
    const nodes = build(roof({}, segment()));
    const migrated = { ...nodes[0]!, edgeMaterial: undefined, edgeMaterialPreset: undefined } as unknown as PascalNode;
    expect(saved([migrated, nodes[1]!])).toEqual(saved(build(roof({}, segment()))));
    const repainted = [{ ...nodes[0]!, topMaterialPreset: 'library:roof-claytiles' } as unknown as PascalNode, nodes[1]!];
    expect(saved(repainted)[0]).toMatchObject({ topMaterialPreset: 'library:roof-claytiles' });
    expect(build(roof({ materialPreset: 'library:preset-white' }, segment()))[0]).not.toHaveProperty('topMaterialPreset');
    expect(roofNodesOf(roof({}, segment()), 'level_L-1')).toEqual(roofNodesOf(roof({}, segment()), 'level_L-1', AM_AP));
  });
});

describe('cảnh F2 với Đông Dương', () => {
  const graph = SpatialGraphDocumentSchema.parse(fixtureF2().doc).graph;
  const amAp = toPascalScene(graph, { style: AM_AP });
  const dongDuong = toPascalScene(graph, { style: DONG_DUONG });
  const fieldsOf = (scene: PascalScene) => Object.values(scene.nodes) as unknown as Record<string, unknown>[];

  it('ấm áp: không chớp, không đai, không rào — như trước K19', () => {
    const nodes = fieldsOf(amAp.scene);
    expect(nodes.some((n) => n['windowType'] === 'louvered' || n['chairRail'] !== undefined || n['type'] === 'fence')).toBe(false);
    for (const n of nodes.filter((node) => node['type'] === 'window')) expect(n['slots']).toEqual(DEFAULT_EXTERIOR.windowSlots);
  });

  it('Đông Dương: cửa sổ tường ngoài thành chớp, cửa đi gỗ nâu, tường ngoài có đai', () => {
    const nodes = fieldsOf(dongDuong.scene);
    expect(nodes.filter((n) => n['windowType'] === 'louvered').length).toBeGreaterThan(0);
    expect(nodes.filter((n) => n['type'] === 'door').every((n) => (n['slots'] as Record<string, string>)['panel'] === WOOD)).toBe(true);
    expect(nodes.filter((n) => n['chairRail'] !== undefined).length).toBeGreaterThan(0);
  });

  it('lượt về đọc ra đúng đồ thị như ấm áp: không "sửa ma" do mặt ngoài', () => {
    const back = (scene: PascalScene) => toSpatialGraph(scene);
    const [a, d] = [back(amAp.scene), back(dongDuong.scene)];
    expect(d.skipped).toEqual(a.skipped);
    expect(d.graph.walls).toEqual(a.graph.walls);
    expect(d.graph.openings).toEqual(a.graph.openings);
    expect(d.graph.roofs).toEqual(a.graph.roofs);
  });
});
