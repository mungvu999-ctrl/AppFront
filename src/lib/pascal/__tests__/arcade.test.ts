// @vitest-environment node
/**
 * Hiên vòm (K19 L3) trên số đo thật của căn 04 (`kiem-1812 can04`, đồ thị f14 ngày 21/12): mặt trước tầng 2
 * là một tường bao 10 m mang ba "cửa sổ" 1,87 m mà bộ dò đọc ra từ ba vòm; tầng 1 dò được hai.
 */

import { describe, expect, it } from 'vitest';

import { createSampleBuilding, sampleLevelId } from '@/domain/spatial/__fixtures__/sampleBuilding';
import type { Opening, Point, Room, SpatialGraph, Wall } from '@/domain/spatial/types';

import { ARCADE_COLUMN_MM, arcadeArchOf, arcadeBaysOf, isArcadePier, isArcadeWall } from '../arcade';
import { SCENE_STYLES } from '../sceneStyles';
import { toPascalScene } from '../toPascal';
import { toSpatialGraph } from '../toSpatial';
import type { PascalWallNode } from '../types';

type Xy = readonly [number, number];

const wall = (id: string, from: Xy, to: Xy, extra: Partial<Wall> = {}): Wall =>
  ({
    id,
    levelId: 'L-2',
    kind: 'envelope',
    thicknessMm: 100,
    heightMm: 3400,
    centreline: { start: { x: from[0], y: from[1] }, end: { x: to[0], y: to[1] } },
    ...extra,
  }) as unknown as Wall;
const room = (usage: Room['usage'], ...points: Xy[]): Room =>
  ({ id: `R-${usage}`, levelId: 'L-2', usage, outline: points.map(([x, y]) => ({ x, y })) }) as unknown as Room;
const window = (offsetMm: number, widthMm: number): Pick<Opening, 'kind' | 'offsetMm' | 'widthMm'> => ({ kind: 'window', offsetMm, widthMm });
const spans = (bays: ReturnType<typeof arcadeBaysOf>) => bays.map((b) => [b.startMm, b.endMm]);

/** Tầng 2 căn 04: lô gia 3 (10 × 2,4 m), tường mặt trước VS0CYV, hai tường đầu, tường trong giáp phòng thờ/khách. */
const FRONT = wall('W-VS0CYV', [7813, 18185], [17818, 18185]);
const LOGGIA = room('loggia', [7813, 15935], [7813, 18185], [17818, 18185], [17818, 15785], [7813, 15785]);
const INSIDE = room('livingRoom', [13068, 9786], [13068, 15785], [17818, 15785], [17818, 9786]);
const ENDS = [
  wall('W-JDIADJ', [7813, 15785], [7813, 18185], { thicknessMm: 150 }),
  wall('W-INC644', [17818, 8184], [17818, 18185], { kind: 'partition', thicknessMm: 220 }),
  wall('W-IY9UVE', [7813, 15785], [17818, 15785], { kind: 'partition', thicknessMm: 220 }),
];

describe('isArcadeWall', () => {
  it('căn 04 tầng 2: mặt trước lô gia, hai đầu tựa tường → hiên vòm (dù mang ô mở)', () => {
    expect(isArcadeWall(FRONT, [FRONT, ...ENDS], [LOGGIA, INSIDE])).toBe(true);
  });

  it('không nhận: tường lấn sang phòng khác, đầu treo, quá ngắn, vách ngăn, tường cong', () => {
    const utility = room('utility', [17818, 15785], [17818, 18185], [20000, 18185], [20000, 15785]);
    const across = wall('W-ACROSS', [7813, 18185], [20000, 18185]);
    expect(isArcadeWall(across, [across, ...ENDS], [LOGGIA, INSIDE, utility])).toBe(false);
    expect(isArcadeWall(FRONT, [FRONT, ENDS[2]!], [LOGGIA, INSIDE])).toBe(false);
    const short = wall('W-SHORT', [7813, 18185], [10500, 18185]);
    expect(isArcadeWall(short, [short, ...ENDS, wall('W-X', [10500, 15785], [10500, 18185])], [LOGGIA])).toBe(false);
    expect(isArcadeWall({ ...FRONT, kind: 'partition' }, [FRONT, ...ENDS], [LOGGIA])).toBe(false);
    expect(isArcadeWall({ ...FRONT, curveOffsetMm: 300 } as Wall, [FRONT, ...ENDS], [LOGGIA])).toBe(false);
  });
});

