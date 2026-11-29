/** @vitest-environment node */
// Bài kiểm của hai hàm thuần dựng mái bằng nhiều tấm không qua CSG (NO-624). Nằm ở đây chứ không cạnh mã vendor:
// bài `bun:test` của vendor chỉ chạy trong job `test-pascal`, job ấy đỏ sẵn nên hỏng cũng không ai thấy.
import { describe, expect, it } from 'vitest';

import {
  type FlatSlab,
  flatRoofLayers,
  type PlanRect,
  type PrismFace,
  rectUnionPrismFaces,
} from '../../../vendor/pascal/packages/viewer/src/systems/roof/flat-roof-union';

const HEIGHT = 0.1;

/** Pháp tuyến hướng ra của một mặt bốn cạnh (chưa chuẩn hoá): độ dài của nó là diện tích mặt. */
function normal(face: PrismFace): [number, number, number] {
  const [a, b, , d] = face as [
    PrismFace[number],
    PrismFace[number],
    PrismFace[number],
    PrismFace[number],
  ];
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
  const v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]] as const;

  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
}

/** Diện tích các mặt nhìn lên, nhìn xuống và mặt đứng. */
function areas(rects: PlanRect[], holes: PlanRect[] = []) {
  let top = 0;
  let bottom = 0;
  let side = 0;

  for (const face of rectUnionPrismFaces(rects, 0, HEIGHT, holes)) {
    const [nx, ny, nz] = normal(face);

    if (ny > 1e-9) top += ny;
    else if (ny < -1e-9) bottom -= ny;
    else side += Math.hypot(nx, nz);
  }

  return { top, bottom, side };
}

describe('rectUnionPrismFaces', () => {
  it('chữ L từ hai chữ nhật chồng nhau là một khối', () => {
    const body = { minX: 0, maxX: 10, minZ: 0, maxZ: 4 };
    const wing = { minX: 0, maxX: 4, minZ: 0, maxZ: 9 };
    const { top, bottom, side } = areas([body, wing]);

    // 40 + 36 - 16 phần chung; đường bao dài 10 + 4 + 6 + 5 + 4 + 9 = 38.
    expect(top).toBeCloseTo(60, 9);
    expect(bottom).toBeCloseTo(60, 9);
    // Đúng bằng đường bao: không còn vách nào đứng trong vùng chồng.
    expect(side).toBeCloseTo(38 * HEIGHT, 9);
  });

  it('hai chữ nhật chỉ chạm cạnh không để lại vách ở giữa', () => {
    const left = { minX: 0, maxX: 4, minZ: 0, maxZ: 4 };
    const right = { minX: 4, maxX: 8, minZ: 0, maxZ: 4 };

    expect(areas([left, right]).side).toBeCloseTo(24 * HEIGHT, 9);
  });

  it('sân trong giữ vách phía trong', () => {
    const ring = [
      { minX: 0, maxX: 10, minZ: 0, maxZ: 4 },
      { minX: 0, maxX: 10, minZ: 6, maxZ: 10 },
      { minX: 0, maxX: 4, minZ: 0, maxZ: 10 },
      { minX: 6, maxX: 10, minZ: 0, maxZ: 10 },
    ];
    const { top, side } = areas(ring);

    expect(top).toBeCloseTo(96, 9);
    expect(side).toBeCloseTo((40 + 8) * HEIGHT, 9);
  });

  it('lỗ khoét thành một vành quanh đường bao', () => {
    const outer = { minX: 0, maxX: 10, minZ: 0, maxZ: 10 };
    const inner = { minX: 1, maxX: 9, minZ: 1, maxZ: 9 };
    const { top, side } = areas([outer], [inner]);

    expect(top).toBeCloseTo(36, 9);
    expect(side).toBeCloseTo((40 + 32) * HEIGHT, 9);
  });

  it('hai cạnh lệch nhau một sợi tóc là một đường lưới', () => {
    const first = { minX: 0, maxX: 4, minZ: 0, maxZ: 4 };
    const second = { minX: 4 + 1e-9, maxX: 8, minZ: 1e-9, maxZ: 4 };

    expect(areas([first, second]).side).toBeCloseTo(24 * HEIGHT, 6);
  });

  it('mái ba tấm thật từng làm phép cộng CSG treo dựng xong tức thì', () => {
    // Bộ hồ sơ DS-267, mét theo hệ của mái, các tấm đã nới wallThickness / 2.
    const slabs = [
      { minX: -9.1135, maxX: 9.1135, minZ: 1.787, maxZ: 5.696 },
      { minX: -0.4835, maxX: 2.4245, minZ: -2.528, maxZ: 5.696 },
      { minX: -0.4835, maxX: 1.2355, minZ: -5.696, maxZ: 5.696 },
    ];
    const started = performance.now();
    const { top, bottom } = areas(slabs);

    expect(performance.now() - started).toBeLessThan(100);
    expect(top).toBeGreaterThan(18.227 * 3.909);
    expect(top).toBeCloseTo(bottom, 9);
  });

  it('không có chữ nhật thì không có mặt nào', () => {
    expect(rectUnionPrismFaces([], 0, HEIGHT)).toEqual([]);
  });
});

