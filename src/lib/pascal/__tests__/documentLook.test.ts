// @vitest-environment node
/** MAU-01: mặt ngoài theo hồ sơ — màu, vật liệu, điểm nhấn; nội thất giữ nguyên; lượt về không ra sửa ma. */

import { describe, expect, it } from 'vitest';

import type { DocumentLook } from '@/api/schemas/documentLook';
import { createSampleBuilding, sampleLevelId } from '@/domain/spatial/__fixtures__/sampleBuilding';
import type { LevelId, Opening, Point, Roof, RoofId, Room, SpatialGraph, Wall } from '@/domain/spatial/types';

import { lighten, styleWithDocumentLook, TINT_TEXTURE_MEAN, tintOf } from '../documentLook';
import { roofNodesOf, roofOf } from '../roofs';
import { DEFAULT_EXTERIOR, exteriorOf, SCENE_STYLES } from '../sceneStyles';
import { toPascalScene } from '../toPascal';
import { toSpatialGraph } from '../toSpatial';
import type { PascalFenceNode, PascalNode, PascalRoofNode, PascalScene, PascalWallNode } from '../types';

const LEVELS = [sampleLevelId(0), sampleLevelId(1)] as const;
const meta = { source: 'ai', reviewed: false, confidence: 0.9 } as const;
const BASE = SCENE_STYLES['go-am'];
const NOTHING: DocumentLook = { source: 'text', woodSlats: false, shutters: false };
/** Nhà gỗ: tường kem, chân ốp đá, mái ghi, lam gỗ, khung đen. */
const LOOK: DocumentLook = {
  source: 'both',
  wallColor: '#e3c9ac',
  wallMaterial: 'plaster',
  roofColor: '#6b6a6f',
  baseColor: '#45474a',
  baseMaterial: 'stone',
  woodColor: '#966841',
  woodSlats: true,
  shutters: true,
  frame: 'dark',
  railing: 'glass',
};

const wallOf = (id: string, levelId: string, [x0, y0]: readonly number[], [x1, y1]: readonly number[]): Wall =>
  ({ ...meta, id, levelId, kind: 'envelope', thicknessMm: 200, heightMm: 3300, centreline: { start: { x: x0, y: y0 }, end: { x: x1, y: y1 } } }) as unknown as Wall;
const windowOf = (id: string, wallId: string, offsetMm: number, widthMm = 1600): Opening =>
  ({ ...meta, id, wallId, kind: 'window', offsetMm, widthMm, heightMm: 1400, sillHeightMm: 900, swing: 'left' }) as unknown as Opening;
const outline: Point[] = [{ x: 0, y: 0 }, { x: 6000, y: 0 }, { x: 6000, y: 5000 }, { x: 0, y: 5000 }];

/** Hộp 6 × 5 m mỗi tầng; mặt trước (y = 0) có một cửa sổ 1,6 m ở giữa. */
const graphOf = (levels: readonly string[]): SpatialGraph => {
  const sample = createSampleBuilding();
  const ids = (n: number, k: number) => `W-WALL00000${String(n + 1)}${String(k)}`;
  return {
    ...sample,
    levels: sample.levels.filter((level) => levels.includes(level.id)),
    furniture: [],
    walls: levels.flatMap((level, n) => [
      wallOf(ids(n, 1), level, [0, 0], [6000, 0]),
      wallOf(ids(n, 2), level, [6000, 0], [6000, 5000]),
      wallOf(ids(n, 3), level, [6000, 5000], [0, 5000]),
      wallOf(ids(n, 4), level, [0, 5000], [0, 0]),
    ]),
    openings: levels.map((_level, n) => windowOf(`D-OPEN00000${String(n + 1)}1`, ids(n, 1), 2200)),
    rooms: levels.map((level, n) => ({ ...meta, id: `R-ROOM00000${String(n + 1)}1`, levelId: level, name: 'Phòng', usage: 'livingRoom', outline, areaM2: 30, wallIds: [] }) as unknown as Room),
  };
};
const nodesOf = <T extends PascalNode>(scene: PascalScene, type: string, id = '') =>
  Object.values(scene.nodes).filter((node) => node.type === type && node.id.includes(id)) as T[];
const colourOf = (style: ReturnType<typeof styleWithDocumentLook>, ref: string | null | undefined) =>
  style.materials?.find((material) => `scene:${material.id}` === ref)?.material;

