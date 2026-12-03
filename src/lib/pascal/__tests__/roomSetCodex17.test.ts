/**
 * Codex M17-1 (#2, #3, #4, #6, #7) — phương án cuối không trả mẫu cấm, mẫu dựng sẵn qua cùng kiểm va chạm/trần, vai trung
 * tính không ra mẫu giường, concept bị loại không góp màu, cỡ thật chọn mẫu nhỏ nhất trong dải hợp bộ.
 */
import { describe, expect, it } from 'vitest';

import type { Furniture } from '@/domain/spatial/types';
import { degrees, millimetres } from '@/domain/units/types';

import type { ModelQuality, PartMaterial, QualityPart } from '../libraryQuality';
import { FAIL_COST, REAL_GROW_M, roomSetOf, SHARE_BAND, type Dims, type SetContext, type SetMember, type SetZone } from '../roomSet';
import { SCENE_STYLES } from '../sceneStyles';
import { contextRolesOf, modelFolderOf, roleOf, roomSetReport, type LayerStyle } from '../sceneVariety';

type L = readonly [number, number, number];
const part = (kind: QualityPart['kind'], share: number, lab: L, material?: PartMaterial): QualityPart =>
  ({ kind, share, lab, ...(material === undefined ? {} : { material }), kindBy: 'm' }) as QualityPart;
const q = (role: string, parts: QualityPart[], extra: Record<string, unknown> = {}): ModelQuality =>
  ({
    role,
    useMm: [1000, 1000, 1000],
    front: { axis: '+z', check: 'ok' },
    parts,
    completeness: { v: 'full', by: 'm' },
    detail: { tris: 1, kb: 1, textures: 0, maxTex: 0, tier: 'light' },
    licence: 'CC0',
    source: 'test',
    ...extra,
  }) as unknown as ModelQuality;
const GREY: L = [60, 0, -2];
const Q: Record<string, ModelQuality> = {
  'sofa-qc': q('sofa', [part('upholstery', 1, GREY, 'fabric')], { issues: ['hole'] }),
  'sofa-broken': q('sofa', [part('upholstery', 1, GREY, 'fabric')], { texture: { v: 'broken', by: 'i' } }),
  'sofa-ok': q('sofa', [part('upholstery', 1, GREY, 'fabric')]),
  'sofa-big': q('sofa', [part('upholstery', 1, [86, 0, 4], 'fabric')]),
  'sofa-small': q('sofa', [part('upholstery', 1, [70, 0, 4], 'fabric')]),
  'sofa-small-off': q('sofa', [part('upholstery', 1, [40, 45, 40], 'fabric')]),
  'a-sofa-grey': q('sofa', [part('upholstery', 1, GREY, 'fabric')]),
  'b-sofa-cream': q('sofa', [part('upholstery', 0.71, [86, -1, 1], 'fabric'), part('upholstery', 0.29, [77, 2, 27], 'fabric')]),
  oak: q('diningTable', [part('top', 1, [77, 10, 33], 'wood')]),
  'tbl-grey': q('diningTable', [part('top', 1, GREY, 'fabric')]),
  'a-arm-grey': q('armchair', [part('upholstery', 1, GREY, 'fabric')]),
  'b-arm-tan': q('armchair', [part('upholstery', 1, [77, 10, 33], 'fabric')]),
};
const DIMS: Record<string, Dims> = {
  'sofa-qc': [2.0, 0.85, 0.9],
  'sofa-broken': [2.0, 0.85, 0.9],
  'sofa-ok': [2.0, 0.85, 0.9],
  'sofa-old': [1.5, 0.85, 0.85],
  sofa: [2.0, 0.8, 0.85],
  'sofa-tall': [2.0, 0.95, 0.85],
  'sofa-big': [2.4, 0.85, 1.0],
  'sofa-small': [1.5, 0.85, 0.8],
  'sofa-small-off': [1.4, 0.85, 0.8],
  'a-sofa-grey': [2.0, 0.85, 0.9],
  'b-sofa-cream': [2.0, 0.85, 0.9],
  oak: [0.8, 0.75, 0.8],
  'tbl-grey': [0.8, 0.75, 0.8],
  'a-arm-grey': [0.8, 0.85, 0.8],
  'b-arm-tan': [0.8, 0.85, 0.8],
};
const ctx: SetContext = { tierOf: () => 0, tiers: 5, dimsOf: (id) => DIMS[id], palette: {}, qualityOf: (id) => Q[id] };
const mem = (id: string, role: string, pool: string[], extra: Partial<SetMember> = {}): SetMember => ({
  id,
  role,
  short: 3,
  long: 3,
  current: pool[0] ?? null,
  pool,
  fixed: false,
  ...extra,
});
const BOX = { cx: 0, cy: 0, w: 2, d: 0.85, rot: 0 };
/** Toàn phòng bị chặn: không cỡ thật nào đặt được → đi tới luật cũ / mẫu dựng sẵn. */
const ALL: SetZone = { cx: 0, cy: 0, w: 9, d: 9, rotationDeg: 0 };
/**
 * Điều phối M17-4: mẫu khớp TRONG hộp chỉ va chạm khi chồng THÊM quá phần chính hộp đã chồng — `ALL` chồng cả hộp nên mẫu
 * trong hộp không còn va chạm. Hộp hẹp 1,6 m kẹp giữa hai vùng chặn sát mép (hộp chồng 0): mẫu hiển thị rộng 2,0 m
 * (`WIDE`) chồng thêm → va chạm; cỡ thật sofa 2,0 m cũng chồng và vượt hộp 0,4 m ≤ REAL_GROW_M (cỡ thật vẫn được dựng).
 */