describe('flatRoofLayers', () => {
  const BOARD = { embed: 0.002, thickness: 0.019 };
  const body: FlatSlab = {
    roofType: 'flat',
    position: [0, 3, 0],
    rotation: 0,
    width: 10,
    depth: 4,
    wallHeight: 0,
    wallThickness: 0.2,
    deckThickness: 0.15,
    shingleThickness: 0.03,
    overhang: 0.3,
  };
  // Quay một phần tư vòng: bề rộng 4 nằm dọc trục z, bề sâu 8 nằm dọc trục x.
  const wing: FlatSlab = {
    ...body,
    position: [1, 3, 2],
    rotation: Math.PI / 2,
    width: 4,
    depth: 8,
  };
  const rect = (minX: number, maxX: number, minZ: number, maxZ: number) => ({
    minX: expect.closeTo(minX, 9) as number,
    maxX: expect.closeTo(maxX, 9) as number,
    minZ: expect.closeTo(minZ, 9) as number,
    maxZ: expect.closeTo(maxZ, 9) as number,
  });

  it('bốn lớp của hai tấm bằng, một tấm quay phần tư vòng, có phần đua', () => {
    const layers = flatRoofLayers([body, wing], BOARD);

    // Vành tường: mép ngoài nới nửa bề dày tường, lòng trong thu nửa bề dày tường.
    expect(layers?.walls).toEqual([rect(-5.1, 5.1, -2.1, 2.1), rect(-3.1, 5.1, -0.1, 4.1)]);
    expect(layers?.rooms).toEqual([rect(-4.9, 4.9, -1.9, 1.9), rect(-2.9, 4.9, 0.1, 3.9)]);
    // Sàn mái và lớp lợp: nới nửa bề dày tường cộng phần đua.
    expect(layers?.slabs).toEqual([rect(-5.4, 5.4, -2.4, 2.4), rect(-3.4, 5.4, -0.4, 4.4)]);
    // Diềm: lưng ván lùi 2 mm vào mép sàn mái, mặt ván nhô thêm bề dày ván.
    expect(layers?.boardBacks).toEqual([
      rect(-5.398, 5.398, -2.398, 2.398),
      rect(-3.398, 5.398, -0.398, 4.398),
    ]);
    expect(layers?.boardFronts).toEqual([
      rect(-5.417, 5.417, -2.417, 2.417),
      rect(-3.417, 5.417, -0.417, 4.417),
    ]);
    expect(layers).toMatchObject({
      base: 3,
      deckBase: expect.closeTo(3.05, 9) as number,
      deckTop: expect.closeTo(3.15, 9) as number,
      shingleTop: expect.closeTo(3.18, 9) as number,
    });
  });

  it('nhiễu số thực trên cao độ và độ dày không đẩy mái về đường CSG', () => {
    const noisy = {
      ...wing,
      position: [1, 3 + 1e-9, 2] as const,
      deckThickness: 0.15 - 1e-9,
      rotation: Math.PI / 2 + 1e-9,
    };

    expect(flatRoofLayers([body, noisy], BOARD)).not.toBeNull();
  });

  it.each<[string, FlatSlab[]]>([
    ['chỉ một tấm', [body]],
    ['không có tấm nào', []],
    ['một tấm là mái dốc', [body, { ...wing, roofType: 'gable' }]],
    ['một tấm có tường nâng', [body, { ...wing, wallHeight: 0.5 }]],
    ['một tấm lệch trục', [body, { ...wing, rotation: 0.3 }]],
    ['hai tấm khác cao độ', [body, { ...wing, position: [1, 3.2, 2] }]],
    ['khác bề dày tường', [body, { ...wing, wallThickness: 0.3 }]],
    ['khác bề dày sàn mái', [body, { ...wing, deckThickness: 0.2 }]],
    ['khác bề dày lớp lợp', [body, { ...wing, shingleThickness: 0.05 }]],
    ['khác phần đua', [body, { ...wing, overhang: 0 }]],
    [
      'sàn mái không dày hơn vành tường',
      [
        { ...body, deckThickness: 0.05 },
        { ...wing, deckThickness: 0.05 },
      ],
    ],
    [
      'không có lớp lợp',
      [
        { ...body, shingleThickness: 0 },
        { ...wing, shingleThickness: 0 },
      ],
    ],
  ])('trả null để đi đường CSG khi %s', (_name, segments) => {
    expect(flatRoofLayers(segments, BOARD)).toBeNull();
  });
});
