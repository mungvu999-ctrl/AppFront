import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import type { SeparateUnitsApi } from './useSeparateUnitsFlag';
import {
  PREREQUISITES_CONFLICT,
  PREREQUISITES_LOAD_ERROR,
  PREREQUISITES_SAVE_ERROR,
  useUploadPrerequisites,
} from './useUploadPrerequisites';

const settings = {
  buildingType: 'residential',
  confidenceThreshold: 0.75,
  defaultScaleMmPerPx: 1,
  lengthUnit: 'mm',
  snapToleranceMm: 50,
};

type Reply = 'ok' | 'conflict' | 'fail';

/** Lỗi 409 đúng hình `HttpError` mà client trả (như `mockWireError` của client giả). */
const CONFLICT = { kind: 'http', code: 'VERSION_CONFLICT', status: 409, requestId: 'req-1', retryable: false, raw: { remoteChanges: [] } };

/** Máy chủ giả có nhớ; `replies` lần lượt quyết lượt ghi: được, 409 (kèm người khác vừa ghi), hay hỏng. */
function fakeApi(initial: Record<string, unknown>, replies: Reply[] = ['ok'], readOk = true) {
  let stored: Record<string, unknown> & { revision: number } = { ...initial, revision: 4 };
  const read = vi.fn(async () => (readOk ? { ok: true, data: { ...stored } } : { ok: false, error: {} }));
  const replace = vi.fn(async ({ baseVersion, body }: { baseVersion: number; body: Record<string, unknown> }) => {
    const reply = replies.shift() ?? 'ok';
    if (reply === 'fail') return { ok: false, error: { kind: 'network' } };
    if (reply === 'conflict') {
      stored = { ...stored, notes: 'Người khác vừa sửa', revision: stored.revision + 1 };
      return { ok: false, error: CONFLICT };
    }
    if (baseVersion !== stored.revision) return { ok: false, error: CONFLICT };
    stored = { ...body, revision: stored.revision + 1 };
    return { ok: true, data: { ...stored } };
  });
  return { api: { projectSettings: { read, replace } } as unknown as SeparateUnitsApi, read, replace };
}

function setup(api: SeparateUnitsApi, canEdit = true) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
  return renderHook(() => useUploadPrerequisites('project-1', { canEdit, api }), { wrapper });
}

describe('useUploadPrerequisites', () => {
  it('khoá khi đang đọc, rồi thiếu một trong hai vẫn khoá', async () => {
    const { api } = fakeApi({ ...settings, sceneStyle: 'go-am' });
    const { result } = setup(api);
    expect(result.current).toMatchObject({ status: 'loading', isLocked: true });
    await waitFor(() => expect(result.current.status).toBe('missing'));
    expect(result.current.isLocked).toBe(true);
    expect(result.current.saved).toEqual({ sceneStyle: 'go-am' });
  });

  it('đủ hai thì mở khoá; bấm "Đổi" khoá lại, "Huỷ" bỏ nháp và mở', async () => {
    const { api } = fakeApi({ ...settings, sceneStyle: 'dong-duong', houseType: 'biet-thu' });
    const { result } = setup(api);
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.isLocked).toBe(false);
    act(() => result.current.startEdit());
    act(() => result.current.setHouseType('nha-pho'));
    expect(result.current).toMatchObject({ isLocked: true, draft: { sceneStyle: 'dong-duong', houseType: 'nha-pho' } });
    act(() => result.current.cancelEdit());
    expect(result.current).toMatchObject({ isLocked: false, draft: { houseType: 'biet-thu' } });
  });

  it('lưu: PUT đủ thân cũ kèm hai trường, đúng revision vừa đọc; xong thì mở khoá', async () => {
    const { api, replace } = fakeApi({ ...settings, detectFurniture: false });
    const { result } = setup(api);
    await waitFor(() => expect(result.current.status).toBe('missing'));
    act(() => result.current.save());
    expect(replace).not.toHaveBeenCalled();
    act(() => {
      result.current.setSceneStyle('dong-duong');
      result.current.setHouseType('biet-thu');
    });
    act(() => result.current.save());
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(replace).toHaveBeenCalledWith({
      projectId: 'project-1',
      baseVersion: 4,
      body: { ...settings, detectFurniture: false, sceneStyle: 'dong-duong', houseType: 'biet-thu' },
    });
    expect(result.current).toMatchObject({ isLocked: false, notice: null, saved: { sceneStyle: 'dong-duong', houseType: 'biet-thu' } });
  });

  it('409: báo, đọc lại bản mới, giữ lựa chọn dở; lưu lần nữa thì vào với revision mới', async () => {
    const { api, read, replace } = fakeApi(settings, ['conflict', 'ok']);
    const { result } = setup(api);
    await waitFor(() => expect(result.current.status).toBe('missing'));
    act(() => {
      result.current.setSceneStyle('toi-gian');
      result.current.setHouseType('can-ho');
    });
    act(() => result.current.save());
    await waitFor(() => expect(result.current.notice).toBe(PREREQUISITES_CONFLICT));
    await waitFor(() => expect(read).toHaveBeenCalledTimes(2));
    expect(result.current.draft).toEqual({ sceneStyle: 'toi-gian', houseType: 'can-ho' });
    await waitFor(() => expect(result.current.isSaving).toBe(false));
    act(() => result.current.save());
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(replace.mock.calls[1]?.[0]).toMatchObject({ baseVersion: 5, body: { notes: 'Người khác vừa sửa', houseType: 'can-ho' } });
  });

  it('lưu hỏng: câu lỗi, vẫn khoá', async () => {
    const { api } = fakeApi(settings, ['fail']);
    const { result } = setup(api);
    await waitFor(() => expect(result.current.status).toBe('missing'));
    act(() => {
      result.current.setSceneStyle('am-ap');
      result.current.setHouseType('khac');
    });
    act(() => result.current.save());
    await waitFor(() => expect(result.current.notice).toBe(PREREQUISITES_SAVE_ERROR));
    expect(result.current.isLocked).toBe(true);
  });

  it('không sửa được cài đặt: lưu không gửi gì, vùng tải vẫn khoá', async () => {
    const { api, replace } = fakeApi(settings);
    const { result } = setup(api, false);
    await waitFor(() => expect(result.current.status).toBe('missing'));
    act(() => {
      result.current.setSceneStyle('am-ap');
      result.current.setHouseType('khac');
    });
    act(() => result.current.save());
    expect(replace).not.toHaveBeenCalled();
    expect(result.current).toMatchObject({ canEdit: false, isLocked: true });
  });

  it('đọc hỏng: khoá, nói ra và cho thử lại', async () => {
    const { api, read } = fakeApi(settings, [], false);
    const { result } = setup(api);
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current).toMatchObject({ isLocked: true, notice: PREREQUISITES_LOAD_ERROR });
    act(() => result.current.retry());
    await waitFor(() => expect(read).toHaveBeenCalledTimes(2));
  });
});