const NARROW = { ...BOX, w: 1.6 };
// F5-2: vùng chặn là ĐỒ ĐẠC (có `kind`) — `forced` được chồng đồ nội thất; vùng không `kind` = tường/cửa, forced không được chồng.
const FLANK: SetZone[] = [
  { cx: 2.8, cy: 0, w: 4, d: 9, rotationDeg: 0, kind: 'cabinet' },
  { cx: -2.8, cy: 0, w: 4, d: 9, rotationDeg: 0, kind: 'cabinet' },
];
/** Cỡ hiển thị rộng 2,0 m (rộng hơn hộp NARROW), sâu/cao theo catalog. */
const WIDE = (f: string): Dims | undefined => {
  const d = DIMS[f];
  return d === undefined ? undefined : [Math.max(d[0], 2.0), d[1], d[2]];
};

describe('#2 — phương án cuối không bao giờ trả mẫu cấm', () => {
  it('luật cũ có lỗi QC, không mẫu dựng sẵn → null, sổ ghi lý do (không trả mẫu QC)', () => {
    const m = mem('s', 'sofa', [], { current: 'sofa-qc', box: BOX, shownOf: (f) => DIMS[f] });
    const d = roomSetOf('r', [m], new Map(), ctx, [ALL]).get('s');
    expect(d?.to).toBeNull();
    expect(d?.why).toMatch(/bị cấm \(có lỗi QC\)/);
  });

  it('luật cũ vân vỡ → mẫu dựng sẵn khi nó đặt được, không thì null', () => {
    const m = mem('s', 'sofa', [], { current: 'sofa-broken', stock: 'sofa', box: NARROW, shownOf: WIDE });
    expect(roomSetOf('r', [m], new Map(), ctx).get('s')?.to).toBe('sofa');
    const d = roomSetOf('r', [m], new Map(), ctx, FLANK).get('s');
    expect(d?.to).toBeNull();
    expect(d?.why).toMatch(/vân vỡ/);
  });

  it('luật cũ chạm trần (kể độ nâng) bị che bởi lý do hình dáng vẫn bị cấm', () => {
    // Hiện vượt hộp (lý do đầu của hardRejectOf) nhưng cao 0,85 + nâng 0,2 > trần 1,3 − 0,3.
    const m = mem('s', 'sofa', [], { current: 'sofa-ok', box: { ...BOX, w: 1.5 }, ceilingM: 1.3, liftM: 0.2, shownOf: (f) => DIMS[f] });
    const d = roomSetOf('r', [m], new Map(), ctx, [ALL]).get('s');
    expect(d?.to).toBeNull();
    expect(d?.why).toMatch(/chạm gần trần/);
  });

  it('luật cũ ngoài công năng (sofa hiện rộng 1,0 m) → null, sổ ghi ngoài công năng', () => {
    const m = mem('s', 'sofa', [], { current: 'sofa-ok', box: BOX, shownOf: () => [1.0, 0.85, 0.85] });
    const d = roomSetOf('r', [m], new Map(), ctx, [ALL]).get('s');
    expect(d?.to).toBeNull();
    expect(d?.why).toMatch(/ngoài công năng/);
  });
});