describe('tintOf, lighten', () => {
  it('hệ số × trung bình ảnh = màu hồ sơ (sai không quá 1 bậc); màu sáng hơn ảnh cắt ở trắng', () => {
    const lin = (v: number) => ((v / 255 + 0.055) / 1.055) ** 2.4;
    const tint = parseInt(tintOf('#6b6a6f').slice(1, 3), 16);
    expect(Math.abs(lin(tint) * lin(TINT_TEXTURE_MEAN) - lin(0x6b))).toBeLessThan(0.005);
    expect(tintOf('#ffffff')).toBe('#ffffff');
  });

  it('phào sáng hơn tường, không đổi khi tỉ lệ 0', () => {
    expect(lighten('#808080', 0.5)).toBe('#c0c0c0');
    expect(lighten('#808080', 0)).toBe('#808080');
  });
});

describe('styleWithDocumentLook', () => {
  it('chỉ mặt ngoài đổi: id, sàn, tường trong, đồ của phong cách giữ nguyên', () => {
    const out = styleWithDocumentLook(BASE, LOOK);
    const { wall, exterior, materials, ...rest } = out;
    const { wall: ownWall, ...ownRest } = BASE;
    expect(rest).toEqual(ownRest);
    expect(wall.interior).toBe(ownWall.interior);
    expect(colourOf(out, wall.exterior)?.properties.color).toBe('#e3c9ac');
    expect(exterior?.roofTop).toBe('scene:mat_document_roof');
    expect(colourOf(out, exterior?.groundWall)?.texture?.url).toContain('stone');
    expect(materials?.length).toBe(new Set(materials?.map((m) => m.id)).size);
  });

  it('hồ sơ không cho biết gì: mặt ngoài của phong cách, chỉ cửa đi lấy gỗ', () => {
    const exterior = exteriorOf(styleWithDocumentLook(BASE, NOTHING));
    expect(styleWithDocumentLook(BASE, NOTHING).wall).toEqual(BASE.wall);
    expect(exterior).toMatchObject({ trim: null, roofTop: null, windowSlots: DEFAULT_EXTERIOR.windowSlots, shutters: false, railing: null, arcade: false });
    expect(exterior).not.toHaveProperty('sidePanels');
  });

  it.each([
    ['glass', null],
    ['iron', { ground: 'scene:mat_document_trim', upper: 'scene:mat_document_iron' }],
    ['baluster', { ground: 'scene:mat_document_trim', upper: 'scene:mat_document_trim' }],
    ['wood', { ground: 'scene:mat_document_wood', upper: 'scene:mat_document_wood' }],
  ] as const)('lan can %s', (railing, expected) => {
    expect(exteriorOf(styleWithDocumentLook(BASE, { ...LOOK, railing })).railing).toEqual(expected);
  });

  it('cửa chớp: khung gỗ thì cả cánh là chớp, khung đen thì tấm nan hai bên', () => {
    const wood = exteriorOf(styleWithDocumentLook(BASE, { ...LOOK, frame: 'wood', woodSlats: false }));
    const dark = exteriorOf(styleWithDocumentLook(BASE, { ...LOOK, woodSlats: false }));
    expect([wood.shutters, wood.sidePanels]).toEqual([true, undefined]);
    expect([dark.shutters, dark.sidePanels]).toEqual([false, 'scene:mat_document_wood']);
  });

  it('khung trắng mà hồ sơ không nói gỗ: cánh cửa trắng', () => {
    const doors = (look: Partial<DocumentLook>) => exteriorOf(styleWithDocumentLook(BASE, { ...NOTHING, frame: 'white', ...look })).doorSlots;
    expect(doors({})['panel']).toBe('scene:mat_document_frame');
    expect(doors({ woodColor: '#966841' })['panel']).toBe('scene:mat_document_wood');
  });

  it('hiên vòm theo gợi ý Đông Dương dù nội thất là phong cách khác; tường bê tông có vân bê tông', () => {
    const out = styleWithDocumentLook(BASE, { ...NOTHING, style: 'dong-duong', wallColor: '#8c877f', wallMaterial: 'concrete' });
    expect(exteriorOf(out).arcade).toBe(true);
    expect(colourOf(out, out.wall.exterior)?.texture?.url).toContain('concrete');
  });
});

