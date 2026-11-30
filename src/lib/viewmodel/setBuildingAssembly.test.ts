import { describe, expect, it } from 'vitest';

import type { DrawingSetView } from '@/api/schemas/drawingSet';

import { assemblyLinesOf, confirmedLevelNames } from './setBuildingAssembly';

const view = (id: string, patch: Partial<DrawingSetView> = {}): DrawingSetView => ({
  id,
  fileId: 'f1',
  pageIndex: 0,
  crop: { xRatio: 0, yRatio: 0, widthRatio: 1, heightRatio: 1 },
  source: 'ai',
  excluded: false,
  kind: 'plan',
  kindConfidence: 0.95,
  questions: [],
  ...patch,
});

const NAMES = new Map([
  ['dwv_1', 'Tầng 1'],
  ['dwv_2', 'Tầng 2'],
  ['dwv_3', 'Tầng 3'],
]);
const texts = (building: Parameters<typeof assemblyLinesOf>[0]): string[] =>
  assemblyLinesOf(building, NAMES).map((line) => line.text);

describe('confirmedLevelNames — tên tầng của bộ đã xác nhận', () => {
  it('tên tầng mới người duyệt đặt, không thì tầng máy đọc; hình chưa rõ tầng không có tên', () => {
    const names = confirmedLevelNames([
      view('a', { target: { mode: 'newFloor', floorId: 'L-1', name: 'Trệt' } }),
      view('b', { storeyLabel: 'floor', storeyNo: 2, target: { mode: 'floor', floorId: 'L-2' } }),
      view('c'),
    ]);

    expect([...names]).toEqual([
      ['a', 'Trệt'],
      ['b', 'Tầng 2'],
    ]);
  });
});

describe('assemblyLinesOf — kết quả ráp nhà thành câu theo tầng', () => {
  it('bộ chưa ráp: không câu nào', () => {
    expect(assemblyLinesOf({}, NAMES)).toEqual([]);
  });

  it('NO-595/627: mã ráp mái chính thành câu tiếng Việt; M-04 có câu riêng', () => {
    expect(
      texts({
        assembly: {
          dwv_3: { code: 'ROOF_STALE', hits: [] },
          dwv_2: { code: 'ROOF_SHAPE_COMPLEX', hits: [] },
          dwv_1: { code: 'NO_WALLS', hits: [] },
        },
      }),
    ).toEqual([
      'Tầng 1: Chưa có tường để dựng mái.',
      'Tầng 2: Mái quá phức tạp, hãy vẽ tay.',
      'Tầng 3: Mái máy dựng đã cũ — mặt bằng đã đổi.',
    ]);
    expect(texts({ assembly: { dwv_3: { code: 'BUILT', hits: ['M-04'] } } })).toEqual([
      'Tầng 3: Máy đã dựng mái.',
      'Tầng 3: Cốt đỉnh mái ghi trên bản vẽ lệch cốt đỉnh tính từ độ dốc.',
    ]);
  });

  it('NO-662: mái tầng thấp và gợi ý M-14', () => {
    expect(
      texts({
        lowerRoofs: { dwv_1: { code: 'SHIFT_UNTRUSTED', hits: ['M-14'], upperRef: 'dwv_2' } },
      }),
    ).toEqual([
      'Tầng 1: Chưa căn chắc tầng trên nên máy không dựng mái tầng thấp.',
      'Tầng 1: Tầng dưới rộng hơn tầng trên mà máy không dựng mái tầng thấp. Hãy vẽ mái này trong 3D.',
    ]);
  });

  it('NO-650: luật chồng tầng vi phạm và luật chưa kiểm được của tầng trên', () => {
    const stack = { lowerRef: 'dwv_1', confidence: 0.5, trusted: false };

    expect(
      texts({
        stacking: {
          dwv_2: { ...stack, hits: ['X-01', 'X-02', 'X-03', 'X-06'], unchecked: ['X-04', 'X-05'] },
        },
      }),
    ).toEqual([
      'Tầng 2: Tầng trên nhô ra ngoài tầng dưới hơn 1.500 mm.',
      'Tầng 2: Tường chịu lực của tầng trên phần lớn không có tường đỡ bên dưới.',
      'Tầng 2: Ô thang của hai tầng không trùng nhau.',
      'Tầng 2: Máy chưa căn chắc tầng trên với tầng dưới. Hãy tự căn trong 3D.',
      'Tầng 2: Chưa kiểm được: thang đủ chiều cao tầng, ô thông tầng không có sàn bên trên.',
    ]);
  });

  it('gom theo tầng theo thứ tự hình; mã lạ ra câu chung kèm mã; tầng không tên đứng cuối; khoá không trùng', () => {
    const lines = assemblyLinesOf(
      {
        assembly: {
          dwv_x: { code: 'MA_MOI', hits: [] },
          dwv_2: { code: 'USER_REMOVED', hits: [] },
        },
        lowerRoofs: { dwv_2: { code: 'NO_LOWER_ROOF', hits: [], upperRef: 'dwv_3' } },
      },
      NAMES,
    );

    expect(lines.map((line) => line.text)).toEqual([
      'Tầng 2: Bạn đã xoá mái máy dựng, máy không dựng lại.',
      'Tầng 2: Tầng trên phủ kín tầng này, không cần mái tầng thấp.',
      'Tầng chưa rõ: Máy báo một kết quả dựng mái cần xem lại (mã MA_MOI).',
    ]);
    expect(new Set(lines.map((line) => line.key)).size).toBe(lines.length);
  });
});