describe('#4 — mẫu dựng sẵn qua cùng kiểm va chạm và hở trần', () => {
  // Luật cũ 1,5 m (thiếu dữ liệu chất lượng → thử mẫu dựng sẵn) khớp hộp 1,5 m; vật cản x ∈ [0,8; 1,5] ngoài hộp. Mẫu dựng
  // sẵn hiển thị 2 m vượt hộp, chồng vật cản THÊM so với hộp (điều phối M17-4: hộp 2 m chồng sẵn → mẫu 2 m không còn trượt).
  const post: SetZone = { cx: 1.15, cy: 0, w: 0.7, d: 2, rotationDeg: 0 };
  const base = mem('s', 'sofa', [], { current: 'sofa-old', stock: 'sofa', box: { ...BOX, w: 1.5 }, shownOf: (f) => DIMS[f] });

  it('tiền đề: không vật cản → mẫu dựng sẵn', () => {
    expect(roomSetOf('r', [base], new Map(), ctx).get('s')?.to).toBe('sofa');
  });

  it('mẫu dựng sẵn rộng 2 m chồng vật cản → không nhận, giữ luật cũ hẹp không chồng', () => {
    const d = roomSetOf('r', [base], new Map(), ctx, [post]).get('s');
    expect(d?.to).toBe('sofa-old');
  });

  it('mẫu dựng sẵn chạm trần → không nhận', () => {
    // Trần 1,2 − 0,3 = 0,9 m: luật cũ cao 0,85 qua, mẫu dựng sẵn cao 0,95 không.
    const m = { ...base, stock: 'sofa-tall', ceilingM: 1.2 };
    expect(roomSetOf('r', [m], new Map(), ctx).get('s')?.to).toBe('sofa-old');
  });
});

describe('#6 — concept bị loại không góp màu; `to: null` đã quyết không hồi sinh concept', () => {
  // Bàn ăn không có ứng viên; concept mặt xám (cùng màu sofa xám) đặt trong hộp chồng vật cản → concept trượt "va chạm".
  const tableBox = { cx: 5, cy: 5, w: 0.8, d: 0.8, rot: 0 };
  const block: SetZone = { cx: 5, cy: 5, w: 1, d: 1, rotationDeg: 0 };
  const table = (concept: boolean): SetMember =>
    mem('table', 'diningTable', [], { current: null, box: tableBox, ...(concept ? { concept: { folder: 'tbl-grey' } } : {}) });
  const sofa = mem('sofa', 'sofa', ['a-sofa-grey', 'b-sofa-cream']);
  const arm = mem('arm', 'armchair', ['a-arm-grey', 'b-arm-tan']);

  it('tiền đề: concept bàn được nhận → đổi chi phí sofa', () => {
    const accepted = roomSetOf('r', [sofa, table(true)], new Map(), ctx);
    const none = roomSetOf('r', [sofa, table(false)], new Map(), ctx);
    expect(accepted.get('table')?.cause).toBe('concept');
    expect(accepted.get('sofa')?.top).not.toEqual(none.get('sofa')?.top);
  });

  it('concept bàn trượt va chạm → sofa (chốt trước bàn) như khi không có concept', () => {
    const rejected = roomSetOf('r', [sofa, table(true)], new Map(), ctx, [block]);
    const none = roomSetOf('r', [sofa, table(false)], new Map(), ctx, [block]);
    expect(rejected.get('table')?.cause).not.toBe('concept');
    expect(rejected.get('sofa')).toMatchObject({ to: none.get('sofa')?.to, top: none.get('sofa')?.top });
  });

  it('bàn đã quyết `to: null` → ghế bành (chốt sau bàn) không thấy concept của bàn', () => {
    const rejected = roomSetOf('r', [sofa, table(true), arm], new Map(), ctx, [block]);
    const none = roomSetOf('r', [sofa, table(false), arm], new Map(), ctx, [block]);
    expect(rejected.get('table')?.to).toBeNull();
    expect(rejected.get('arm')).toMatchObject({ to: none.get('arm')?.to, top: none.get('arm')?.top });
  });
});