describe('arcadeBaysOf', () => {
  it('căn 04 tầng 2: 3 vòm dò được → 4 nhịp bước 2342,5, lòng 1892,5, trụ góc trái ~0,8 m, trụ áp phải ~0,28 m', () => {
    const bays = arcadeBaysOf(10005, [window(820, 1871), window(3158, 1869), window(5503, 1875)]);
    expect(spans(bays)).toEqual([
      [809.25, 2701.75],
      [3151.75, 5044.25],
      [5494.25, 7386.75],
      [7836.75, 9729.25],
    ]);
    // Cột giữa hai vòm đúng 450, cách đều.
    const columns = bays.slice(1).map((bay, i) => bay.startMm - bays[i]!.endMm);
    expect(columns).toEqual([ARCADE_COLUMN_MM, ARCADE_COLUMN_MM, ARCADE_COLUMN_MM]);
    expect(bays.every((bay) => !bay.passage)).toBe(true);
  });

  it('căn 04 tầng 1: 2 vòm dò được, vòm đầu sát đầu tường → kẹp còn nửa cột làm chân vòm; thẳng trục tầng 2', () => {
    const bays = arcadeBaysOf(4028, [window(2144, 1872), window(0, 1678)]);
    expect(spans(bays)).toEqual([
      [225, 1734.5],
      [2184.5, 3803],
    ]);
    // Tâm cột giữa ở x = 10829 + 1959,5 (tầng 1) và 7813 + 2926,75 + 2000 (tầng 2, lệch tầng 2 m): lệch < 50 mm.
    expect(Math.abs(10829 + (1734.5 + 2184.5) / 2 - (7813 + 2926.75 + 2000))).toBeLessThan(50);
  });

  it('không gợi ý: chia đều bước gần 2,2 m, cột đầu và cuối nằm trong tường', () => {
    const bays = arcadeBaysOf(7000, []);
    expect(bays).toHaveLength(3);
    expect(bays[0]!.startMm).toBeCloseTo(450);
    expect(bays[2]!.endMm).toBeCloseTo(6550);
    expect(bays[1]!.endMm - bays[1]!.startMm).toBeCloseTo((7000 - ARCADE_COLUMN_MM) / 3 - ARCADE_COLUMN_MM);
  });

  it('nhịp có cửa đi gốc là lối đi; ô nhỏ không là gợi ý', () => {
    const bays = arcadeBaysOf(3225, [{ kind: 'door', offsetMm: 1791, widthMm: 1312 }, window(100, 600)]);
    expect(spans(bays)).toEqual([
      [225, 1341],
      [1791, 3000],
    ]);
    expect(bays.map((bay) => bay.passage)).toEqual([false, true]);
  });
});

describe('isArcadePier', () => {
  const arcade = wall('W-1HG1YT', [10829, 18185], [14857, 18185], { levelId: 'L-1' } as Partial<Wall>);

  it('căn 04 tầng 1: đoạn 1,1 m thẳng hàng chung đầu với hiên → trụ góc', () => {
    expect(isArcadePier(wall('W-ZPYBYH', [9692, 18185], [10829, 18185], { levelId: 'L-1' } as Partial<Wall>), [arcade])).toBe(true);
  });

  it('đoạn vuông góc, khác tầng, hay dài: không', () => {
    expect(isArcadePier(wall('W-P', [14857, 18185], [14857, 15787], { levelId: 'L-1' } as Partial<Wall>), [arcade])).toBe(false);
    expect(isArcadePier(wall('W-Z', [9692, 18185], [10829, 18185]), [arcade])).toBe(false);
    expect(isArcadePier(wall('W-L', [6000, 18185], [10829, 18185], { levelId: 'L-1' } as Partial<Wall>), [arcade])).toBe(false);
  });
});

describe('arcadeArchOf', () => {
  it('vòm bán nguyệt dưới dải tường 450; nhịp rộng tầng thấp thì vòm dẹt, chân vòm ≥ 1,8 m', () => {
    expect(arcadeArchOf(1892.5, 3400)).toEqual({ heightMm: 2950, archHeightMm: 946.25 });
    expect(arcadeArchOf(2600, 3000)).toEqual({ heightMm: 2550, archHeightMm: 750 });
  });
});

