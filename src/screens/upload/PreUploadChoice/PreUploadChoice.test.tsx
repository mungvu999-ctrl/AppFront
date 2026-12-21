/** K19 L5 — thẻ "Trước khi tải bản vẽ" dựng từ props: đủ trạng thái, nhóm radio có tên, chữ tiếng Việt. */

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { expectAccessible } from '@/lib/testing/expectAccessible';
import { expectVietnamese } from '@/lib/testing/expectVietnamese';

import { PreUploadChoice } from './PreUploadChoice';
import { PRE_UPLOAD_NO_PERMISSION } from './preUploadChoiceText';
import type { UploadPrerequisitesState } from './types';

const model = (patch: Partial<UploadPrerequisitesState> = {}): UploadPrerequisitesState => ({
  status: 'missing',
  isLocked: true,
  saved: {},
  draft: {},
  canEdit: true,
  isEditing: false,
  isSaving: false,
  notice: null,
  setSceneStyle: vi.fn(),
  setHouseType: vi.fn(),
  save: vi.fn(),
  startEdit: vi.fn(),
  cancelEdit: vi.fn(),
  retry: vi.fn(),
  ...patch,
});

describe('PreUploadChoice', () => {
  it('thiếu lựa chọn: hai nhóm radio có tên, 6 phong cách + 5 loại nhà, nút lưu khoá tới khi đủ', () => {
    const { container } = render(<PreUploadChoice model={model({ draft: { sceneStyle: 'go-am' } })} />);
    const style = screen.getByRole('radiogroup', { name: 'Phong cách' });
    const house = screen.getByRole('radiogroup', { name: 'Loại nhà' });
    expect(style.querySelectorAll('input[type=radio]')).toHaveLength(6);
    expect(house.querySelectorAll('input[type=radio]')).toHaveLength(5);
    expect(screen.getByRole('radio', { name: 'Gỗ ấm' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Lưu và tiếp tục' })).toBeDisabled();
    expectAccessible(container);
    expectVietnamese(container);
  });

  it('chọn gọi đúng setter; đủ hai thì bấm lưu', () => {
    const m = model({ draft: { sceneStyle: 'dong-duong', houseType: 'biet-thu' } });
    render(<PreUploadChoice model={m} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Nhà phố' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Tối giản' }));
    expect(m.setHouseType).toHaveBeenCalledWith('nha-pho');
    expect(m.setSceneStyle).toHaveBeenCalledWith('toi-gian');
    fireEvent.click(screen.getByRole('button', { name: 'Lưu và tiếp tục' }));
    expect(m.save).toHaveBeenCalledTimes(1);
  });

  it('đã đủ: một dòng tóm tắt + "Đổi"; người không sửa được thì không có "Đổi"', () => {
    const ready = model({ status: 'ready', isLocked: false, saved: { sceneStyle: 'dong-duong', houseType: 'biet-thu' } });
    const { rerender } = render(<PreUploadChoice model={ready} />);
    expect(screen.getByText('Phong cách: Đông Dương · Loại nhà: Biệt thự')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Đổi' }));
    expect(ready.startEdit).toHaveBeenCalled();
    rerender(<PreUploadChoice model={{ ...ready, canEdit: false }} />);
    expect(screen.queryByRole('button', { name: 'Đổi' })).toBeNull();
  });

  it('đang đổi: có "Huỷ"; câu 409 hiện trên thẻ', () => {
    const m = model({ isEditing: true, notice: 'Cài đặt dự án vừa được đổi ở nơi khác.' });
    render(<PreUploadChoice model={m} />);
    fireEvent.click(screen.getByRole('button', { name: 'Huỷ' }));
    expect(m.cancelEdit).toHaveBeenCalled();
    expect(screen.getByText('Cài đặt dự án vừa được đổi ở nơi khác.')).toBeInTheDocument();
  });

  it('không sửa được cài đặt: chỉ câu báo, không nhóm chọn', () => {
    render(<PreUploadChoice model={model({ canEdit: false })} />);
    expect(screen.getByText(PRE_UPLOAD_NO_PERMISSION)).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup')).toBeNull();
  });

  it('đọc hỏng: câu lỗi + "Thử lại"; đang đọc: dòng trạng thái', () => {
    const m = model({ status: 'error', notice: 'Chưa đọc được cài đặt dự án nên chưa tải bản vẽ được. Thử lại.' });
    const { rerender } = render(<PreUploadChoice model={m} />);
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(m.retry).toHaveBeenCalled();
    rerender(<PreUploadChoice model={model({ status: 'loading' })} />);
    expect(screen.getByRole('status')).toHaveTextContent('Đang đọc phong cách và loại nhà của dự án…');
  });
});