describe(`#7 — cỡ thật: dải SHARE_BAND (${SHARE_BAND}) quanh chi phí tốt nhất, rồi mẫu NHỎ NHẤT`, () => {
  // Điều phối M17-4: hộp 2,0 × 0,6 m (sofa-big 2,4 × 1,0 vượt đúng REAL_GROW_M) — hộp 0,5 m giờ quá nhỏ cho cỡ thật.
  const box = { cx: 0, cy: 0, w: 2.0, d: 0.6, rot: 0 };
  const shown = (): Dims => [0.5, 0.85, 0.5];
  const run = (pool: string[]) => roomSetOf('r', [mem('s', 'sofa', pool, { current: null, box, shownOf: shown })], new Map(), ctx).get('s');
  const ref = mem('wall', 'sofa', [], { current: 'b-sofa-cream', fixed: true });
  const runSet = (pool: string[]) =>
    roomSetOf('r', [ref, mem('s', 'sofa', pool, { current: null, box: { ...box, cx: 3 }, shownOf: shown })], new Map(), ctx).get('s');

  it('mẫu to hợp bộ hơn chút không thắng mẫu nhỏ trong dải', () => {
    const d = runSet(['sofa-big', 'sofa-small']);
    const big = runSet(['sofa-big']);
    const small = runSet(['sofa-small']);
    // Tiền đề: mẫu to rẻ hơn, chênh trong dải.
    expect(big?.to).toBe('sofa-big');
    expect(small?.to).toBe('sofa-small');
    expect(d).toMatchObject({ to: 'sofa-small', uniform: 'real', cause: 'fallback' });
    expect(run(['sofa-big', 'sofa-small'])?.to).toBe('sofa-small');
  });

  it('mẫu nhỏ lạc tông ngoài dải không thắng', () => {
    const d = runSet(['sofa-big', 'sofa-small-off']);
    expect(d?.to).toBe('sofa-big');
    expect(FAIL_COST).toBeGreaterThan(SHARE_BAND);
  });
});

describe('#3 — vai trung tính không ra mẫu giường (mọi đường mẫu theo vai hiệu lực)', () => {
  const bed: Furniture = {
    id: 'F-x',
    levelId: 'L-1',
    roomId: 'R-x',
    kind: 'bed',
    variant: 'bed',
    centre: { x: millimetres(400), y: millimetres(400) },
    boundingBox: { min: { x: millimetres(0), y: millimetres(0) }, max: { x: millimetres(800), y: millimetres(800) } },
    rotationDeg: degrees(0),
    confidence: 0.8,
    source: 'ai',
    reviewed: false,
  } as Furniture;
  const BEDS = ['double-bed', 'single-bed'];

  it('giường AI 0,8 × 0,8 m variant giường trong phòng khách: vai bench, luật cũ không ra double-bed', () => {
    expect(roleOf(bed, 'livingRoom')).toBe('bench');
    const off: LayerStyle = { ...SCENE_STYLES['am-ap'], roomSet: false };
    expect(BEDS).not.toContain(modelFolderOf(bed, off, 'livingRoom'));
  });

  it('bộ chọn bật: sổ ghi bench, mẫu dựng (kể `from` luật cũ) không phải giường', () => {
    const on: LayerStyle = { ...SCENE_STYLES['am-ap'], roomSet: true };
    contextRolesOf([bed], () => 'livingRoom');
    const got = modelFolderOf(bed, on, 'livingRoom');
    const entry = roomSetReport()['R-x']?.items.find((d) => d.id === bed.id);
    expect(entry?.role).toBe('bench');
    expect(BEDS).not.toContain(got);
    expect(BEDS).not.toContain(entry?.from);
  });
});