describe('cảnh 3D theo hồ sơ', () => {
  const style = styleWithDocumentLook(BASE, LOOK);
  const { scene } = toPascalScene(graphOf(LEVELS), { style });
  const walls = nodesOf<PascalWallNode>(scene, 'wall', 'WALL');

  it('vật liệu hồ sơ có trong cảnh; phong cách thường thì không', () => {
    expect(Object.keys(scene.materials ?? {})).toEqual(expect.arrayContaining(style.materials!.map((material) => material.id)));
    expect(Object.keys(toPascalScene(graphOf(LEVELS), { style: BASE }).scene.materials ?? {}).some((id) => id.startsWith('mat_document'))).toBe(false);
  });

  it('tầng trệt ốp đá, tầng trên màu tường; `styleSlots` theo cùng', () => {
    const slot = (n: number) => walls.filter((node) => node.id.includes(`WALL00000${String(n)}`)).map((node) => node.slots?.['exterior']);
    expect(new Set(slot(1))).toEqual(new Set(['scene:mat_document_base']));
    expect(new Set(slot(2))).toEqual(new Set(['scene:mat_document_wall']));
    for (const wall of walls) {
      const slots = wall.metadata?.appfront?.fields?.['styleSlots'] as Record<string, string> | undefined;
      expect(slots?.['exterior']).toBe(wall.slots?.['exterior']);
    }
  });

  it('tầng áp mái: tường ngoài giữ màu tường dù mái dốc đứng (tường thừa đã cắt theo mái, `atticWalls.ts`)', () => {
    const upper = (pitch: number) => {
      const nodes = [{ object: 'node', id: 'roof_x', type: 'roof', metadata: {} }, { object: 'node', id: 'rseg_A', type: 'roof-segment', roofType: 'shed', pitch, metadata: {} }];
      const graph = { ...graphOf(LEVELS), roofs: [{ ...meta, id: 'RF-1', levelId: LEVELS[1], nodes } as unknown as Roof] };
      return new Set(nodesOf<PascalWallNode>(toPascalScene(graph, { style }).scene, 'wall', 'WALL000002').map((node) => node.slots?.['exterior']));
    };
    expect(upper(72)).toEqual(new Set(['scene:mat_document_wall']));
    expect(upper(35)).toEqual(new Set(['scene:mat_document_wall']));
  });

  it('tấm nan: một đôi bằng nhau ở cửa sổ tầng trên, ngoài mặt tường, cao đúng ô cửa', () => {
    const panels = nodesOf<PascalFenceNode>(scene, 'fence', 'DRESS-panel-');
    expect(panels).toHaveLength(2);
    for (const panel of panels) {
      expect(panel).toMatchObject({ height: 1.4, style: 'slat', slots: { infill: 'scene:mat_document_wood' } });
      expect(panel.supportOffset).toBeCloseTo(0.9);
      expect(panel.end[0] - panel.start[0]).toBeCloseTo(0.9);
      expect(panel.start[1]).toBeLessThan(-0.1);
      expect(scene.nodes[panel.parentId!]).toMatchObject({ type: 'level' });
      expect((scene.nodes[panel.parentId!] as { children: readonly string[] }).children).toContain(panel.id);
    }
  });

  it('nhà một tầng cũng có tấm nan; ô sát góc chỉ có bên đủ chỗ; ô hẹp hay phong cách thường thì không', () => {
    const one = graphOf([LEVELS[0]]);
    const count = (graph: SpatialGraph, used = style) => nodesOf(toPascalScene(graph, { style: used }).scene, 'fence', 'DRESS-panel-').length;
    const withWindow = (offset: number, width?: number) => ({ ...one, openings: [windowOf('D-OPEN0000011', 'W-WALL0000011', offset, width)] });
    expect(count(one)).toBe(2);
    expect(count(withWindow(200))).toBe(1);
    expect(count(withWindow(2600, 800))).toBe(0);
    expect(count(one, BASE)).toBe(0);
    const door = (widthMm: number) => ({ ...one, openings: [{ ...windowOf('D-OPEN0000011', 'W-WALL0000011', 2600, widthMm), kind: 'door', swing: 'sliding', sillHeightMm: 0 } as unknown as Opening] });
    expect([count(door(2400)), count(door(1200))]).toEqual([2, 0]);
  });

  it('cửa lùa rộng ở tường ngoài: khung nhôm thì cánh kính, khung gỗ hay cửa hẹp thì gỗ', () => {
    const doorOf = (widthMm: number): Opening =>
      ({ ...meta, id: 'D-OPEN0000013', wallId: 'W-WALL0000013', kind: 'door', offsetMm: 1000, widthMm, heightMm: 2400, sillHeightMm: 0, swing: 'sliding' }) as unknown as Opening;
    const panel = (widthMm: number, frame: 'dark' | 'wood') => {
      const graph = { ...graphOf([LEVELS[0]]), openings: [doorOf(widthMm)] };
      const { scene: built } = toPascalScene(graph, { style: styleWithDocumentLook(BASE, { ...LOOK, frame }) });
      return (nodesOf<PascalNode & { slots: Record<string, string> }>(built, 'door')[0])?.slots['panel'];
    };
    expect(panel(2400, 'dark')).toBe('scene:mat_appfront_glass');
    expect(panel(1200, 'dark')).toBe('scene:mat_document_wood');
    expect(panel(2400, 'wood')).toBe('scene:mat_document_wood');
  });

  it('hai cửa sổ kề nhau chia đôi khoảng giữa, tấm nan không chồng nhau', () => {
    const graph = { ...graphOf([LEVELS[0]]), openings: [windowOf('D-OPEN0000011', 'W-WALL0000011', 1000, 1200), windowOf('D-OPEN0000012', 'W-WALL0000011', 3400, 1200)] };
    const spans = nodesOf<PascalFenceNode>(toPascalScene(graph, { style }).scene, 'fence', 'DRESS-panel-')
      .map((panel) => [panel.start[0], panel.end[0]] as const)
      .sort((a, b) => a[0] - b[0]);
    expect(spans).toHaveLength(4);
    spans.slice(1).forEach(([from], at) => expect(from).toBeGreaterThan(spans[at]![1]));
  });

  it('lượt về không sinh sửa ma: tường, ô cửa như lượt đi của chính cảnh ấy', () => {
    const graph = graphOf(LEVELS);
    const plain = toSpatialGraph(toPascalScene(graph, { style: BASE }).scene).graph;
    const dressed = toSpatialGraph(scene).graph;
    expect(dressed.walls).toEqual(plain.walls);
    expect(dressed.openings).toEqual(plain.openings);
  });
});

