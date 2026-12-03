/**
 * Đồ nội thất dùng mô hình GLB thật (T14): chọn thư mục, khớp vào hộp bao, và — bắt
 * buộc — lượt về không đổi gì (node.scale [1,1,1], asset.id cũ, không sinh `model`).
 */

import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { SpatialGraphDocumentSchema } from '@/api/schemas/spatialGraph';
import type { Furniture, RoomUsage, SpatialGraph } from '@/domain/spatial/types';
import { millimetres } from '@/domain/units/types';

import { fixtureF1, fixtureF2 } from '../__fixtures__';
import { APPFRONT_MODELS, CATALOG_MODELS, VARIANT_MODEL, VENDOR_MODELS, modelSrcOf, setRealismModels } from '../furnitureCatalog';
import { toPascalId } from '../ids';
import { isGeneratedNodeId } from '../sceneDressing';
import { SCENE_STYLES, type SceneStyle } from '../sceneStyles';
import { toPascalScene } from '../toPascal';
import { toSpatialGraph } from '../toSpatial';
import type { PascalItemNode } from '../types';

const graphOf = (doc: unknown): SpatialGraph => SpatialGraphDocumentSchema.parse(doc).graph as SpatialGraph;

const itemsOf = (graph: SpatialGraph): PascalItemNode[] =>
  Object.values(toPascalScene(graph).scene.nodes).filter((n): n is PascalItemNode => n.type === 'item' && !isGeneratedNodeId(n.id));

const metresOfMm = (mm: number): number => mm / 1000;

const ROOT = resolve(__dirname, '../../../..');
const modelExists = (src: string): boolean =>
  existsSync(resolve(ROOT, 'public/pascal', `.${src}`)) ||
  existsSync(resolve(ROOT, 'vendor/pascal/assets', `.${src}`).replace(/model\.glb$/, '')) ||
  // Mẫu AppFront không có bản Pascal (mặt bếp hob-sf).
  existsSync(resolve(ROOT, 'assets/appfront-items', `.${src.slice('/items'.length)}`));

/** F2 với danh sách đồ thay bằng `furniture` (giữ tầng + phòng của F2). */
const withFurniture = (furniture: (base: Furniture) => Furniture[]): SpatialGraph => {
  const g = graphOf(fixtureF2().doc);
  return { ...g, furniture: furniture(g.furniture[0]!) };
};