describe('Codex M17-2 #1, #2 — luật cũ / mẫu dựng sẵn ở phương án cuối', () => {
  it('#1: luật cũ chồng vùng chặn → null, sổ ghi va chạm (không vùng chặn → giữ luật cũ)', () => {
    const m = mem('s', 'sofa', [], { current: 'sofa-old', box: NARROW, shownOf: WIDE });
    expect(roomSetOf('r', [m], new Map(), ctx).get('s')?.to).toBe('sofa-old');
    const d = roomSetOf('r', [m], new Map(), ctx, FLANK).get('s');
    expect(d?.to).toBeNull();
    expect(d?.why).toMatch(/bị cấm \(va chạm\)/);
  });

  it('điều phối M17-4: hộp AI tự chồng vùng chặn 0,1 m², luật cũ trong hộp không chồng thêm → giữ luật cũ (không forced, không null)', () => {
    // Hộp 2 × 1 m (x ∈ [−1; 1]); vùng chặn x ∈ [0,9; 1,1] → hộp chồng 0,1 × 1 = 0,1 m². Luật cũ sofa-ok 2 × 0,9 m chồng
    // 0,09 m² ≤ phần của hộp. Kiểm tuyệt đối (trước M17-4) → "va chạm" → mẫu dựng sẵn cỡ thật forced.
    const wall: SetZone = { cx: 1, cy: 0, w: 0.2, d: 2, rotationDeg: 0 };
    const m = mem('s', 'sofa', [], { current: 'sofa-ok', stock: 'sofa', box: { ...BOX, d: 1 }, shownOf: (f) => DIMS[f] });
    const d = roomSetOf('r', [m], new Map(), ctx, [wall]).get('s');
    expect(d?.to).toBe('sofa-ok');
    expect(d?.forced).toBeUndefined();
    expect(d?.uniform).not.toBe('real');
  });

  it('#1: cỡ người dùng xác nhận — hộp đã chồng vùng chặn, luật cũ trong hộp không chồng thêm → giữ luật cũ', () => {
    const m = mem('s', 'sofa', [], { current: 'sofa-old', box: BOX, sizeFrom: 'user', shownOf: (f) => DIMS[f] });
    expect(roomSetOf('r', [m], new Map(), ctx, [ALL]).get('s')?.to).toBe('sofa-old');
  });

  it('#1: luật cũ chồng vùng chặn nhưng mẫu dựng sẵn hẹp không chồng → mẫu dựng sẵn', () => {
    // Vật cản x ∈ [0,8; 1,5] ngoài hộp 1,5 m: luật cũ hiển thị 2 m chồng thêm, mẫu dựng sẵn rộng 1,5 m (x ∈ [−0,75; 0,75]) không.
    const post: SetZone = { cx: 1.15, cy: 0, w: 0.7, d: 2, rotationDeg: 0 };
    const m = mem('s', 'sofa', [], { current: 'sofa', stock: 'sofa-old', box: { ...BOX, w: 1.5 }, shownOf: (f) => DIMS[f] });
    const d = roomSetOf('r', [m], new Map(), ctx, [post]).get('s');
    expect(d?.to).toBe('sofa-old');
    expect(d?.why).toMatch(/luật cũ trượt \(va chạm\)/);
  });

  // Tủ áo AI chưa xác nhận cao 2,4 m (cao hiển thị = heightM), nâng 0,5 m, trần 2,7 m: 2,9 m > 2,7 − 0,3.
  const closetDims: Record<string, Dims> = { 'closet-old': [1.2, 2.0, 0.6], 'closet-stock': [1.2, 2.2, 0.6] };
  const cctx: SetContext = { ...ctx, dimsOf: (id) => closetDims[id] };
  const closet = (sizeFrom: 'ai' | 'user'): SetMember =>
    mem('c', 'closet', [], {
      current: 'closet-old',
      stock: 'closet-stock',
      box: { cx: 0, cy: 0, w: 1.2, d: 0.6, rot: 0 },
      heightM: 2.4,
      liftM: 0.5,
      ceilingM: 2.7,
      sizeFrom,
      shownOf: (f) => (closetDims[f] === undefined ? undefined : [closetDims[f][0], 2.4, closetDims[f][2]]),
    });

  it('#2: món AI chưa xác nhận có heightM rõ → luật cũ và mẫu dựng sẵn vượt trần đều bị cấm → null', () => {
    const d = roomSetOf('r', [closet('ai')], new Map(), cctx).get('c');
    expect(d?.to).toBeNull();
    expect(d?.why).toMatch(/chạm gần trần/);
  });

  it('#2: cỡ người dùng xác nhận được miễn kiểm trần → vẫn dựng (không null)', () => {
    expect(roomSetOf('r', [closet('user')], new Map(), cctx).get('c')?.to).not.toBeNull();
  });
});

