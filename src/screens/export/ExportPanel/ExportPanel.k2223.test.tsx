/** K19 — nút Xuất .glb ra bản đầy đủ ở trang 3D; thẻ GLB kèm lựa chọn phụ "GLB nhẹ". K-23: lối sang trình xem. */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ExportPanel } from './ExportPanel';
import { buildExportPanelProps, formatsSelecting } from './exportPanelFixtures';

afterEach(cleanup);

describe('K19 — GLB: lựa chọn phụ GLB nhẹ', () => {
  it('thẻ GLB có nút GLB nhẹ và bấm thì gọi onExportLite', () => {
    const onExportLite = vi.fn();
    render(<ExportPanel {...buildExportPanelProps('success', { formats: formatsSelecting('glb'), onExportLite })} />);

    fireEvent.click(screen.getByRole('button', { name: 'Tải GLB nhẹ (không vật liệu)' }));
    expect(onExportLite).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Mở editor để xuất bản đầy đủ' })).toBeNull();
  });

  it('không truyền onExportLite thì nút rời khỏi DOM', () => {
    render(<ExportPanel {...buildExportPanelProps('success', { formats: formatsSelecting('glb'), onOpenEditor: vi.fn() })} />);
    expect(screen.queryByRole('button', { name: 'Tải GLB nhẹ (không vật liệu)' })).toBeNull();
  });

  it('K-23: có lối sang trình xem cho Ảnh và OBJ, và nói thật IFC/DXF chưa có', () => {
    const onOpenEditor = vi.fn();
    render(<ExportPanel {...buildExportPanelProps('success', { formats: formatsSelecting('glb'), onOpenEditor })} />);

    fireEvent.click(screen.getByRole('button', { name: 'Mở trình xem 3D để chụp ảnh' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mở trình xem 3D để xuất OBJ' }));
    expect(onOpenEditor.mock.calls).toEqual([['snapshot'], ['settings']]);
    expect(screen.getByText(/IFC và DXF: dự án chưa có bộ xuất/u)).toBeTruthy();
  });

  it('K-23: không có onOpenEditor thì không có khối lối sang trình xem', () => {
    render(<ExportPanel {...buildExportPanelProps('success', { formats: formatsSelecting('glb') })} />);
    expect(screen.queryByRole('region', { name: 'Ảnh và OBJ' })).toBeNull();
  });
});