describe('mái theo hồ sơ (roofs.ts)', () => {
  const style = styleWithDocumentLook(BASE, LOOK);
  const roof = {
    id: 'RF-1', levelId: 'L-1', confidence: 1, source: 'ai', reviewed: false,
    nodes: [{ object: 'node', id: 'roof_x', type: 'roof', metadata: {} }, { object: 'node', id: 'rseg_A', type: 'roof-segment', roofType: 'hip', metadata: {} }],
  } as unknown as Roof;
  const saved = (nodes: readonly PascalNode[]) => {
    const scene = { nodes: Object.fromEntries(nodes.map((n) => [n.id, n])), rootNodeIds: [] } as unknown as PascalScene;
    const out = roofOf(scene, nodes[0] as PascalRoofNode, 'RF-1' as RoofId, 'L-1' as LevelId, { confidence: 1, source: 'ai', reviewed: false });
    if (typeof out === 'string') throw new Error(out);
    return out.nodes;
  };

  it('ngói mang màu hồ sơ + vân, không lưu thành màu người dùng sơn', () => {
    const nodes = roofNodesOf(roof, 'level_L-1', style) as readonly PascalNode[];
    expect(nodes[0]).toMatchObject({ topMaterial: { id: 'mat_document_roof', properties: { color: tintOf('#6b6a6f', 1.7) }, texture: { url: '/material/tint/roof_512.webp' } }, edgeMaterial: { id: 'mat_document_wall' }, wallMaterial: { id: 'mat_document_trim' } });
    expect(nodes[0]).not.toHaveProperty('topMaterialPreset');
    expect(saved(nodes)[0]).not.toHaveProperty('topMaterial');
    expect(saved(nodes)[0]).toEqual({ ...roof.nodes[0], id: 'roof_RF-1' });
  });

  it('hồ sơ không ghi màu tường: đầu hồi mang màu tường ngoài của phong cách, không lưu', () => {
    for (const own of [BASE, styleWithDocumentLook(BASE, NOTHING)]) {
      const nodes = roofNodesOf(roof, 'level_L-1', own) as readonly PascalNode[];
      expect(nodes[0]).toMatchObject({ edgeMaterial: { id: own.wall.exterior.replace('scene:', '') }, wallMaterialPreset: 'library:preset-softwhite' });
      expect(saved(nodes)[0]).toEqual({ ...roof.nodes[0], id: 'roof_RF-1' });
    }
  });

  it('người dùng sơn màu khác thì lưu', () => {
    const nodes = roofNodesOf(roof, 'level_L-1', style) as readonly PascalNode[];
    const painted = [{ ...nodes[0]!, topMaterial: { preset: 'brick' } } as unknown as PascalNode, nodes[1]!];
    expect(saved(painted)[0]).toMatchObject({ topMaterial: { preset: 'brick' } });
  });
});