describe('Điều phối M17-2 → F7 — cỡ thật cưỡng bức không được chồng đồ nội thất quá phần hộp đã chồng', () => {
  // F7 (đổi có chủ đích, R2/R3 mù: món chồng đồ khác bị chê, ẩn được khen): cũ — mẫu dựng sẵn cỡ thật DÙ va chạm đồ nội thất.
  it('luật cũ chồng vùng chặn, mẫu dựng sẵn cỡ thật cũng chồng đồ nội thất → null (ẩn), sổ ghi đồ nội thất', () => {
    const m = mem('s', 'sofa', [], { current: 'sofa-old', stock: 'sofa', box: NARROW, shownOf: WIDE });
    const d = roomSetOf('r', [m], new Map(), ctx, FLANK).get('s');
    expect(d).toMatchObject({ to: null, cause: 'fallback' });
    expect(d?.why).toMatch(/đồ nội thất/);
  });

  it('không mẫu luật cũ, không vật cản → mẫu dựng sẵn cỡ thật (forced ghi "không mẫu luật cũ")', () => {
    // Hiển thị co 1,0 m (ngoài công năng) → mẫu dựng sẵn không dựng được ở cỡ hiển thị, đi nhánh cưỡng bức.
    const m = mem('s', 'sofa', [], { current: null, stock: 'sofa', box: NARROW, shownOf: () => [1.0, 0.85, 0.85] });
    expect(roomSetOf('r', [m], new Map(), ctx, []).get('s')).toMatchObject({ to: 'sofa', uniform: 'real', forced: expect.stringContaining('không mẫu luật cũ') });
    expect(roomSetOf('r', [m], new Map(), ctx, FLANK).get('s')?.to).toBeNull();
  });

  it('mẫu luật cũ CHÍNH LÀ mẫu dựng sẵn, trượt công năng, không vật cản → vẫn được dựng cỡ thật — Codex M17-3 #1', () => {
    const m = mem('s', 'sofa', [], { current: 'sofa', stock: 'sofa', box: NARROW, shownOf: () => [1.0, 0.85, 0.85] });
    const d = roomSetOf('r', [m], new Map(), ctx, []).get('s');
    expect(d?.to).toBe('sofa');
    expect(d?.uniform).toBe('real');
  });

  it('mẫu dựng sẵn cỡ thật vượt trần → vẫn null (trần không được bỏ qua)', () => {
    // Trần 1,2 − 0,3 = 0,9: luật cũ cao 0,85 qua trần nhưng va chạm; mẫu dựng sẵn cao 0,95 không.
    const m = mem('s', 'sofa', [], { current: 'sofa-old', stock: 'sofa-tall', box: NARROW, ceilingM: 1.2, shownOf: WIDE });
    expect(roomSetOf('r', [m], new Map(), ctx, FLANK).get('s')?.to).toBeNull();
  });

  it('lý do an toàn/chất lượng (có lỗi QC) → null dù có mẫu dựng sẵn; người dùng xác nhận không dựng cỡ thật', () => {
    const qc = mem('s', 'sofa', [], { current: 'sofa-qc', stock: 'sofa', box: NARROW, shownOf: WIDE });
    expect(roomSetOf('r', [qc], new Map(), ctx, FLANK).get('s')?.to).toBeNull();
    const user = mem('s', 'sofa', [], { current: null, stock: 'sofa', box: NARROW, sizeFrom: 'user', shownOf: WIDE });
    expect(roomSetOf('r', [user], new Map(), ctx, FLANK).get('s')?.uniform).not.toBe('real');
  });
});