describe('toPascalScene: hiên vòm dựng ra cảnh, lượt về không đổi đồ thị', () => {
  const LEVEL = sampleLevelId(0);
  const meta = { source: 'ai', reviewed: false, confidence: 0.9 } as const;
  const box = (x0: number, y0: number, x1: number, y1: number): Point[] => [
    { x: x0, y: y0 },
    { x: x1, y: y0 },
    { x: x1, y: y1 },
    { x: x0, y: y1 },
  ];
  const at = (id: string, kind: Wall['kind'], from: Xy, to: Xy): Wall =>
    ({ ...wall(id, from, to, { kind, heightMm: 3600 } as Partial<Wall>), ...meta, levelId: LEVEL }) as Wall;
  const place = (id: string, usage: Room['usage'], outline: Point[]): Room =>
    ({ ...meta, id, levelId: LEVEL, name: id, usage, outline, areaM2: 10, wallIds: [] }) as unknown as Room;
  const FRONT_ID = 'W-WALL0000011';
  const GRAPH: SpatialGraph = {
    ...createSampleBuilding(),
    furniture: [],
    openings: [],
    walls: [
      at(FRONT_ID, 'envelope', [0, 0], [6600, 0]),
      at('W-WALL0000012', 'envelope', [0, 0], [0, 2400]),
      at('W-WALL0000013', 'envelope', [6600, 0], [6600, 2400]),
      at('W-WALL0000014', 'partition', [0, 2400], [6600, 2400]),
    ],
    rooms: [place('R-ROOM0000011', 'loggia', box(0, 0, 6600, 2400)), place('R-ROOM0000012', 'livingRoom', box(0, 2400, 6600, 6000))],
  };
  const dongDuong = toPascalScene(GRAPH, { style: SCENE_STYLES['dong-duong'] }).scene;
  const amAp = toPascalScene(GRAPH, { style: SCENE_STYLES['am-ap'] }).scene;
  const nodes = Object.values(dongDuong.nodes) as unknown as Record<string, unknown>[];

  it('tường gốc ẩn; tường 450 mang 3 vòm không cánh chia đều; mỗi nhịp một lan can con tiện tầng trệt', () => {
    expect(dongDuong.nodes[`wall_${FRONT_ID}`]?.visible).toBe(false);
    const arcade = dongDuong.nodes[`wall_DRESS-arcade-${FRONT_ID}`] as PascalWallNode;
    expect(arcade).toMatchObject({ name: 'Hiên vòm', thickness: 0.45, parentId: `level_${LEVEL}` });
    expect(arcade.children).toHaveLength(3);
    for (const id of arcade.children) {
      expect(dongDuong.nodes[id]).toMatchObject({ type: 'door', openingKind: 'opening', openingShape: 'arch', parentId: arcade.id });
    }
    // Hai tường đầu cũng là mép ngoài lô gia (ngắn, vuông góc): lan can thường, không thuộc hiên.
    const fences = nodes.filter((n) => n['type'] === 'fence' && String(n['id']).includes('arcade'));
    expect(fences.map((n) => n['id'])).toEqual([0, 1, 2].map((i) => `fence_DRESS-railing-arcade-${FRONT_ID}-${i}`));
    expect(Object.keys(amAp.nodes).some((id) => id.includes('arcade'))).toBe(false);
  });

  it('vách giữa phòng khách và lô gia: mặt phía lô gia vàng đất như mặt tiền (ấm áp giữ nguyên)', () => {
    expect(dongDuong.nodes['wall_W-WALL0000014']).toMatchObject({
      frontSide: 'interior',
      backSide: 'exterior',
      slots: { exterior: 'scene:mat_style_dong_duong_exterior', interior: 'scene:mat_style_dong_duong_wall' },
    });
    expect(amAp.nodes['wall_W-WALL0000014']).not.toHaveProperty('backSide');
  });

  it('lượt về: tường, ô mở, phòng như ấm áp, không báo bỏ qua', () => {
    const [a, d] = [toSpatialGraph(amAp), toSpatialGraph(dongDuong)];
    expect(d.skipped).toEqual(a.skipped);
    expect(d.graph.walls).toEqual(a.graph.walls);
    expect(d.graph.openings).toEqual(a.graph.openings);
    expect(d.graph.rooms).toEqual(a.graph.rooms);
  });
});