describe('đồ nội thất → mô hình Pascal thật (T14)', () => {
  it('F1-ext: không món nào dùng asset://, mọi src có tệp, node.scale luôn [1,1,1]', () => {
    const items = itemsOf(graphOf(fixtureF1({ ext: true }).doc));
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item.asset.src, item.id).not.toMatch(/^asset:\/\//);
      expect(modelExists(item.asset.src), item.asset.src).toBe(true);
      expect(item.scale).toEqual([1, 1, 1]);
      expect(item.asset.id).toMatch(/^appfront-/);
    }
  });

  it('F1-ext: lượt về cả nhà không sinh `model`, hộp bao/tâm/góc giữ nguyên', () => {
    const graph = graphOf(fixtureF1({ ext: true }).doc);
    const back = new Map(toSpatialGraph(toPascalScene(graph).scene).graph.furniture.map((f) => [f.id, f]));
    for (const before of graph.furniture) {
      const after = back.get(before.id)!;
      expect(after, before.id).not.toHaveProperty('model');
      expect(after.boundingBox).toEqual(before.boundingBox);
      expect(after.centre).toEqual(before.centre);
      expect(after.rotationDeg).toBe(before.rotationDeg);
    }
  });

  it('giường 2000×600 xoay 90° có variant: lượt về giữ nguyên hộp bao/góc/loại/tâm, không sinh `model`', () => {
    const graph = withFurniture((base) => [
      {
        ...base,
        kind: 'bed',
        variant: 'bed',
        rotationDeg: 90 as Furniture['rotationDeg'],
        centre: { x: 2000, y: 2000 } as Furniture['centre'],
        boundingBox: { min: { x: 1000, y: 1700 }, max: { x: 3000, y: 2300 } } as Furniture['boundingBox'],
      },
    ]);
    const [item] = itemsOf(graph);
    expect(item!.asset.src).toBe('/items/double-bed/model.glb');
    expect(item!.asset.scale).toBeDefined();

    const back = toSpatialGraph(toPascalScene(graph).scene).graph.furniture[0]!;
    const before = graph.furniture[0]!;
    expect(back).not.toHaveProperty('model');
    expect(back.boundingBox).toEqual(before.boundingBox);
    expect(back.rotationDeg).toBe(before.rotationDeg);
    expect(back.kind).toBe(before.kind);
    expect(back.centre).toEqual(before.centre);
  });

  it('gương đặt ở y = 1,2 m, lưng áp mép sau hộp bao', () => {
    const graph = withFurniture((base) => [
      {
        ...base,
        kind: 'other',
        variant: 'mirror',
        boundingBox: { min: { x: 0, y: 0 }, max: { x: 600, y: 100 } } as Furniture['boundingBox'],
        centre: { x: 300, y: 50 } as Furniture['centre'],
      },
    ]);
    const [item] = itemsOf(graph);
    expect(item!.position[1]).toBeCloseTo(1.2);
    expect(item!.asset.src).toBe('/items/round-mirror/model.glb');
    expect(item!.asset.offset![2]).toBeLessThan(0);
  });

  it('F1-ext (có heightMm) và F1 thường (không): không món nào cao quá heightMm / trần tầng / 2,2 m với cây', () => {
    for (const ext of [true, false]) {
      const graph = graphOf(fixtureF1({ ext }).doc);
      const levelH = metresOfMm(graph.levels[0]!.heightMm);
      const byId = new Map(itemsOf(graph).map((n) => [n.id, n]));
      for (const f of graph.furniture) {
        const item = byId.get(toPascalId('item', f.id))!;
        const folder = /^\/items\/([^/]+)\//.exec(item.asset.src)?.[1];
        if (folder === undefined) continue; // thang: chỗ giữ chỗ
        const cat = CATALOG_MODELS[folder]!;
        // Cao thật = cao GLB gốc × asset.scale; GLB gốc = dimensions ÷ scale riêng của catalog.
        const rendered = (cat.dimensions[1] * item.asset.scale![1]) / (cat.scale?.[1] ?? 1);
        const limit =
          // hob-sf: heightMm (20 mm) là bề dày tấm trên bản vẽ, mẫu giữ cao thật (OWN_HEIGHT_FOLDERS).
          f.heightMm === undefined || folder === 'hob-sf'
            ? folder === 'palm' || folder === 'fir-tree' ? 2.2 : levelH
            : metresOfMm(f.heightMm);
        const why = `${ext ? 'ext' : 'plain'} ${f.id} ${folder} rendered=${rendered.toFixed(2)} limit=${limit}`;
        expect(rendered, why).toBeLessThanOrEqual(limit * 1.02);
        expect(item.asset.dimensions[1], why).toBeLessThanOrEqual(limit * 1.02);
      }
    }
  });

  it('tre 500×500×2000 → cây trong nhà (không còn cây thông), không cao quá heightMm', () => {
    const [item] = itemsOf(
      withFurniture((base) => [
        {
          ...base,
          kind: 'other',
          variant: 'bamboo',
          heightMm: millimetres(2000),
          boundingBox: { min: { x: 0, y: 0 }, max: { x: 500, y: 500 } } as Furniture['boundingBox'],
          centre: { x: 250, y: 250 } as Furniture['centre'],
        },
      ]),
    );
    const folder = /^\/items\/([^/]+)\//.exec(item!.asset.src)?.[1];
    expect(['indoor-plant', 'small-indoor-plant']).toContain(folder);
    expect(CATALOG_MODELS[folder!]!.dimensions[1] * item!.asset.scale![1]).toBeLessThanOrEqual(2.0001);
  });

  it('bụi cây (catalog scale 0,96): asset.scale nhân cả scale riêng của catalog', () => {
    const graph = withFurniture((base) => [
      {
        ...base,
        kind: 'other',
        variant: 'shrub',
        heightMm: millimetres(1000),
        boundingBox: { min: { x: 0, y: 0 }, max: { x: 3000, y: 1010 } } as Furniture['boundingBox'],
        centre: { x: 1500, y: 505 } as Furniture['centre'],
      },
    ]);
    const [item] = itemsOf(graph);
    expect(item!.asset.src).toBe('/items/bush/model.glb');
    // s = min(3/3, 1,01/1,01, 1/1,04) → GLB gốc nhân s × 0,96.
    expect(item!.asset.scale![1]).toBeCloseTo((1 / 1.04) * 0.96, 4);
  });

  it('tất định: F2 dựng hai lần, và với mảng đồ nội thất đảo ngược → cùng node (mọi phong cách)', () => {
    const g = graphOf(fixtureF2().doc);
    const reversed = { ...g, furniture: [...g.furniture].reverse() };
    // Thứ tự `children` theo thứ tự đồ thị — so tập hợp, còn lại so từng giá trị.
    const normalised = (graph: SpatialGraph, style: SceneStyle) =>
      Object.fromEntries(
        Object.entries(toPascalScene(graph, { style }).scene.nodes).map(([id, n]) => [
          id,
          'children' in n && Array.isArray(n.children) ? { ...n, children: [...n.children].sort() } : n,
        ]),
      );
    for (const style of Object.values(SCENE_STYLES)) {
      const first = normalised(g, style);
      expect(normalised(g, style)).toEqual(first);
      expect(normalised(reversed, style)).toEqual(first);
    }
  });

  it('máy giặt (kitchenCabinet/cabinet) ở phòng tắm/kỹ thuật → washing-machine; bếp giữ mô hình cũ', () => {
    const g = graphOf(fixtureF2().doc);
    const srcIn = (usage: RoomUsage): string => {
      const room = { ...g.rooms[0]!, usage };
      const [item] = itemsOf({
        ...g,
        rooms: [room],
        furniture: [
          {
            ...g.furniture[0]!,
            kind: 'kitchenCabinet',
            variant: 'cabinet',
            roomId: room.id,
            boundingBox: { min: { x: 0, y: 0 }, max: { x: 600, y: 600 } } as Furniture['boundingBox'],
            centre: { x: 300, y: 300 } as Furniture['centre'],
          },
        ],
      });
      return item!.asset.src;
    };
    expect(srcIn('bathroom')).toBe('/items/washing-machine/model.glb');
    expect(srcIn('utility')).toBe('/items/washing-machine/model.glb');
    expect(srcIn('kitchen')).toBe('/items/dresser/model.glb');
  });

  /** Một món ở gốc, hộp `w × d` mm, với `variant` / `heightMm` cho trước. */
  const oneItem = (
    variant: NonNullable<Furniture['variant']>,
    w: number,
    d: number,
    heightMm?: number,
    rotationDeg = 0,
  ): PascalItemNode =>
    itemsOf(
      withFurniture((base) => [
        {
          ...base,
          kind: 'other',
          variant,
          rotationDeg: rotationDeg as Furniture['rotationDeg'],
          ...(heightMm === undefined ? {} : { heightMm: millimetres(heightMm) }),
          boundingBox: { min: { x: 0, y: 0 }, max: { x: w, y: d } } as Furniture['boundingBox'],
          centre: { x: w / 2, y: d / 2 } as Furniture['centre'],
        },
      ]),
    )[0]!;
  /** Mặt bằng mô hình đã khớp (m): [rộng, sâu] = catalog × asset.scale ÷ scale riêng catalog. */
  const footprintOf = (item: PascalItemNode): readonly [number, number] => {
    const folder = /^\/items\/([^/]+)\//.exec(item.asset.src)![1]!;
    const cat = CATALOG_MODELS[folder]!;
    const k = cat.scale ?? [1, 1, 1];
    return [(cat.dimensions[0] * item.asset.scale![0]) / k[0], (cat.dimensions[2] * item.asset.scale![2]) / k[2]];
  };

  it('C1 khớp theo nhóm: thảm phủ đúng mặt bằng dù heightMm 10', () => {
    const rug = oneItem('rug', 3000, 2000, 10);
    expect(rug.asset.src).toMatch(/carpet/);
    const [w, d] = footprintOf(rug);
    expect(w).toBeCloseTo(3, 3);
    expect(d).toBeCloseTo(2, 3);
    expect(rug.scale).toEqual([1, 1, 1]);
  });

  it('C1 khớp theo nhóm: tủ áo 3 × 0,6 m phủ ≥ 90% mặt bằng, cao theo heightMm', () => {
    const wardrobe = oneItem('wardrobe', 3000, 600, 2200);
    expect(wardrobe.asset.src).toBe('/items/closet/model.glb');
    const [w, d] = footprintOf(wardrobe);
    expect((w * d) / (3 * 0.6)).toBeGreaterThanOrEqual(0.9);
    expect(CATALOG_MODELS.closet!.dimensions[1] * wardrobe.asset.scale![1]).toBeCloseTo(2.2, 3);
    expect(wardrobe.asset.dimensions[1]).toBeCloseTo(2.2, 3);
  });

  it('C3 khớp theo nhóm: dãy bếp rất dài kéo đủ chiều dài hộp (bỏ trần 1,8×), sâu ≤ 1,25 × mẫu và không vượt hộp', () => {
    const run = oneItem('baseRun', 5000, 600, 900);
    const [w, d] = footprintOf(run);
    expect(w).toBeCloseTo(5, 3);
    // FE-H: biên dưới 0,8 không được đẩy mặt bằng ra ngoài hộp (mẫu sâu 0,77 m vào hộp 0,6 m ra đúng 0,6 m).
    expect(d).toBeCloseTo(0.6, 3);
    const depthScale = run.asset.scale![2] / (CATALOG_MODELS['kitchen-cabinet']!.scale ?? [1, 1, 1])[2];
    expect(depthScale).toBeLessThanOrEqual(1.25 + 1e-9);
    expect(run.position[0]).toBeCloseTo(2.5); // tâm giữ đúng centre
  });

  it('FE-H: mẫu khác dáng hộp không phình quá hộp ở trục bị chặn (tủ đầu giường 0,38 m, chậu, kệ nông)', () => {
    for (const [variant, w, d] of [['nightstand', 380, 380], ['wardrobe', 2300, 360], ['basin', 450, 770], ['shelves', 390, 2070]] as const) {
      // Kệ sát tường được quay lưng vào tường (`orientDetected`): hộp riêng đổi cạnh, so theo khung thế giới.
      const item = oneItem(variant, w, d);
      const quarter = Math.round(Math.abs(item.rotation[1]) / (Math.PI / 2)) % 2 === 1;
      const [lw, ld] = footprintOf(item);
      const [fw, fd] = quarter ? [ld, lw] : [lw, ld];
      expect(fw).toBeLessThanOrEqual(w / 1000 + 1e-6);
      expect(fd).toBeLessThanOrEqual(d / 1000 + 1e-6);
    }
  });

  it('C3 tủ áo 3,0 × 0,6 m không heightMm: ra dài 3,0 m, cao ≥ 2,0 m', () => {
    const wardrobe = oneItem('wardrobe', 3000, 600);
    expect(wardrobe.asset.src).toBe('/items/closet/model.glb');
    const [w] = footprintOf(wardrobe);
    expect(w).toBeCloseTo(3, 3);
    expect(wardrobe.asset.dimensions[1]).toBeGreaterThanOrEqual(2);
  });

  it('C3 đồ cứng (giường): mỗi trục mặt bằng riêng, trong [0,8; 1,25] × trung bình nhân; cao theo heightMm', () => {
    const bed = oneItem('bed', 1800, 2100, 700);
    const [sx, sy, sz] = bed.asset.scale!;
    const [cw, ch, cd] = CATALOG_MODELS['double-bed']!.dimensions;
    expect(sx).toBeCloseTo(1.8 / cw, 6);
    expect(sz).toBeCloseTo(2.1 / cd, 6);
    expect(sy).toBeCloseTo(0.7 / ch, 6);
    expect(bed.asset.dimensions[1]).toBeCloseTo(0.7);
  });

  it('C3 bàn ăn hộp 1,37 × 0,78 m (cả hai hướng) không heightMm: cao thật của mẫu, không còn ~0,30 m', () => {
    for (const [w, d] of [[1370, 780], [780, 1370]] as const) {
      const table = oneItem('table', w, d);
      expect(table.asset.src).toBe('/items/dining-table/model.glb');
      const h = CATALOG_MODELS['dining-table']!.dimensions[1] * table.asset.scale![1];
      expect(h, `${w}x${d}`).toBeGreaterThanOrEqual(0.6);
      expect(table.asset.dimensions[1]).toBeCloseTo(h, 6);
    }
  });

  it('C3 ghế ăn không heightMm giữ cao trong 0,8–1,0 m', () => {
    for (const [w, d] of [[450, 500], [500, 550], [600, 600]] as const) {
      const chair = oneItem('chair', w, d);
      const folder = /^\/items\/([^/]+)\//.exec(chair.asset.src)![1]!;
      const h = CATALOG_MODELS[folder]!.dimensions[1] * chair.asset.scale![1];
      expect(h, `${w}x${d}`).toBeGreaterThanOrEqual(0.8);
      expect(h, `${w}x${d}`).toBeLessThanOrEqual(1.0);
    }
  });

  it('C3 hộp ngang × mẫu dọc và ngược lại ở 0/90/180/270: khớp theo trục riêng, không xoay hai lần', () => {
    // Giường: mẫu dọc (sâu > rộng); tủ áo: mẫu ngang. Hộp là khung riêng (K1) nên scale không đổi theo góc.
    for (const variant of ['bed', 'wardrobe'] as const) {
      for (const [w, d] of [[2100, 1600], [1600, 2100]] as const) {
        const at0 = oneItem(variant, w, d);
        const folder = /^\/items\/([^/]+)\//.exec(at0.asset.src)![1]!;
        for (const rot of [0, 90, 180, 270]) {
          const item = oneItem(variant, w, d, undefined, rot);
          const tag = `${variant} ${w}x${d} @${rot}`;
          expect(item.asset.scale, tag).toEqual(at0.asset.scale);
          expect(item.asset.rotation, tag).toEqual([...CATALOG_MODELS[folder]!.rotation]);
          expect(Math.abs(Math.sin(item.rotation[1] + (rot * Math.PI) / 180)), tag).toBeLessThan(1e-9);
          expect(Math.cos(item.rotation[1] + (rot * Math.PI) / 180), tag).toBeCloseTo(1, 9);
          const [fw, fd] = footprintOf(item);
          // Đồ cứng lệch dáng mẫu tối đa 1,25/0,8 quanh tỉ lệ chung; đồ dãy kéo đủ chiều dài.
          for (const r of [fw / (w / 1000), fd / (d / 1000)]) {
            expect(r, tag).toBeGreaterThanOrEqual(0.6);
            expect(r, tag).toBeLessThanOrEqual(1.4);
          }
        }
      }
    }
  });

  it('C1 đèn: đèn cây/bàn/trần/tường có interactive phát sáng bật sẵn; đồ khác không', () => {
    for (const variant of ['floorLamp', 'tableLamp', 'pendant', 'sconce'] as const) {
      const lamp = oneItem(variant, 500, 500);
      const interactive = lamp.asset.interactive as {
        controls: { kind: string; default?: unknown }[];
        effects: { kind: string }[];
      };
      expect(interactive, variant).toBeDefined();
      expect(interactive.effects.some((e) => e.kind === 'light'), variant).toBe(true);
      expect(interactive.controls.find((c) => c.kind === 'toggle')?.default, variant).toBe(true);
    }
    expect(oneItem('bed', 1800, 2100).asset.interactive).toBeUndefined();
  });

  it('F2 (không variant): đoán thư mục theo loại + phòng + hộp bao; thang thành node stair thật', () => {
    const expected: Record<string, string> = {
      // Bàn 900×600 của F2 nằm ở phòng khách → bàn ăn (desk chỉ ở phòng ngủ/kho/khác).
      table: '/items/dining-table/model.glb',
      // Ghế F2 hộp 900 × 600: FE-A bỏ office-chair khỏi vai ghế ăn (C2) nên giữ ghế ăn, chỉ co theo cỡ.
      chair: '/items/dining-chair/model.glb',
      bed: '/items/single-bed/model.glb',
      wardrobe: '/items/closet/model.glb',
      // FR1-F2: tủ bếp dưới có cửa + tay nắm, không còn khối hộp trơn kitchen-counter.
      kitchenCabinet: '/items/kitchen-cabinet/model.glb',
      // C2: thiết bị dài/ngắn ≥ 1,5 và dài ≤ 1 m là bồn cầu, còn lại lavabo — kiểm riêng bên dưới.
      sanitaryFixture: '/items/bathroom-sink/model.glb',
      // Món `other` dò được không bao giờ là cây (open-plan-20261101): hộp tủ trung tính.
      other: '/items/dresser/model.glb',
    };
    const items = itemsOf(graphOf(fixtureF2().doc));
    // 32 đồ nội thất, 4 cái là thang → node `stair` thật (U13, stair.test.ts), không còn item giữ chỗ.
    expect(items).toHaveLength(28);
    for (const item of items) {
      if (item.asset.category === 'sanitaryFixture' && item.asset.src === '/items/toilet/model.glb') continue;
      expect(item.asset.src, item.asset.category).toBe(expected[item.asset.category]);
    }
  });

  it('B1: cờ realism bật → sofa/ghế bành/ghế ăn F1 dùng mẫu Poly Haven có tệp; tắt (mặc định) → mẫu cũ', () => {
    const srcs = () => itemsOf(graphOf(fixtureF1({ ext: false }).doc)).map((i) => i.asset.src);
    const old = srcs();
    try {
      setRealismModels(true);
      const ph = srcs().filter((s) => s.includes('-ph/'));
      // Món `other` không variant của F1 nay là tủ, không còn cây (open-plan-20261101); cây -ph xem P1/2A.
      expect(new Set(ph)).toEqual(new Set(['/items/sofa-ph/model.glb', '/items/armchair-ph/model.glb', '/items/dining-chair-ph/model.glb', '/items/bedside-table-ph/model.glb']));
      for (const s of ph) expect(existsSync(resolve(ROOT, 'assets/appfront-items', `.${s.slice('/items'.length)}`)), s).toBe(true);
      expect(modelSrcOf('rectangular-carpet')).toBe('/items/rug-nf/model.glb');
      expect(existsSync(resolve(ROOT, 'assets/appfront-items/rug-nf/model.glb'))).toBe(true);
    } finally {
      setRealismModels(false);
    }
    expect(srcs()).toEqual(old);
    expect(old.some((s) => s.includes('-ph/'))).toBe(false);
  });

  it('cờ realism bật, mẫu không có khe: sơn cả món (khe a) lưu được và dựng lại đúng màu, không sơn thì không phát khe', () => {
    const paint = 'library:preset-tomato';
    try {
      setRealismModels(true);
      const graph = withFurniture((base) => [{ ...base, kind: 'wardrobe' }]);
      const scene = toPascalScene(graph).scene;
      const item = Object.values(scene.nodes).find((n): n is PascalItemNode => n.type === 'item' && !isGeneratedNodeId(n.id));
      if (item === undefined) throw new Error('thiếu món đồ');
      expect(item.asset.src).toBe('/items/wardrobe-sf/model.glb');
      expect(item.slots).toBeUndefined();

      const painted = { ...scene, nodes: { ...scene.nodes, [item.id]: { ...item, slots: { a: paint } } } };
      const saved = toSpatialGraph(painted, new Map(), new Set()).graph;
      expect(saved.furniture.find((f) => toPascalId('item', f.id) === item.id)?.slots).toEqual({ a: paint });

      const again = toPascalScene(saved).scene.nodes[item.id] as PascalItemNode;
      expect(again.slots).toEqual({ a: paint });
    } finally {
      setRealismModels(false);
    }
  });

  it('P1/2A: cờ realism bật → cây cao dùng plant-ph, chậu nhỏ dùng planter-ph, luống ban công (bush) dùng planter-long', () => {
    const before = CATALOG_MODELS['indoor-plant'];
    try {
      setRealismModels(true);
      expect(modelSrcOf('indoor-plant')).toBe('/items/plant-ph/model.glb');
      expect(CATALOG_MODELS['indoor-plant']?.dimensions).toEqual(APPFRONT_MODELS['plant-ph']?.dimensions);
      expect(modelSrcOf('small-indoor-plant')).toBe('/items/planter-ph/model.glb');
      expect(CATALOG_MODELS['small-indoor-plant']?.dimensions).toEqual(APPFRONT_MODELS['planter-ph']?.dimensions);
      expect(VARIANT_MODEL.planter).toEqual({ folder: 'bush' });
      expect(modelSrcOf('bush')).toBe('/items/planter-long/model.glb');
      expect(CATALOG_MODELS.bush?.dimensions).toEqual(APPFRONT_MODELS['planter-long']?.dimensions);
      // Đèn trần đổi tệp nhưng giữ gắn trần + khối interactive (nguồn sáng) của dòng Pascal.
      expect(CATALOG_MODELS['ceiling-lamp']?.attachTo).toBe('ceiling');
      expect(CATALOG_MODELS['ceiling-lamp']?.interactive).toBe(VENDOR_MODELS['ceiling-lamp']?.interactive);
      expect(CATALOG_MODELS.picture?.attachTo).toBe('wall-side');
      for (const f of ['plant-ph', 'planter-ph', 'planter-long']) {
        expect(existsSync(resolve(ROOT, 'assets/appfront-items', f, 'model.glb')), f).toBe(true);
      }
    } finally {
      setRealismModels(false);
    }
    expect(CATALOG_MODELS['indoor-plant']).toBe(before);
    expect(modelSrcOf('indoor-plant')).toBe('/items/indoor-plant/model.glb');
    expect(modelSrcOf('small-indoor-plant')).toBe('/items/small-indoor-plant/model.glb');
    expect(modelSrcOf('bush')).toBe('/items/bush/model.glb');
  });

  it('gói 4B + 5 + 6: cờ realism bật → tủ bếp / kệ TV dùng mẫu -gen, đồ Sketchfab dùng mẫu -sf; tắt → mẫu Pascal', () => {
    const swaps = {
      closet: 'wardrobe-sf',
      fridge: 'fridge-sf',
      toilet: 'toilet-sf',
      'bathroom-sink': 'vanity-sf',
      'dining-table': 'dining-table-sf',
      dresser: 'dresser-sf',
      television: 'tv-sf',
      'double-bed': 'bed-sf',
      'shower-square': 'shower-sf',
      hood: 'hood-sf',
      stove: 'stove-sf',
      'coffee-table': 'coffee-table-sf',
      'kitchen-counter': 'kitchen-counter-gen',
      'kitchen-cabinet': 'kitchen-cabinet-gen',
      kitchen: 'kitchen-sink-gen',
      'kitchen-shelf': 'kitchen-shelf-gen',
      'tv-stand': 'tv-stand-gen',
    };
    try {
      setRealismModels(true);
      for (const [pascal, gen] of Object.entries(swaps)) {
        expect(modelSrcOf(pascal)).toBe(`/items/${gen}/model.glb`);
        expect(CATALOG_MODELS[pascal]?.dimensions).toEqual(APPFRONT_MODELS[gen]?.dimensions);
        expect(CATALOG_MODELS[pascal]?.folder).toBe(pascal);
        expect(existsSync(resolve(ROOT, 'assets/appfront-items', gen, 'model.glb')), gen).toBe(true);
      }
      expect(CATALOG_MODELS['kitchen-shelf']?.attachTo).toBe('wall-side');
      expect(CATALOG_MODELS.hood?.attachTo).toBe('wall-side');
    } finally {
      setRealismModels(false);
    }
    for (const pascal of Object.keys(swaps)) expect(modelSrcOf(pascal)).toBe(`/items/${pascal}/model.glb`);
  });
});

