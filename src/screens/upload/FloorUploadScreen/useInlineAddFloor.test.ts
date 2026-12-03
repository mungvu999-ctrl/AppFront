/** @vitest-environment node */
import { describe, expect, it } from 'vitest';

import { MIN_CLEAR_HEIGHT_MM } from '@/domain/axes/alignFloors';

import { addFloorProblem, newFloorDefaults } from './useInlineAddFloor';

const floor = (name: string, elevationMm: number, heightMm = 3300) =>
  ({ name, elevationMm, heightMm }) as never;

describe('newFloorDefaults (QA-05)', () => {
  it('tầng mới ngồi trên đỉnh ngăn xếp, cao bằng tầng trên cùng, tên chưa trùng', () => {
    expect(newFloorDefaults([floor('Tầng trệt', 0), floor('Tầng 1', 3300, 3600)])).toEqual({
      name: 'Tầng 2',
      elevationMm: 6900,
      heightMm: 3600,
    });
    expect(newFloorDefaults([floor('Tầng 1', 0), floor('Tầng 2', 3300)]).name).toBe('Tầng 3');
  });

  it('dự án chưa có tầng: cao độ 0, chiều cao tối thiểu của domain', () => {
    expect(newFloorDefaults([])).toEqual({
      name: 'Tầng 1',
      elevationMm: 0,
      heightMm: MIN_CLEAR_HEIGHT_MM,
    });
  });
});

describe('addFloorProblem (QA-05)', () => {
  const floors = [floor('Tầng trệt', 0)];

  it('nhận tên mới và cao độ dấu phẩy', () => {
    expect(addFloorProblem(floors, 'Tầng 2', '3,3')).toBeNull();
  });

  it('chặn tên trống, tên trùng (không phân biệt hoa thường) và cao độ không đọc được', () => {
    expect(addFloorProblem(floors, '  ', '3,3')).toBe('Nhập tên tầng.');
    expect(addFloorProblem(floors, 'tầng trệt', '3,3')).toContain('Đã có tầng tên');
    expect(addFloorProblem(floors, 'Tầng 2', '')).toContain('Nhập cao độ');
    expect(addFloorProblem(floors, 'Tầng 2', '99999')).toContain('Cao độ phải từ');
  });
});