describe('F5-2 (điều phối, D5) + F7 — forced không chồng tường/cửa, cũng không chồng đồ nội thất', () => {
  // Phòng 2,5×3 m: bốn thân tường 0,2 m (vùng không `kind` = kết cấu); hộp ghế bành 0,48 m sát tường y = 0 (mép trong 0,1).
  const W = 2.5;
  const D = 3;
  const walls: SetZone[] = [
    { cx: W / 2, cy: 0, w: W + 0.2, d: 0.2, rotationDeg: 0 },
    { cx: W / 2, cy: D, w: W + 0.2, d: 0.2, rotationDeg: 0 },
    { cx: 0, cy: D / 2, w: 0.2, d: D + 0.2, rotationDeg: 0 },
    { cx: W, cy: D / 2, w: 0.2, d: D + 0.2, rotationDeg: 0 },
  ];
  const small = { cx: W / 2, cy: 0.1 + 0.24, w: 0.48, d: 0.48, rot: 0 };
  // Hiển thị trong hộp = co 0,6 (0,48 m): ngoài công năng ghế bành → mẫu dựng sẵn không dựng được ở cỡ hiển thị, đi nhánh forced.
  const shownOf = (): Dims => [0.48, 0.51, 0.48];
  const arm = mem('a', 'armchair', [], { current: null, stock: 'a-arm-grey', box: small, shownOf });

  it('ghế bành dựng sẵn 0,8 m cỡ thật sẽ lấn 0,16 m vào thân tường → null (ẩn), lý do tường/cửa', () => {
    const d = roomSetOf('r', [arm], new Map(), ctx, walls).get('a');
    expect(d?.to).toBeNull();
    expect(d?.why).toMatch(/tường\/cửa/);
  });

  it('cùng chỗ nhưng vùng chặn là đồ nội thất (có kind) → F7: cũng null (ẩn), không đè đồ khác', () => {
    const furniture = walls.map((z) => ({ ...z, kind: 'cabinet' }));
    expect(roomSetOf('r', [arm], new Map(), ctx, furniture).get('a')?.to).toBeNull();
  });

  it('hộp giữa phòng: cỡ thật không chạm tường → forced như cũ', () => {
    const mid = mem('a', 'armchair', [], { current: null, stock: 'a-arm-grey', box: { ...small, cy: D / 2 }, shownOf });
    expect(roomSetOf('r', [mid], new Map(), ctx, walls).get('a')).toMatchObject({ to: 'a-arm-grey', uniform: 'real' });
  });
});

describe(`Điều phối M17-4 — cỡ thật vượt hộp AI tối đa REAL_GROW_M (${REAL_GROW_M} m) mỗi trục (cn08)`, () => {
  // Khớp thường luôn méo/ngoài công năng (cỡ hiển thị 0,5 × 0,5 m) → đi phương án cuối cỡ thật.
  const shown = (): Dims => [0.5, 0.85, 0.5];
  const sofa = (w: number, d: number, pool: string[]) => mem('s', 'sofa', pool, { current: null, stock: 'sofa', box: { cx: 0, cy: 0, w, d, rot: 0 }, shownOf: shown });

  it('hộp 0,9 × 0,9 m vai sofa: không dựng sofa 2 m cỡ thật (cả nhánh cỡ thật lẫn mẫu dựng sẵn forced) → null, sổ ghi lý do', () => {
    const d = roomSetOf('r', [sofa(0.9, 0.9, ['sofa-ok'])], new Map(), ctx).get('s');
    expect(d?.to).toBeNull();
    expect(d?.uniform).toBeUndefined();
    expect(d?.forced).toBeUndefined();
    expect(d?.why).toMatch(/hộp AI quá nhỏ cho vai/);
  });

  it('hộp 1,8 × 0,7 m: sofa cỡ thật 2,0 × 0,9 m vẫn được (vượt 0,2 m mỗi trục)', () => {
    expect(roomSetOf('r', [sofa(1.8, 0.7, ['sofa-ok'])], new Map(), ctx).get('s')).toMatchObject({ to: 'sofa-ok', uniform: 'real' });
    // Nhánh forced mẫu dựng sẵn (sofa 2,0 × 0,85 m) cũng được.
    expect(roomSetOf('r', [sofa(1.8, 0.7, [])], new Map(), ctx).get('s')).toMatchObject({ to: 'sofa', uniform: 'real', forced: expect.stringContaining('không mẫu luật cũ') });
  });
});
