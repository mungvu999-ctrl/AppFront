import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { RoofLinesVm } from '@/lib/viewmodel/roofLines';

import { ViewImage } from './ViewImage';

const HALF_RIGHT = { xRatio: 0.5, yRatio: 0, widthRatio: 0.5, heightRatio: 1 };

const loaded = (name: string): HTMLElement => {
  const image = screen.getByRole('img', { name });

  Object.defineProperty(image, 'naturalWidth', { value: 400 });
  Object.defineProperty(image, 'naturalHeight', { value: 200 });
  fireEvent.load(image);

  return image;
};

describe('ViewImage — QA-07: thẻ chỉ hiện vùng cắt của hình, không hiện cả trang', () => {
  it('ảnh tải xong (400×200) thì hình cắt lấy đúng vùng `crop` theo điểm ảnh gốc', () => {
    const { container } = render(<ViewImage alt="Hình cắt từ tờ 1" crop={HALF_RIGHT} roof={null} src="/trang.png" />);

    expect(container.querySelector('image')).toBeNull(); // chưa biết kích thước gốc thì chưa cắt
    const image = loaded('Hình cắt từ tờ 1');
    const cropped = container.querySelector('image')!;

    expect(cropped.closest('svg')?.getAttribute('viewBox')).toBe('200 0 200 200');
    expect(cropped.getAttribute('href')).toBe('/trang.png');
    expect(cropped.getAttribute('width')).toBe('400');
    expect(image.className).toContain('opacity-0'); // vẫn giữ tên cho trình đọc màn hình
  });

  it('nét mái theo tỉ lệ khung của hình được dời vào đúng vùng cắt', () => {
    const roof: RoofLinesVm = {
      title: 'Đường mái máy đọc',
      parts: [],
      summary: '',
      note: '',
      label: 'Đường mái máy đọc: 1 bờ nóc.',
      lines: [{ kind: 'ridge', x1: 0, y1: 0.5, x2: 1, y2: 0.5 }],
    };

    render(<ViewImage alt="Hình mái" crop={HALF_RIGHT} roof={roof} src="/trang.png" />);
    loaded('Hình mái');
    const line = screen.getByRole('img', { name: 'Đường mái máy đọc: 1 bờ nóc.' }).querySelector('line')!;

    expect(line.getAttribute('x1')).toBe('200');
    expect(line.getAttribute('x2')).toBe('400');
    expect(line.getAttribute('y1')).toBe('100');
  });
});
