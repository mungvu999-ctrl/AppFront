import { describe, expect, it } from 'vitest';

import { FURNITURE_VARIANTS, isStructuralFurniture } from '@/domain/spatial/types';
import type { Furniture, FurnitureKind, FurnitureVariant, RoomUsage } from '@/domain/spatial/types';
import { degrees, millimetres } from '@/domain/units/types';

import { SCENE_STYLES, type SceneStyle } from '../sceneStyles';
import { modelFolderOf, roleOf } from '../sceneVariety';
import { VARIANT_MODEL } from '../furnitureCatalog';

type Item = Parameters<typeof modelFolderOf>[0];

const item = (
  id: string,
  kind: FurnitureKind,
  wMm: number,
  dMm: number,
  extra: { roomId?: string; variant?: FurnitureVariant; heightMm?: number } = {},
): Item => ({
  id: `F-${id}`,
  kind,
  boundingBox: { min: { x: millimetres(0), y: millimetres(0) }, max: { x: millimetres(wMm), y: millimetres(dMm) } },
  rotationDeg: degrees(0),
  ...(extra.roomId === undefined ? {} : { roomId: extra.roomId as NonNullable<Furniture['roomId']> }),
  ...(extra.variant === undefined ? {} : { variant: extra.variant }),
  ...(extra.heightMm === undefined ? {} : { heightMm: millimetres(extra.heightMm) }),
});

const AM_AP = SCENE_STYLES['am-ap'];
const withPrefer = (prefer: SceneStyle['prefer']): SceneStyle => ({ ...AM_AP, prefer });

