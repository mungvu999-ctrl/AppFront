import { describe, expect, it } from 'vitest';

import type { RoofLines } from '@/api/schemas/drawingSet';

import { roofLinesOf } from './roofLines';

const HIP_ROOF: RoofLines = {
  hint: 'hip',
  hips: 2,
  valleys: 0,
  ridges: 1,
  lines: [
    { kind: 'hip', x1: 0, y1: 0, x2: 0.5, y2: 0.5 },
    { kind: 'hip', x1: 1, y1: 0, x2: 0.5, y2: 0.5 },
    { kind: 'ridge', x1: 0.2, y1: 0.5, x2: 0.8, y2: 0.5 },
  ],
};

describe('roofLinesOf — đường mái máy đọc (NO-692)', () => {
  it('máy không gửi → không có gì để hiện', () => {
    expect(roofLinesOf(undefined)).toBeNull();
  });

  it('câu chỉ nêu loại có đường, số định dạng ở đây; gợi ý mái bốn dốc thành câu phụ', () => {
    const vm = roofLinesOf(HIP_ROOF)!;

    expect(vm.parts).toEqual([
      { kind: 'hip', text: '2 bờ chảy' },
      { kind: 'ridge', text: '1 bờ nóc' },
    ]);
    expect(vm.summary).toBe('2 bờ chảy, 1 bờ nóc');
    expect(vm.note).toBe('Máy đoán mái bốn dốc.');
    expect(vm.label).toBe('Đường mái máy đọc: 2 bờ chảy, 1 bờ nóc. Máy đoán mái bốn dốc.');
    expect(vm.lines).toBe(HIP_ROOF.lines);
  });

  it('số đếm là tổng thật: vẽ ít hơn tổng thì nói ra; số lớn có dấu phân cách', () => {
    const vm = roofLinesOf({
      hips: 0,
      valleys: 1200,
      ridges: 0,
      lines: [{ kind: 'valley', x1: 0, y1: 0, x2: 1, y2: 1 }],
    })!;

    expect(vm.summary).toBe('1.200 khe mái');
    expect(vm.note).toBe('Chỉ vẽ 1 đường.');
  });

  it('mọi số đếm bằng 0 → "không thấy đường nào", không câu phụ', () => {
    const vm = roofLinesOf({ hips: 0, valleys: 0, ridges: 0, lines: [] })!;

    expect(vm.parts).toEqual([]);
    expect(vm.label).toBe('Đường mái máy đọc: không thấy đường nào.');
    expect(vm.note).toBe('');
  });
});
