import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { createTestQueryClient } from '@/lib/testing/render';

import { accessOfLabel, useMemberAccess, type SendMemberAccess } from './memberAccess';

function mount(send: SendMemberAccess) {
  const onToast = vi.fn();
  const client = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const { result } = renderHook(() => useMemberAccess({ projectId: 'prj_1', onToast, send }), { wrapper });
  return { change: result.current, onToast };
}

const flush = async (): Promise<void> => {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
};

describe('SHR-02 useMemberAccess', () => {
  it('gửi vai dự án mới (system → null), báo toast có Hoàn tác, Hoàn tác gửi lại vai cũ', async () => {
    const send = vi.fn<SendMemberAccess>(async () => ({ ok: true, data: {} }));
    const { change, onToast } = mount(send);

    change('usr_b', 'Bình', 'viewer', 'engineer');
    await flush();
    expect(send).toHaveBeenLastCalledWith({ projectId: 'prj_1', userId: 'usr_b', role: 'engineer' });
    const toast = onToast.mock.calls[0]?.[0] as { message: string; onUndo?: () => void };
    expect(toast.message).toBe('Quyền của Bình trong dự án: Được sửa');

    toast.onUndo?.();
    await flush();
    expect(send).toHaveBeenLastCalledWith({ projectId: 'prj_1', userId: 'usr_b', role: 'viewer' });

    change('usr_b', 'Bình', 'viewer', 'system');
    await flush();
    expect(send).toHaveBeenLastCalledWith({ projectId: 'prj_1', userId: 'usr_b', role: null });
  });

  it('MEMBER_LAST_EDITOR: toast lỗi nói rõ lý do, không có Hoàn tác', async () => {
    const send = vi.fn<SendMemberAccess>(async () => ({
      ok: false,
      error: { kind: 'http', status: 422, code: 'MEMBER_LAST_EDITOR', requestId: 'r', retryable: false, raw: null },
    }));
    const { change, onToast } = mount(send);

    change('usr_a', 'An', 'system', 'viewer');
    await flush();
    expect(onToast).toHaveBeenCalledWith({
      message: 'Chưa đổi được quyền của An: dự án cần ít nhất một người sửa được.',
      state: 'violation',
    });
  });

  it('chọn lại đúng quyền đang có thì không gửi gì; nhãn đọc ngược ra giá trị', async () => {
    const send = vi.fn<SendMemberAccess>();
    mount(send).change('usr_a', 'An', 'engineer', 'engineer');
    await flush();
    expect(send).not.toHaveBeenCalled();
    expect([accessOfLabel('Được sửa'), accessOfLabel('Chỉ xem'), accessOfLabel(null)]).toEqual(['engineer', 'viewer', 'system']);
  });
});