describe('sceneVariety (J7)', () => {
  it('tất định: chạy hai lần, đảo thứ tự → cùng kết quả', () => {
    const items = [
      item('A1', 'other', 600, 600, { roomId: 'R-1' }),
      item('A2', 'other', 700, 800, { roomId: 'R-1' }),
      item('A3', 'other', 2000, 1500, { roomId: 'R-1', heightMm: 20 }),
      item('A4', 'chair', 450, 450, { roomId: 'R-2' }),
      item('A5', 'table', 1400, 700, { roomId: 'R-2' }),
    ];
    for (const style of Object.values(SCENE_STYLES)) {
      const once = new Map(items.map((f) => [f.id, modelFolderOf(f, style)]));
      const again = new Map([...items].reverse().map((f) => [f.id, modelFolderOf(f, style)]));
      expect(again).toEqual(once);
    }
  });

  it('cùng phòng + cùng vai trò → cùng mô hình', () => {
    const style = withPrefer({ diningChair: ['dining-chair', 'stool', 'office-chair'] });
    const chairs = ['C1', 'C2', 'C3', 'C4'].map((id) => item(id, 'chair', 500, 520, { roomId: 'R-9' }));
    expect(new Set(chairs.map((f) => modelFolderOf(f, style))).size).toBe(1);
  });

  it('ghế 0,45 × 0,45 trong phòng ngủ không thành sofa', () => {
    const chair = item('B1', 'chair', 450, 450, { roomId: 'R-bed' });
    expect(roleOf(chair)).toBe('diningChair');
    for (const style of Object.values(SCENE_STYLES)) expect(modelFolderOf(chair, style)).not.toBe('sofa');
  });

  it('máy giặt và buồng tắm đứng của YOLO dựng bằng mô hình máy giặt / buồng tắm sẵn có', () => {
    const washer = item('WM', 'washingMachine', 600, 600);
    const shower = item('SH', 'shower', 900, 900);
    expect(roleOf(washer)).toBe('washer');
    expect(roleOf(shower)).toBe('shower');
    expect(modelFolderOf(washer, withPrefer({}), 'bathroom')).toBe('washing-machine');
    expect(modelFolderOf(shower, withPrefer({}), 'bathroom')).toBe('shower-square');
  });

  it('variant table thấp hơn 0,5 m là bàn trà, cao thì vẫn bàn ăn', () => {
    const coffee = item('CT', 'table', 900, 900, { variant: 'table', heightMm: 420 });
    expect(roleOf(coffee, 'livingRoom')).toBe('coffeeTable');
    expect(modelFolderOf(coffee, AM_AP, 'livingRoom')).toBe('coffee-table');
    expect(modelFolderOf(item('DT', 'table', 1800, 900, { variant: 'table', heightMm: 750 }), AM_AP)).toBe('dining-table');
  });

  it('lọc fill ≥ 0,6: ưu tiên không vừa hộp thì bỏ', () => {
    // Thảm dài 3 × 0,8 m: thảm tròn 1,99 × 1,99 có fill ≈ 0,4 → không được chọn.
    const runner = item('R1', 'other', 3000, 800, { heightMm: 20 });
    expect(roleOf(runner)).toBe('rug');
    expect(modelFolderOf(runner, withPrefer({ rug: ['round-carpet'] }))).toBe('rectangular-carpet');
    // Thảm vuông 2 × 2: ưu tiên tròn vừa → chọn.
    expect(modelFolderOf(item('R2', 'other', 2000, 2000, { heightMm: 20 }), withPrefer({ roundRug: ['round-carpet'] }))).toBe(
      'round-carpet',
    );
  });

  it('bàn 900 × 600: bàn làm việc ở phòng ngủ/kho/khác/không rõ phòng, bàn ăn ở bếp/phòng khách', () => {
    const table = item('T1', 'table', 900, 600);
    for (const usage of [undefined, 'bedroom', 'utility', 'other'] as const) expect(roleOf(table, usage)).toBe('desk');
    for (const usage of ['kitchen', 'livingRoom'] as const) expect(roleOf(table, usage)).toBe('diningTable');
    expect(modelFolderOf(table, withPrefer({}), 'kitchen')).toBe('dining-table');
  });

  it('không ưu tiên: giữ mô hình mặc định nếu nó vừa', () => {
    expect(modelFolderOf(item('D1', 'chair', 450, 450), withPrefer({}))).toBe('dining-chair');
  });

  it("variant 'wc' → toilet; stair, column → null", () => {
    expect(modelFolderOf(item('W1', 'sanitaryFixture', 400, 700, { variant: 'wc' }), AM_AP)).toBe('toilet');
    expect(modelFolderOf(item('S1', 'stair', 1000, 3000), AM_AP)).toBeNull();
    expect(modelFolderOf(item('C1', 'column', 300, 300), AM_AP)).toBeNull();
  });

  it('variant: phong cách chỉ đổi khi mô hình cùng vai trò có chi phí cỡ trong 10 % mẫu vừa nhất (C3)', () => {
    // Chi phí |ln(L/Lm)| + |ln(S/Sm)| so cỡ, không chỉ dáng: hộp 0,7 × 0,8 không còn nhận cây nhỏ 0,4 × 0,38.
    const plant = item('P1', 'other', 700, 800, { variant: 'plant' });
    expect(modelFolderOf(plant, withPrefer({}))).toBe('indoor-plant');
    expect(modelFolderOf(plant, withPrefer({ plant: ['small-indoor-plant'] }))).toBe('indoor-plant');
    // Hộp 0,4 × 0,4: cây nhỏ vừa nhất → phong cách được chọn nó; không ưu tiên thì giữ mô hình của variant.
    const small = item('P2', 'other', 400, 400, { variant: 'plant' });
    expect(modelFolderOf(small, withPrefer({ plant: ['small-indoor-plant'] }))).toBe('small-indoor-plant');
    expect(modelFolderOf(small, withPrefer({}))).toBe('indoor-plant');
  });

  // Kỳ vọng chép từ `furnitureModelOf` (toPascal.ts @31c7c66f, đang được U09 sửa nên không
  // import): chỉ `null` khi loại 'stair'/'column' và không có mô hình variant.
  const todayHasModel = (f: Item): boolean => (f.variant !== undefined && VARIANT_MODEL[f.variant] != null) || !isStructuralFurniture(f);

  it('không bao giờ null ở chỗ furnitureModelOf hôm nay có mô hình', () => {
    // Hộp điển hình cho từng loại; mọi variant (kể cả sconce/bench/vase không có mô hình).
    const typical: Readonly<Record<FurnitureKind, readonly (readonly [number, number, number?])[]>> = {
      bed: [[900, 2000], [1600, 2000]],
      wardrobe: [[600, 1200], [350, 900], [500, 1000, 800]],
      chair: [[450, 450], [800, 800], [900, 2100]],
      table: [[450, 450], [1200, 600, 400], [800, 1400], [1000, 2000]],
      kitchenCabinet: [[650, 700], [600, 2400]],
      sanitaryFixture: [[400, 700], [750, 1700], [900, 900], [500, 600]],
      washingMachine: [[600, 600]],
      shower: [[900, 900], [800, 1200]],
      other: [[2000, 1500, 20], [2000, 2000, 20], [900, 2100], [400, 400], [800, 900]],
      stair: [[1000, 3000]],
      column: [[300, 300]],
    };
    const usages: readonly (RoomUsage | undefined)[] = ['livingRoom', 'bedroom', 'kitchen', 'bathroom', undefined];
    const cases: Item[] = [];
    for (const [kind, boxes] of Object.entries(typical) as [FurnitureKind, (typeof typical)[FurnitureKind]][]) {
      for (const [w, d, h] of boxes) cases.push(item(`${kind}${w}x${d}`, kind, w, d, h === undefined ? {} : { heightMm: h }));
    }
    for (const variant of FURNITURE_VARIANTS) cases.push(item(`v-${variant}`, 'other', 600, 600, { variant }));
    for (const usage of usages) {
      for (const f of cases) {
        if (!todayHasModel(f)) continue;
        for (const style of Object.values(SCENE_STYLES)) {
          expect(modelFolderOf(f, style, usage), `${style.id} ${usage ?? '-'} ${f.id}`).not.toBeNull();
        }
      }
    }
  });

  it('món `other` dò được không bao giờ là cây; bếp: tủ lạnh/bếp nấu, chậu rửa thành dãy tủ có chậu', () => {
    const styles = Object.values(SCENE_STYLES);
    const plants = new Set(['indoor-plant', 'small-indoor-plant', 'bush']);
    // open-plan-20261101: tủ lạnh 559 × 692 và 585 × 829, bếp nấu 733 × 636 (cùng cỡ tủ lạnh), món nhỏ 400 × 400.
    for (const style of styles) {
      // C2: tủ lạnh chỉ khi variant nói — món `other` lớn không nhãn là hộp tủ.
      expect(modelFolderOf(item('K1', 'other', 559, 692, { roomId: 'R-k' }), style, 'kitchen')).toBe('dresser');
      expect(modelFolderOf(item('K2', 'other', 585, 829, { roomId: 'R-k', variant: 'fridge' }), style, 'kitchen')).toBe('fridge');
      expect(modelFolderOf(item('K3', 'other', 400, 400, { roomId: 'R-k' }), style, 'kitchen')).toBe('stove');
      expect(modelFolderOf(item('S1', 'sanitaryFixture', 820, 535, { roomId: 'R-k' }), style, 'kitchen')).toBe('kitchen');
      for (const usage of [undefined, 'bedroom', 'livingRoom', 'bathroom'] as const) {
        for (const [w, d] of [[400, 400], [700, 800], [1200, 600]] as const) {
          expect(plants.has(modelFolderOf(item(`O${w}`, 'other', w, d), style, usage) ?? '')).toBe(false);
        }
      }
      // Cây của đồ bày biện vẫn là cây.
      expect(plants.has(modelFolderOf(item('P', 'other', 600, 600, { variant: 'plant' }), style, 'kitchen') ?? '')).toBe(true);
      expect(modelFolderOf(item('P2', 'other', 1200, 400, { variant: 'planter' }), style, 'kitchen')).toBe('bush');
    }
    expect(roleOf(item('O1', 'other', 700, 800), 'bedroom')).toBe('cabinet');
    expect(modelFolderOf(item('O1', 'other', 700, 800), AM_AP, 'bedroom')).toBe('dresser');
    expect(roleOf(item('S2', 'sanitaryFixture', 500, 600), 'bathroom')).toBe('basin');
  });

  it('C1: đèn tường/bình hoa/bồn cây/tre/ghế băng có mô hình riêng, không đoán theo hộp', () => {
    expect(modelFolderOf(item('V1', 'other', 300, 200, { variant: 'sconce' }), AM_AP, 'bedroom')).toBe('wall-sconce');
    expect(modelFolderOf(item('V2', 'other', 300, 300, { variant: 'vase' }), AM_AP, 'livingRoom')).toBe('ceramic-vase');
    expect(modelFolderOf(item('V4', 'other', 1200, 400, { variant: 'planter' }), AM_AP, 'livingRoom')).toBe('bush');
    expect(['indoor-plant', 'small-indoor-plant']).toContain(
      modelFolderOf(item('V5', 'other', 500, 500, { variant: 'bamboo' }), AM_AP, 'livingRoom'),
    );
    expect(modelFolderOf(item('V3', 'other', 400, 1200, { variant: 'bench' }), withPrefer({}), 'bedroom')).toBe('ottoman');
    expect(modelFolderOf(item('V6', 'chair', 900, 2100, { variant: 'bench' }), AM_AP, 'livingRoom')).toBe('ottoman');
  });

  it('bàn trà và món `other` dài chỉ thành sofa ở phòng khách; ghế dài là sofa ở mọi phòng (C2)', () => {
    const long = item('L1', 'chair', 900, 2100, { roomId: 'R-1' });
    const low = item('L2', 'table', 1200, 600, { roomId: 'R-1', heightMm: 400 });
    const longOther = item('L3', 'other', 900, 2100, { roomId: 'R-1' });
    expect(modelFolderOf(long, AM_AP, 'livingRoom')).toBe('sofa');
    expect(modelFolderOf(low, AM_AP, 'livingRoom')).toBe('coffee-table');
    expect(modelFolderOf(longOther, AM_AP, 'livingRoom')).toBe('sofa');
    for (const usage of ['bedroom', 'kitchen', undefined] as const) {
      expect(roleOf(long, usage)).toBe('sofa');
      for (const style of Object.values(SCENE_STYLES)) {
        expect(modelFolderOf(longOther, style, usage)).not.toBe('sofa');
        expect(modelFolderOf(low, style, usage)).not.toBe('coffee-table');
      }
    }
  });

  it('tủ bếp không bao giờ là khối hộp trơn kitchen-counter: dãy ngắn = tủ có tay nắm, dãy dài = bếp có chậu', () => {
    const short = item('K1', 'kitchenCabinet', 1200, 600, { roomId: 'R-K' });
    const long = item('K2', 'kitchenCabinet', 2400, 600, { roomId: 'R-K' });
    for (const style of Object.values(SCENE_STYLES)) {
      for (const usage of ['kitchen', 'utility', undefined] as const) {
        expect(modelFolderOf(short, style, usage)).toBe('kitchen-cabinet');
        expect(modelFolderOf(long, style, usage)).toBe('kitchen');
      }
    }
    expect(modelFolderOf(item('K3', 'other', 600, 600, { variant: 'sink' }), AM_AP, 'kitchen')).toBe('kitchen');
    expect(modelFolderOf(item('K4', 'other', 600, 1200, { variant: 'baseRun' }), AM_AP, 'kitchen')).toBe('kitchen-cabinet');
  });
  it('C2(a) — variant quyết vai trò, không xét phòng', () => {
    for (const usage of ['livingRoom', 'bedroom', 'kitchen', undefined] as const) {
      expect(roleOf(item('V1', 'chair', 500, 500, { variant: 'sofa' }), usage)).toBe('sofa');
      expect(roleOf(item('V2', 'chair', 900, 2100, { variant: 'bench' }), usage)).toBe('bench');
      expect(roleOf(item('V3', 'chair', 900, 2100, { variant: 'armchair' }), usage)).toBe('armchair');
    }
  });

  it('C2(a) — ghế dài > 1,5 m không variant: cạnh ngắn ≥ 0,6 m là sofa, < 0,6 m là ghế băng, ở mọi phòng', () => {
    for (const usage of ['livingRoom', 'bedroom', 'kitchen', 'other', undefined] as const) {
      expect(roleOf(item('C1', 'chair', 600, 1600), usage)).toBe('sofa');
      expect(roleOf(item('C2', 'chair', 590, 1600), usage)).toBe('bench');
      expect(roleOf(item('C3', 'chair', 450, 450), usage)).toBe('diningChair');
    }
  });

  it('C2(b) — phong cách chỉ đổi kiểu trong cùng loại: ghế ăn không thành ghế đẩu/ghế xoay, bàn làm việc không thành bàn ăn', () => {
    const chair = item('D1', 'chair', 450, 450, { roomId: 'R-1' });
    const desk = item('D2', 'table', 600, 1200, { roomId: 'R-1' });
    for (const style of Object.values(SCENE_STYLES)) {
      expect(['stool', 'office-chair']).not.toContain(modelFolderOf(chair, style, 'kitchen'));
      expect(modelFolderOf(desk, style, 'bedroom')).not.toBe('dining-table');
    }
  });

  it('C2(c) — thiết bị vệ sinh theo cỡ: khu tắm, bồn tắm, bồn cầu, còn lại lavabo', () => {
    expect(roleOf(item('W1', 'shower', 800, 800), 'bathroom')).toBe('shower');
    expect(roleOf(item('W2', 'sanitaryFixture', 1000, 1000), 'bathroom')).toBe('shower');
    expect(roleOf(item('W3', 'sanitaryFixture', 700, 1400), 'bathroom')).toBe('bathtub');
    expect(roleOf(item('W4', 'sanitaryFixture', 460, 760), 'bathroom')).toBe('toilet');
    expect(roleOf(item('W5', 'sanitaryFixture', 510, 700), 'bathroom')).toBe('basin');
    expect(roleOf(item('W6', 'sanitaryFixture', 600, 1100), 'bathroom')).toBe('basin');
  });

  it('C2(d) — tủ lạnh chỉ từ variant, tủ đầu giường chỉ ở phòng ngủ, tủ áo nông vẫn là tủ', () => {
    expect(roleOf(item('F1', 'kitchenCabinet', 650, 700), 'kitchen')).toBe('counter');
    expect(roleOf(item('F2', 'kitchenCabinet', 650, 700, { variant: 'fridge' }), 'kitchen')).toBe('fridge');
    expect(roleOf(item('N1', 'table', 450, 450), 'bedroom')).toBe('nightstand');
    expect(roleOf(item('N2', 'table', 450, 450), 'livingRoom')).not.toBe('nightstand');
    expect(roleOf(item('B1', 'wardrobe', 350, 1200), 'bedroom')).not.toBe('bookshelf');
  });
});
