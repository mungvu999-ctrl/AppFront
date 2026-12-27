import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createSampleBuilding, sampleLevelId } from '@/domain/spatial/__fixtures__/sampleBuilding';
import { normalizeSpatial } from '@/domain/spatial/normalize';
import { UpdateProjectSettingsSchema } from '@/api/schemas/projectSettings';
import { SCENE_STYLE_STORAGE_KEY, SCENE_STYLES, sceneStylePreviewKey } from '@/lib/pascal/sceneStyles';
import { createPascalEditCommand } from '@/lib/pascal/fromPascal';
import { standardSceneOf } from '@/lib/pascal/sceneStandard';
import type { PascalScene } from '@/lib/pascal/types';
import type * as SceneStandard from '@/lib/pascal/sceneStandard';
import type * as AuthSession from '@/lib/auth/session';
import { setAnonymousSession, setAuthenticatedSession, setUnknownSession } from '@/lib/auth/state';
import { LIBRARY_FALLBACK_NOTICE } from '@/lib/pascal/serverLibrary';
import { sceneTrace } from '@/pascal-page/createProbe';
import { sceneRepairStore } from '@/pascal-page/sceneRepairStore';
import { useStore } from '@/store';
import type { ProjectRole } from '@/types/project';

import {
  BRIDGE_EMPTY_ERROR,
  BRIDGE_LOAD_ERROR,
  BRIDGE_NOT_FOUND_ERROR,
  BRIDGE_SAVE_BLOCKED,
  BRIDGE_OFFLINE,
  BRIDGE_SAVE_FAILED,
  BRIDGE_SESSION_ERROR,
  CONCEPT_FALLBACK_NOTICE,
  currentProjectSceneStyle,
  drawnFloorIds,
  floorChangeDroppedOf,
  isSeparateUnits,
  loginHrefOf,
  markNotBuilt,
  MASS_DELETE_TITLE,
  RELOAD_CONFIRM_TITLE,
  NOT_BUILT_KEY,
  savePascalNow,
  SESSION_LOST,
  SESSION_LOST_UNSAVED,
  undrawnFloors,
  markUndrawn,
  markSections,
  SECTION_KEY,
  UNDRAWN_KEY,
  unsavedNoticeOf,
  usePascalProjectBridge,
  withoutFloorContents,
} from '..';

const session = vi.hoisted(() => ({ ok: true }));
/** N16 giả của từng tầng (Codex P1): mã tầng → `scaleSource`; vắng = tỷ lệ đã xác nhận. */
const scaleApi = vi.hoisted(() => ({ sources: {} as Record<string, 'pipeline' | 'project_default'> }));
/** N5/N6 giả (W4a): `read` = kết quả đọc cài đặt, `puts` = các lượt PUT đã gửi. */
const settingsApi = vi.hoisted(() => ({
  read: { ok: true, data: {} } as { ok: boolean; data?: unknown; error?: unknown },
  puts: [] as unknown[],
}));
/** N47 giả (AID-01): kết quả đọc concept; mặc định Design Director tắt = không có concept → tự bày dự phòng.
 *  `delayMs` > 0: lượt đọc về sau chừng ấy ms (S2 vòng 8 — không còn đua 3 s). */
const conceptApi = vi.hoisted(() => ({
  read: { ok: true, data: { enabled: false } } as { ok: boolean; data?: unknown; error?: unknown },
  delayMs: 0,
}));
/** `gate` khác null = lượt đọc dự án treo tới khi nó về; `graphError` khác null = lượt đọc đồ thị ném nó. */
const detail = vi.hoisted(() => ({
  fail: false,
  levels: 1,
  walls: 1,
  role: 'engineer' as ProjectRole,
  gate: null as Promise<void> | null,
  graphError: null as unknown,
  graphCalls: 0,
}));
/** Kết quả `onSceneCommit` giả: `reason` khác `null` = có lời từ chối qua `onRejected`. */
const commit = vi.hoisted(() => ({
  ok: true,
  reason: null as string | null,
  unsaved: [] as string[],
  restored: {} as Record<string, unknown>,
  pending: false,
  notices: [] as string[],
  accepted: false,
  rebased: [] as unknown[],
  /** Khác `null` = cổng chặn lượt này là xoá nhiều (`validateCommit` gọi `onMassDelete`). */
  massDelete: null as string[] | null,
  confirmed: [] as (readonly string[])[],
  /** Khác `null` = lượt này vào kho kèm lệnh ấy (`onCommitted`). */
  command: null as unknown,
}));
/** PATCH tầng giả (NO-1181): `error` khác null = máy chủ từ chối. */
const floorApi = vi.hoisted(() => ({ error: null as unknown, bodies: [] as unknown[] }));
/** Phiên giả: `anonymous` = phiên đã hết giữa chừng (L3a-01). */
const auth = vi.hoisted(() => ({ anonymous: false }));
/** Bộ tự lưu tầng giả: trạng thái engine, tầng bị khối, câu khối. */
const saver = vi.hoisted(() => ({
  state: 'saved' as string,
  blocked: null as string | null,
  saveNow: { calls: 0 },
  reloaded: [] as string[],
  /** Khác `null` = lượt đọc lại tầng treo tới khi nó về; `cancelled` = câu hỏi lại sau lượt đọc trả gì. */
  reloadGate: null as Promise<void> | null,
  cancelled: [] as (boolean | undefined)[],
}));

vi.mock('@/hooks/useSession', async () => {
  const { getSession } = await vi.importActual<typeof AuthSession>('@/lib/auth/session');

  return { useSession: () => (auth.anonymous ? { ...getSession(), status: 'anonymous' as const } : getSession()) };
});
vi.mock('@/routes/sessionSetup', () => ({ startAppSession: () => Promise.resolve(session.ok) }));
vi.mock('@/api/appClient', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  createAppApiClient: () => ({
    projects: {},
    spatial: {
      readLayer: ({ floorId }: { floorId: string }) => {
        const scaleSource = scaleApi.sources[floorId];
        return Promise.resolve({
          ok: true,
          data:
            scaleSource === undefined
              ? {}
              : { scaleStatus: 'unresolved', scaleSource, level: { scaleMillimetresPerPixel: 10 } },
        });
      },
      patchFloor: ({ body }: { body: unknown }) => {
        floorApi.bodies.push(body);
        return Promise.resolve(floorApi.error === null ? { ok: true, data: {} } : { ok: false, error: floorApi.error });
      },
    },
    designConcept: {
      read: () =>
        conceptApi.delayMs > 0
          ? new Promise((resolve) => setTimeout(() => resolve(conceptApi.read), conceptApi.delayMs))
          : Promise.resolve(conceptApi.read),
    },
    projectSettings: {
      read: () => Promise.resolve(settingsApi.read),
      replace: (input: unknown) => (settingsApi.puts.push(input), Promise.resolve({ ok: true, data: {} })),
    },
  }),
  resolveUseMockApi: () => false,
}));
vi.mock('@/hooks/useAutosave', () => ({
  useFloorLayerAutosave: () => ({
    autosave: {
      subscribe: () => () => undefined,
      getState: () => saver.state,
      saveNow: () => {
        saver.saveNow.calls += 1;
        return Promise.resolve();
      },
    },
    label: saver.state === 'saved' ? 'Đã lưu lúc 10:00' : null,
    saveBlock: saver.blocked === null ? null : { kind: 'reload', message: saver.blocked, confirm: null },
    isFloorBlocked: (floorId: string) => saver.blocked !== null && floorId === 'L-1',
    reloadFloor: async (floorId: string, cancelled?: () => boolean) => {
      saver.reloaded.push(floorId);
      await saver.reloadGate;
      saver.cancelled.push(cancelled?.());
    },
  }),
}));
vi.mock('@/api/floorLayerGraph', () => ({
  readProjectDetail: async () => {
    await detail.gate;
    if (detail.fail) throw new Error('mạng hỏng');

    return { id: 'p1', name: 'Nhà mẫu' };
  },
  readProjectGraph: () => {
    detail.graphCalls += 1;
    if (detail.graphError !== null) return Promise.reject(detail.graphError);

    return Promise.resolve({
      graph: { levels: Array.from({ length: detail.levels }, () => ({})), walls: Array.from({ length: detail.walls }, () => ({})), rooms: [] },
    });
  },
  toProjectSpatial: () => ({}),
}));
vi.mock('@/store/projectHydration', () => ({
  loadProjectGraph: () => {
    /* eslint-disable-next-line local/no-direct-set -- giả lập kho vừa nạp, như `loadProjectGraph` thật */
    useStore.setState({
      spatial: normalizeSpatial(createSampleBuilding()),
      spatialLoading: false,
      userRoles: [detail.role],
    });

    return 'hydrated';
  },
}));

// Gián điệp quanh hàm thật: xem cầu trao phong cách nào cho `standardSceneOf` (cảnh chuẩn, gồm sửa cảnh).
vi.mock('@/lib/pascal/sceneStandard', async (importOriginal) => {
  const actual = await importOriginal<typeof SceneStandard>();

  return { ...actual, standardSceneOf: vi.fn(actual.standardSceneOf) };
});

/** Thư viện chung giả: `gate` khác null = lượt đọc treo tới khi gọi; về thì gộp `items` vào danh mục. */
const libraryGate = vi.hoisted(() => ({ gate: null as Promise<void> | null, items: [] as { id: string }[] }));
vi.mock('@/lib/pascal/sceneLibrary', async () => {
  const { registerServerLibrary } = await import('@/lib/pascal/furnitureCatalog');
  const ensureSceneLibrary = async () => {
    await libraryGate.gate;
    registerServerLibrary(libraryGate.items.map((item) => ({ ...item, widthMm: 1000, heightMm: 2000, depthMm: 600, modelUrl: `https://x/${item.id}.glb` })));
    return { count: libraryGate.items.length, source: 'server', version: 'lib-test' };
  };
  return { ensureSceneLibrary, ensureSceneLibraryFor: ensureSceneLibrary };
});

vi.mock('@/screens/viewer/PascalViewer/usePascalEdits', () => ({
  usePascalEdits: ({
    onRejected,
    onMassDelete,
    onUnsaved,
    onNotice,
    onCommitted,
  }: {
    onRejected: (reason: string) => void;
    onMassDelete: (request: { nodeIds: readonly string[]; reason: string }) => void;
    onUnsaved: (labels: readonly string[], restoredNodes: Readonly<Record<string, unknown>>) => void;
    onNotice: (message: string) => void;
    onCommitted: (command: unknown) => void;
  }) => ({
    hasPendingEdit: () => commit.pending,
    validateCommit: () => {
      if (commit.massDelete !== null && commit.reason !== null) onMassDelete({ nodeIds: commit.massDelete, reason: commit.reason });
      return { ok: commit.reason === null };
    },
    confirmMassDelete: (nodeIds: readonly string[]) => {
      commit.confirmed.push(nodeIds);
    },
    onSceneCommit: () => {
      if (commit.reason !== null) onRejected(commit.reason);
      // Như hook thật (V9): mọi lượt không bị từ chối đều gọi onUnsaved, kể cả danh sách rỗng.
      else onUnsaved(commit.unsaved, commit.restored);
      commit.notices.forEach(onNotice);
      if (commit.command !== null) onCommitted(commit.command);

      return Promise.resolve(commit.ok);
    },
    takeSuggestionAccepted: () => {
      const accepted = commit.accepted;

      commit.accepted = false;

      return accepted;
    },
    rebaseOnRebuilt: (scene: unknown) => {
      commit.rebased.push(scene);
    },
  }),
}));

/** Chữ các thông báo nổi đang hiện, theo thứ tự. */
const textsOf = (bridge: { readonly save?: { readonly notices: readonly { readonly text: string }[] } }): string[] =>
  bridge.save?.notices.map((item) => item.text) ?? [];

describe('usePascalProjectBridge', () => {
  beforeEach(() => {
    session.ok = true;
    scaleApi.sources = {};
    settingsApi.read = { ok: true, data: {} };
    settingsApi.puts = [];
    conceptApi.read = { ok: true, data: { enabled: false } };
    conceptApi.delayMs = 0;
    detail.fail = false;
    detail.levels = 1;
    detail.walls = 1;
    detail.role = 'engineer';
    detail.gate = null;
    detail.graphError = null;
    detail.graphCalls = 0;
    commit.ok = true;
    commit.reason = null;
    commit.unsaved = [];
    commit.restored = {};
    commit.pending = false;
    commit.notices = [];
    commit.massDelete = null;
    commit.confirmed = [];
    commit.command = null;
    floorApi.error = null;
    floorApi.bodies = [];
    auth.anonymous = false;
    saver.state = 'saved';
    saver.blocked = null;
    saver.saveNow.calls = 0;
    saver.reloaded = [];
    saver.reloadGate = null;
    saver.cancelled = [];
    /* eslint-disable-next-line local/no-direct-set -- đưa kho về rỗng giữa các bài */
    useStore.setState({ spatial: null, userRoles: [] });
  });

  it.each([
    ['hien-dai-sang', SCENE_STYLES['hien-dai-sang']],
    ['khong-co', SCENE_STYLES['am-ap']],
  ])('phong cách đã lưu "%s" đi vào standardSceneOf (lạ → mặc định)', async (stored, style) => {
    localStorage.setItem(SCENE_STYLE_STORAGE_KEY, stored);
    const { result } = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    vi.mocked(standardSceneOf).mockClear();

    await act(() => result.current.onLoad());

    expect(standardSceneOf).toHaveBeenCalledTimes(1);
    expect(standardSceneOf).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ style, furnish: 'off' }));
    localStorage.removeItem(SCENE_STYLE_STORAGE_KEY);
  });

  const wireSettings = {
    buildingType: 'residential',
    confidenceThreshold: 0.8,
    defaultScaleMmPerPx: 10,
    lengthUnit: 'mm',
    snapToleranceMm: 20,
    revision: 4,
  } as const;

  it('W4a — phong cách lưu ở dự án thắng khoá máy; N5 hỏng thì lùi về khoá máy', async () => {
    localStorage.setItem(SCENE_STYLE_STORAGE_KEY, 'go-am');
    settingsApi.read = { ok: true, data: { ...wireSettings, sceneStyle: 'toi-gian' } };
    const first = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(first.result.current.status).toBe('ready'));
    vi.mocked(standardSceneOf).mockClear();
    await act(() => first.result.current.onLoad());
    expect(standardSceneOf).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ style: SCENE_STYLES['toi-gian'], furnish: 'off' }));
    expect(currentProjectSceneStyle()?.id).toBe('toi-gian');

    settingsApi.read = { ok: false, error: new Error('403') };
    const second = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(second.result.current.status).toBe('ready'));
    vi.mocked(standardSceneOf).mockClear();
    await act(() => second.result.current.onLoad());
    expect(standardSceneOf).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ style: SCENE_STYLES['go-am'], furnish: 'off' }));
    expect(currentProjectSceneStyle()?.saveToProject).toBeUndefined();
    localStorage.removeItem(SCENE_STYLE_STORAGE_KEY);
  });

  it('bench-3d — không có concept AI: không tự bày (furnish off, QA-28); concept xong: AI quyết (off + đồ AI)', async () => {
    const result = {
      nameVi: 'Japandi',
      summaryVi: 'Gỗ sáng.',
      baseStyle: 'toi-gian',
      wall: {},
      floor: {},
      models: {},
      additions: [
        { levelId: 'L-1', roomId: 'R-1', kind: 'other', variant: 'plant', centre: { x: 100, y: 200 }, widthMm: 300, depthMm: 300, rotationDeg: 90 },
      ],
    };
    const T = '2026-11-02T01:00:00.000Z';
    conceptApi.read = {
      ok: true,
      data: { enabled: true, active: { id: 'dcn_01', suggested: true, status: 'done', createdAt: T, startedAt: T, endedAt: T, result } },
    };
    const withConcept = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(withConcept.result.current.status).toBe('ready'));
    vi.mocked(standardSceneOf).mockClear();
    await act(() => withConcept.result.current.onLoad());
    const [, options] = vi.mocked(standardSceneOf).mock.calls[0] ?? [];
    expect(options?.furnish).toBe('off');
    expect(options?.additions).toHaveLength(1);

    // Concept chưa xong (đang chạy) cũng như không có: không tự bày (QA-28: 3D = đồ của 2D).
    conceptApi.read = { ok: true, data: { enabled: true, active: { id: 'dcn_02', suggested: true, status: 'running', createdAt: T, startedAt: T } } };
    const running = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(running.result.current.status).toBe('ready'));
    vi.mocked(standardSceneOf).mockClear();
    await act(() => running.result.current.onLoad());
    expect(vi.mocked(standardSceneOf).mock.calls[0]?.[1]).toMatchObject({ furnish: 'off' });
    expect(vi.mocked(standardSceneOf).mock.calls[0]?.[1]?.additions).toBeUndefined();
  });

  const doneConcept = () => {
    const T = '2026-11-02T01:00:00.000Z';
    const result = {
      nameVi: 'Japandi',
      summaryVi: 'Gỗ sáng.',
      baseStyle: 'toi-gian',
      wall: {},
      floor: {},
      models: {},
      additions: [
        { levelId: 'L-1', roomId: 'R-1', kind: 'other', variant: 'plant', centre: { x: 100, y: 200 }, widthMm: 300, depthMm: 300, rotationDeg: 90 },
      ],
    };
    return { ok: true, data: { enabled: true, active: { id: 'dcn_01', suggested: true, status: 'done', createdAt: T, startedAt: T, endedAt: T, result } } };
  };

  it('S2 vòng 8 — concept về sau 5 s: cầu vẫn chờ (không đua 3 s), áp phong cách + đồ AI, không báo dự phòng', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      conceptApi.read = doneConcept();
      conceptApi.delayMs = 5000;
      const { result } = renderHook(() => usePascalProjectBridge('p1'));
      await act(() => vi.advanceTimersByTimeAsync(3500));
      expect(result.current.status).toBe('loading');
      await act(() => vi.advanceTimersByTimeAsync(2000));
      await waitFor(() => expect(result.current.status).toBe('ready'));
      vi.mocked(standardSceneOf).mockClear();
      await act(() => result.current.onLoad());
      const [, options] = vi.mocked(standardSceneOf).mock.calls[0] ?? [];
      expect(options?.furnish).toBe('off');
      expect(options?.additions).toHaveLength(1);
      expect(sceneTrace.state().concept).toBe('done');
      expect(textsOf(result.current)).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('v11 — concept về TRƯỚC thư viện: cầu chờ thư viện, mẫu AI (id thư viện máy chủ) vẫn đứng đầu prefer của vai', async () => {
    let open = (): void => undefined;
    libraryGate.gate = new Promise<void>((resolve) => (open = resolve));
    libraryGate.items = [{ id: 'srv-closet-v11' }];
    try {
      const concept = doneConcept();
      (concept.data.active.result as { models: Record<string, string> }).models = { closet: 'srv-closet-v11' };
      conceptApi.read = concept;
      const { result } = renderHook(() => usePascalProjectBridge('p1'));
      await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
      expect(result.current.status).toBe('loading');
      open();
      await waitFor(() => expect(result.current.status).toBe('ready'));
      vi.mocked(standardSceneOf).mockClear();
      await act(() => result.current.onLoad());
      expect(vi.mocked(standardSceneOf).mock.calls[0]?.[1]?.style?.prefer.closet).toEqual(['srv-closet-v11']);
    } finally {
      libraryGate.gate = null;
      libraryGate.items = [];
    }
  });

  it('S2 vòng 8 — đọc concept lỗi: dự phòng NGAY, có lý do, người dùng thấy thông báo', async () => {
    conceptApi.read = { ok: false, error: { kind: 'network' } };
    const { result } = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(sceneTrace.state().concept).toBe('fallback:network');
    expect(textsOf(result.current)).toEqual([CONCEPT_FALLBACK_NOTICE]);
    vi.mocked(standardSceneOf).mockClear();
    await act(() => result.current.onLoad());
    expect(vi.mocked(standardSceneOf).mock.calls[0]?.[1]).toMatchObject({ furnish: 'off' });
  });

  it.each([
    ['403 (vai chỉ đọc)', { kind: 'http', status: 403, requestId: 'r', retryable: false, raw: null }],
    ['404 (không có concept)', { kind: 'notFound', code: 'X', messageKey: 'k', params: {}, requestId: 'r', retryable: false }],
  ])('S2 vòng 8 — concept %s: như không có (none), không báo lỗi tải', async (_label, error) => {
    conceptApi.read = { ok: false, error };
    const { result } = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(sceneTrace.state().concept).toBe('none');
    expect(textsOf(result.current)).toEqual([]);
  });

  it('S2 vòng 8 — nạp dự án hỏng: nguồn concept vẫn chốt (error) để ready() không kẹt', async () => {
    sceneTrace.source('concept', 'done');
    detail.fail = true;
    const { result } = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(sceneTrace.state().concept).toBe('error');
  });

  it('S2 vòng 8 — thư viện máy chủ đọc lỗi: thông báo dự phòng; thư viện máy chủ / trống: không báo', async () => {
    const timedOut = Promise.resolve('fallback:timeout' as const);
    const failed = renderHook(() => usePascalProjectBridge('p1', undefined, undefined, timedOut));
    await waitFor(() => expect(textsOf(failed.result.current)).toEqual([LIBRARY_FALLBACK_NOTICE]));
    for (const source of ['server', 'fallback:empty'] as const) {
      const loaded = Promise.resolve(source);
      const fine = renderHook(() => usePascalProjectBridge('p1', undefined, undefined, loaded));
      await waitFor(() => expect(fine.result.current.status).toBe('ready'));
      expect(textsOf(fine.result.current)).toEqual([]);
    }
  });

  it('UX-R2: separateUnits của N5 đọc lúc nạp; vắng hay N5 hỏng thì tắt', async () => {
    settingsApi.read = { ok: true, data: { ...wireSettings, separateUnits: true } };
    const first = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(first.result.current.status).toBe('ready'));
    expect(isSeparateUnits()).toBe(true);

    settingsApi.read = { ok: false, error: new Error('403') };
    const second = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(second.result.current.status).toBe('ready'));
    expect(isSeparateUnits()).toBe(false);
  });

  it('W4a — bản xem thử của người xem trên máy này thắng phong cách dự án', async () => {
    localStorage.setItem(sceneStylePreviewKey('p1'), 'hien-dai-sang');
    settingsApi.read = { ok: true, data: { ...wireSettings, sceneStyle: 'toi-gian' } };
    const { result } = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(currentProjectSceneStyle()?.id).toBe('hien-dai-sang');
    localStorage.removeItem(sceneStylePreviewKey('p1'));
  });

  it('W4a — người xem: không có lối PUT (chỉ máy này)', async () => {
    detail.role = 'viewer';
    settingsApi.read = { ok: true, data: { ...wireSettings } };
    const { result } = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(currentProjectSceneStyle()).toStrictEqual({ projectId: 'p1', id: 'am-ap' });
  });

  it('W4a — người sửa được cài đặt: PUT đủ thân + sceneStyle, đúng revision, qua schema strict', async () => {
    settingsApi.read = { ok: true, data: { ...wireSettings, notes: 'ghi chú', sceneStyle: 'go-am' } };
    const { result } = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    await currentProjectSceneStyle()?.saveToProject?.('sang-trong-toi');

    expect(settingsApi.puts).toHaveLength(1);
    const { projectId, ...write } = settingsApi.puts[0] as { projectId: string };
    expect(projectId).toBe('p1');
    expect(UpdateProjectSettingsSchema.parse(write)).toStrictEqual({
      baseVersion: 4,
      body: {
        buildingType: 'residential',
        confidenceThreshold: 0.8,
        defaultScaleMmPerPx: 10,
        lengthUnit: 'mm',
        notes: 'ghi chú',
        sceneStyle: 'sang-trong-toi',
        snapToleranceMm: 20,
      },
    });
  });

  it('MAU-01 — màu theo hồ sơ: chưa chọn phong cách thì theo gợi ý, mặt ngoài theo hồ sơ; công tắc PUT không mang `documentLook`', async () => {
    const documentLook = { source: 'both', style: 'go-am', wallColor: '#e3c9ac', woodSlats: true, shutters: false };
    settingsApi.read = { ok: true, data: { ...wireSettings, documentLook } };
    const { result } = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    vi.mocked(standardSceneOf).mockClear();
    await act(() => result.current.onLoad());

    const style = vi.mocked(standardSceneOf).mock.calls[0]?.[1]?.style;
    expect(style).toMatchObject({ id: 'go-am', wall: { exterior: 'scene:mat_document_wall' }, families: SCENE_STYLES['go-am'].families });
    const source = currentProjectSceneStyle();
    expect(source?.documentLook).toMatchObject({ on: true, suggested: 'go-am' });

    await source?.documentLook?.save?.(false);
    const { body } = settingsApi.puts[0] as { body: Record<string, unknown> };
    expect(body).toMatchObject({ useDocumentLook: false, snapToleranceMm: 20 });
    expect(body).not.toHaveProperty('documentLook');
  });

  it('MAU-01 — đã tắt: đúng phong cách của dự án, không vật liệu hồ sơ', async () => {
    const documentLook = { source: 'text', style: 'go-am', woodSlats: false, shutters: false };
    settingsApi.read = { ok: true, data: { ...wireSettings, sceneStyle: 'toi-gian', useDocumentLook: false, documentLook } };
    const { result } = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    vi.mocked(standardSceneOf).mockClear();
    await act(() => result.current.onLoad());
    expect(standardSceneOf).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ style: SCENE_STYLES['toi-gian'] }));
    expect(currentProjectSceneStyle()?.documentLook?.on).toBe(false);
  });

  it('GEMINI-01 — concept có `look`: mặt ngoài theo AI dù công tắc hồ sơ bật hay tắt; `photoEnabled` mở nút ảnh', async () => {
    const documentLook = { source: 'both', wallColor: '#111111', woodSlats: false, shutters: false };
    const look = { wallColor: '#e3c9ac', woodColor: '#966841', woodSlats: false, shutters: false, frame: 'dark' };
    const concept = doneConcept();
    conceptApi.read = {
      ok: true,
      data: { ...concept.data, photoEnabled: true, active: { ...concept.data.active, result: { ...concept.data.active.result, look } } },
    };
    const wallColour = async (useDocumentLook: boolean) => {
      settingsApi.read = { ok: true, data: { ...wireSettings, useDocumentLook, documentLook } };
      const { result, unmount } = renderHook(() => usePascalProjectBridge('p1'));
      await waitFor(() => expect(result.current.status).toBe('ready'));
      vi.mocked(standardSceneOf).mockClear();
      await act(() => result.current.onLoad());
      const style = vi.mocked(standardSceneOf).mock.calls[0]?.[1]?.style;
      unmount();
      return style?.materials?.find((material) => material.id === 'mat_document_wall')?.material.properties.color;
    };
    expect(await wallColour(true)).toBe('#e3c9ac');
    expect(await wallColour(false)).toBe('#e3c9ac');
    expect(currentProjectSceneStyle()?.scenePhoto).toEqual({ styleLabel: 'Japandi' });
    // Công tắc hồ sơ không đổi được gì lúc này: khoá ở "bật".
    expect(currentProjectSceneStyle()?.documentLook).toEqual({ on: true });

    // Concept cũ không có `look`: như trước, theo hồ sơ; máy chủ cũ không báo `photoEnabled`: không có nút ảnh.
    conceptApi.read = concept;
    expect(await wallColour(true)).toBe('#111111');
    expect(currentProjectSceneStyle()?.scenePhoto).toBeUndefined();
  });

  it('savePascalNow: Ctrl+S cho Pascal rồi đợi đúng lượt onSave ấy (ném khi bị từ chối)', async () => {
    const { result } = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    // Thay `useSaveShortcut` + `saveNow` của editor: bắt Ctrl+S ở pha capture, gọi `onSave` ngay.
    const pascal = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.code === 'KeyS') void result.current.onSave({ nodes: {}, rootNodeIds: [] }).catch(() => undefined);
    };
    window.addEventListener('keydown', pascal, true);

    await expect(savePascalNow()).resolves.toBeUndefined();
    commit.ok = false;
    commit.reason = 'Đồ gắn trần chưa lưu được.';
    await expect(savePascalNow()).rejects.toThrow('Đồ gắn trần chưa lưu được.');
    window.removeEventListener('keydown', pascal, true);
  });

  it('sẵn sàng: tên dự án, đường về, và cảnh từ toPascal', async () => {
    const { result } = renderHook(() => usePascalProjectBridge('p1'));

    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.projectName).toBe('Nhà mẫu');
    expect(result.current.backHref).toBe('/projects/p1/floors');
    expect(result.current.readOnly).toBe(false);

    let scene: Awaited<ReturnType<typeof result.current.onLoad>> | undefined;
    await act(async () => {
      scene = await result.current.onLoad();
    });
    expect(scene).toEqual(standardSceneOf(createSampleBuilding(), { furnish: 'off' }).scene);
  });

  it('vai người xem: chỉ đọc', async () => {
    detail.role = 'viewer';
    const { result } = renderHook(() => usePascalProjectBridge('p1'));

    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.readOnly).toBe(true);
  });

  it('nạp hỏng: lỗi tiếng Việt', async () => {
    detail.fail = true;
    const { result } = renderHook(() => usePascalProjectBridge('p1'));

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.error).toBe(BRIDGE_LOAD_ERROR);
  });

  /** Lượt đọc dự án treo tới khi gọi hàm trả về. */
  const holdProjectRead = (): (() => void) => {
    let release = (): void => undefined;
    detail.gate = new Promise<void>((resolve) => {
      release = resolve;
    });

    return () => release();
  };
  /** Lỗi dây 404 — `messageOf` đổi thành `BRIDGE_NOT_FOUND_ERROR`, khác câu của lỗi mạng thường. */
  const notFound = { kind: 'http', status: 404, code: 'NOT_FOUND', requestId: 'r1', retryable: false, raw: {} };

  it('đồ thị được xin song song, không đợi lượt đọc dự án về', async () => {
    const release = holdProjectRead();
    const { result } = renderHook(() => usePascalProjectBridge('p1'));

    await waitFor(() => expect(detail.graphCalls).toBe(1));
    expect(result.current.status).toBe('loading');
    release();
    await waitFor(() => expect(result.current.status).toBe('ready'));
  });

  it('cả hai lượt đọc hỏng, đồ thị hỏng trước: lỗi dự án vẫn thắng', async () => {
    const release = holdProjectRead();
    detail.fail = true;
    detail.graphError = notFound;
    const { result } = renderHook(() => usePascalProjectBridge('p1'));

    // Đồ thị đã ném khi dự án còn treo; thiếu `catch` ở cầu thì vitest báo unhandled rejection và lượt chạy đỏ.
    await waitFor(() => expect(detail.graphCalls).toBe(1));
    release();
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.error).toBe(BRIDGE_LOAD_ERROR);
  });

  it('dự án về, đồ thị hỏng: báo lỗi của đồ thị', async () => {
    detail.graphError = notFound;
    const { result } = renderHook(() => usePascalProjectBridge('p1'));

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.error).toBe(BRIDGE_NOT_FOUND_ERROR);
  });

  it('chưa có tầng nào: trạng thái rỗng (C15)', async () => {
    detail.levels = 0;
    detail.walls = 0;
    const { result } = renderHook(() => usePascalProjectBridge('p1'));

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.error).toBe(BRIDGE_EMPTY_ERROR);
  });

  it('có tầng mà chưa có tường: vẫn mở để vẽ trong 3D (C15)', async () => {
    detail.walls = 0;
    const { result } = renderHook(() => usePascalProjectBridge('p1'));

    await waitFor(() => expect(result.current.status).toBe('ready'));
  });

  it('lượt bị từ chối: dựng lại cảnh từ kho (0 lệnh so với đồ thị); lượt hợp lệ không đặt lại', async () => {
    const applied: PascalScene[] = [];
    const { result } = renderHook(() => usePascalProjectBridge('p1', (scene) => applied.push(scene as PascalScene)));

    await waitFor(() => expect(result.current.status).toBe('ready'));
    let loaded: unknown;
    await act(async () => {
      loaded = await result.current.onLoad();
    });

    await expect(result.current.onSave({ nodes: {}, rootNodeIds: [] })).resolves.toBeUndefined();
    commit.ok = false;
    await expect(result.current.onSave({ nodes: {}, rootNodeIds: [] })).resolves.toBeUndefined();
    expect(applied).toHaveLength(0);

    commit.reason = 'Tường phải nằm trong tầng.';
    await expect(result.current.onSave({ nodes: {}, rootNodeIds: [] })).rejects.toThrow('Tường phải nằm trong tầng.');
    expect(applied).toHaveLength(1);

    const graph = useStore.getState().spatial;
    const restored = applied[0];
    if (graph === null || restored === undefined) throw new Error('thiếu kho hoặc cảnh dựng lại');
    // Sửa cảnh chốt lúc nạp: cảnh dựng lại khớp đúng cảnh lúc nạp (không chênh "sửa ma"); ngoài các món đã sửa cảnh,
    // mọi node đọc ngược khớp kho.
    expect(restored).toEqual(loaded);
    const repaired = new Set(sceneRepairStore.get().repairs.map((r) => `item_${r.furnitureId}`));
    const back = createPascalEditCommand({
      graph,
      scene: restored,
      commit: { origin: 'load', changedNodeIds: Object.keys(restored.nodes).filter((id) => !repaired.has(id)) },
      actorId: 'u1',
    });

    expect(back.ok ? null : back.error.code).toBe('PASCAL_NO_CHANGE');
  });

  describe('NO-1181 — trường tầng chờ PATCH', () => {
    const empty = { nodes: {}, rootNodeIds: [] };
    afterEach(() => {
      vi.useRealTimers();
      setUnknownSession();
    });
    const refused = (status: number) => ({ code: 'X', kind: 'http', raw: { code: 'X' }, requestId: 'r', retryable: status >= 500, status });
    const leavePage = (): boolean => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    /** Đổi tên một tầng trong 3D khi máy chủ từ chối PATCH; các lượt lưu sau không còn gì để ghi. */
    const renameRefused = async (status: number, applyScene: () => void = () => undefined) => {
      const { result, unmount } = renderHook(() => usePascalProjectBridge('p1', applyScene, () => empty as never));
      await waitFor(() => expect(result.current.status).toBe('ready'));
      const level = normalizeSpatial(createSampleBuilding()).byId[sampleLevelId(1)];
      commit.command = { changes: [{ kind: 'level', before: level, after: { ...level, name: 'Tầng trệt' } }] };
      floorApi.error = refused(status);
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      await act(() =>
        status >= 500 ? expect(result.current.onSave(empty)).rejects.toThrow(BRIDGE_SAVE_FAILED) : result.current.onSave(empty),
      );
      commit.command = null;
      commit.ok = false;
      return { result, unmount };
    };

    it('PATCH hỏng: thẻ báo thất bại, rời trang bị hỏi; lượt lưu sau không có gì để ghi vẫn gửi lại', async () => {
      const { result, unmount } = await renameRefused(500);
      expect(result.current.save?.state).toBe('saving'); // engine đang hẹn gửi lại, chưa phải "đã lưu"
      await act(() => vi.advanceTimersByTimeAsync(65_000));
      expect(result.current.save).toMatchObject({ state: 'failed', label: null });
      expect(leavePage()).toBe(true);
      await act(() => expect(result.current.onSave(empty)).rejects.toThrow(BRIDGE_SAVE_FAILED));

      floorApi.error = null;
      floorApi.bodies = [];
      await act(() => result.current.onSave(empty));
      expect(floorApi.bodies).toEqual([expect.objectContaining({ name: 'Tầng trệt' })]);
      expect(result.current.save?.state).toBe('saved');
      expect(leavePage()).toBe(false);
      await act(() => result.current.onSave(empty));
      expect(floorApi.bodies).toHaveLength(1);
      unmount();
    });

    it.each([403, 404])('máy chủ từ chối hẳn (%s): báo, bỏ thay đổi của tầng ấy, nạp lại tầng; lượt lưu sau chạy bình thường', async (status) => {
      const { result, unmount } = await renameRefused(status);
      expect(textsOf(result.current)).toEqual([floorChangeDroppedOf('Tầng trệt')]);
      expect(saver.reloaded).toEqual([sampleLevelId(1)]);
      expect(result.current.save?.state).toBe('saved');
      expect(leavePage()).toBe(false);
      await act(() => result.current.onSave(empty));
      expect(floorApi.bodies).toHaveLength(1);
      unmount();
    });

    it.each([true, false])('đọc lại tầng về chậm, có sửa mới trong lúc chờ (%s): có thì không dựng đè lên sửa ấy', async (edited) => {
      const applyScene = vi.fn();
      let arrive: () => void = () => undefined;
      saver.reloadGate = new Promise((resolve) => (arrive = resolve));
      const { unmount } = await renameRefused(403, applyScene);
      expect(saver.reloaded).toEqual([sampleLevelId(1)]);

      commit.pending = edited;
      await act(async () => arrive());

      expect(saver.cancelled).toEqual([edited]);
      expect(applyScene).toHaveBeenCalledTimes(edited ? 0 : 1);
      commit.pending = false;
      unmount();
    });

    it('sửa làm và lưu xong trong lúc đọc lại tầng: bản đọc cũ hơn không được áp', async () => {
      let arrive: () => void = () => undefined;
      saver.reloadGate = new Promise((resolve) => (arrive = resolve));
      const { unmount } = await renameRefused(403);

      act(() => useStore.getState().updateFloorMeta(sampleLevelId(1), { revision: 9 }));
      await act(async () => arrive());

      expect(saver.cancelled).toEqual([true]);
      unmount();
    });

    it('sửa của A không bao giờ gửi bằng phiên khác: hết phiên thì giữ, B vào thì bỏ và báo', async () => {
      const signIn = (id: string) => act(() => setAuthenticatedSession({ accessToken: id, expiresAt: Date.now() + 3_600_000, roles: [], user: { id } }));
      signIn('A');
      const { result, unmount } = await renameRefused(500);
      floorApi.error = null;
      floorApi.bodies = [];
      act(() => setAnonymousSession({ refreshFailed: false }));
      await act(() => expect(result.current.onSave(empty)).rejects.toThrow(BRIDGE_SAVE_FAILED));
      expect(leavePage()).toBe(true);

      signIn('B');
      await act(() => result.current.onSave(empty));
      expect(floorApi.bodies).toEqual([]);
      expect(textsOf(result.current)).toEqual([floorChangeDroppedOf('Tầng trệt')]);
      expect(leavePage()).toBe(false);
      unmount();
    });

    it('lượt lưu bị từ chối hay lớp tầng đang hỏng vẫn gửi trường tầng đang chờ', async () => {
      const { result, unmount } = await renameRefused(500);
      floorApi.bodies = [];
      commit.reason = 'Tường phải nằm trong tầng.';
      await act(() => expect(result.current.onSave(empty)).rejects.toThrow(commit.reason ?? ''));
      expect(floorApi.bodies).toHaveLength(1);

      commit.reason = null;
      commit.ok = true;
      saver.state = 'failed';
      floorApi.error = null;
      await act(() => expect(result.current.onSave(empty)).rejects.toThrow(BRIDGE_SAVE_FAILED));
      expect(floorApi.bodies).toHaveLength(2);
      expect(leavePage()).toBe(false);
      unmount();
    });
  });

  it('vừa nhận món gợi ý: dựng lại cảnh từ kho ngay để tấm viền thành mẫu thật, một lần; cảnh editor sau đó thành mốc', async () => {
    const applied: PascalScene[] = [];
    const editor = { nodes: {}, rootNodeIds: ['editor'] };
    const { result } = renderHook(() => usePascalProjectBridge('p1', (scene) => applied.push(scene as PascalScene), () => editor as never));

    await waitFor(() => expect(result.current.status).toBe('ready'));

    commit.rebased = [];
    commit.accepted = true;
    await result.current.onSave({ nodes: {}, rootNodeIds: [] });
    expect(applied).toHaveLength(1);
    expect(commit.rebased).toEqual([editor]);
    await result.current.onSave({ nodes: {}, rootNodeIds: [] });
    expect(applied).toHaveLength(1);
    expect(commit.rebased).toHaveLength(1);
  });

  it('PR 115 P2 — lượt không có gì để ghi mà hook báo túi duyệt của cảnh lệch bản lưu: vẫn dựng lại cảnh từ kho, một lần', async () => {
    const applied: PascalScene[] = [];
    const { result } = renderHook(() => usePascalProjectBridge('p1', (scene) => applied.push(scene as PascalScene), () => ({ nodes: {}, rootNodeIds: [] }) as never));

    await waitFor(() => expect(result.current.status).toBe('ready'));

    commit.ok = false;
    commit.accepted = true;
    await result.current.onSave({ nodes: {}, rootNodeIds: [] });
    expect(applied).toHaveLength(1);
    await result.current.onSave({ nodes: {}, rootNodeIds: [] });
    expect(applied).toHaveLength(1);
  });

  it('máy chủ khối tầng: "Tải lại tầng" nạp lại tầng rồi dựng lại cảnh từ kho, không nạp lại trang', async () => {
    const applied: unknown[] = [];
    saver.blocked = 'Tầng đã đổi trên máy chủ.';
    const { result } = renderHook(() => usePascalProjectBridge('p1', (scene) => applied.push(scene)));

    await waitFor(() => expect(result.current.status).toBe('ready'));
    /* eslint-disable-next-line local/no-direct-set -- tầng L-1 đang chờ lưu và bị khối */
    useStore.setState({ unsavedFloorIds: ['L-1'] });

    // C4/A2-07: tầng còn sửa chưa lưu → hỏi trước, chưa nạp gì.
    act(() => result.current.save?.onReloadFloor());
    expect(result.current.save?.confirm?.title).toBe(RELOAD_CONFIRM_TITLE);
    expect(saver.reloaded).toEqual([]);

    act(() => result.current.save?.confirm?.onCancel());
    expect(result.current.save?.confirm).toBeNull();
    expect(saver.reloaded).toEqual([]);

    act(() => result.current.save?.onReloadFloor());
    act(() => result.current.save?.confirm?.onConfirm());

    await waitFor(() => expect(applied).toHaveLength(1));
    expect(saver.reloaded).toEqual(['L-1']);
    await waitFor(() => expect(result.current.save?.notices.map((item) => item.text)).toEqual(['Tầng đã đổi trên máy chủ.']));
    /* eslint-disable-next-line local/no-direct-set -- dọn lại */
    useStore.setState({ unsavedFloorIds: [] });
  });

  it('lưu: "không có gì để ghi" là thành công, chỉ ném khi có lời từ chối', async () => {
    const { result } = renderHook(() => usePascalProjectBridge('p1'));

    await waitFor(() => expect(result.current.status).toBe('ready'));

    commit.ok = false;
    await expect(result.current.onSave({ nodes: {}, rootNodeIds: [] })).resolves.toBeUndefined();

    commit.reason = 'Đồ gắn trần chưa lưu được.';
    await expect(result.current.onSave({ nodes: {}, rootNodeIds: [] })).rejects.toThrow('Đồ gắn trần chưa lưu được.');
  });

  it('phiên hết hạn: lỗi phiên', async () => {
    session.ok = false;
    const { result } = renderHook(() => usePascalProjectBridge('p1'));

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.error).toBe(BRIDGE_SESSION_ERROR);
  });

  it('v3 V3 — lượt vào kho đợi lượt PUT; hỏng/khối thì ném cho editor, thẻ hiện trạng thái thật', async () => {
    const { result } = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    expect(result.current.save?.state).toBe('saved');
    expect(result.current.save?.label).toBe('Đã lưu lúc 10:00');
    await expect(result.current.onSave({ nodes: {}, rootNodeIds: [] })).resolves.toBeUndefined();
    expect(saver.saveNow.calls).toBe(1);

    saver.state = 'failed';
    await expect(result.current.onSave({ nodes: {}, rootNodeIds: [] })).rejects.toThrow(BRIDGE_SAVE_FAILED);

    // K-04: ngoại tuyến ≠ đã lưu; hết ngoại tuyến thì resolve lại.
    saver.state = 'offline';
    await expect(result.current.onSave({ nodes: {}, rootNodeIds: [] })).rejects.toThrow(BRIDGE_OFFLINE);
    saver.state = 'saved';
    await expect(result.current.onSave({ nodes: {}, rootNodeIds: [] })).resolves.toBeUndefined();

    saver.blocked = 'Bản vẽ đã đổi ở nơi khác.';
    /* eslint-disable-next-line local/no-direct-set -- tầng L-1 đang chờ lưu */
    useStore.setState({ unsavedFloorIds: ['L-1'] });
    await expect(result.current.onSave({ nodes: {}, rootNodeIds: [] })).rejects.toThrow(BRIDGE_SAVE_BLOCKED);

    const { result: blocked } = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(blocked.current.status).toBe('ready'));
    expect(blocked.current.save?.state).toBe('blocked');
    expect(blocked.current.save?.blockMessage).toBe('Bản vẽ đã đổi ở nơi khác.');
    /* eslint-disable-next-line local/no-direct-set -- dọn */
    useStore.setState({ unsavedFloorIds: [] });
  });

  it('v3 V3 — phần sửa chưa lưu được: một câu, mỗi nhãn một lần mỗi phiên; vai xem không có thẻ lưu', async () => {
    const { result } = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    commit.ok = false;
    commit.unsaved = ['màu sàn', 'màu tường'];
    await act(async () => {
      await result.current.onSave({ nodes: {}, rootNodeIds: [] });
    });
    expect(textsOf(result.current)).toEqual([unsavedNoticeOf(['màu sàn', 'màu tường'])]);
    expect(textsOf(result.current)).toEqual(['Chưa lưu được: màu sàn, màu tường — đã đặt về như cũ.']);

    // A5: lần sửa thứ hai vẫn được báo, không chỉ lần đầu của phiên.
    act(() => result.current.save!.dismissNotice(result.current.save!.notices[0]!.id));
    await act(async () => {
      await result.current.onSave({ nodes: {}, rootNodeIds: [] });
    });
    expect(textsOf(result.current)).toEqual(['Chưa lưu được: màu sàn, màu tường — đã đặt về như cũ.']);

    detail.role = 'viewer';
    const { result: viewer } = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(viewer.current.readOnly).toBe(true));
    expect(viewer.current.save).toBeUndefined();
  });

  it('A5 — phần chưa lưu được về như cũ trong editor MỖI lần, chỉ đụng node có phần ấy', async () => {
    const applied: { nodes: Record<string, unknown> }[] = [];
    const editor = { nodes: { door1: { id: 'door1', slots: { panel: 'x' } }, wall1: { id: 'wall1' } }, rootNodeIds: [] };
    const { result } = renderHook(() =>
      usePascalProjectBridge('p1', (scene) => applied.push(scene as { nodes: Record<string, unknown> }), () => editor),
    );
    await waitFor(() => expect(result.current.status).toBe('ready'));

    commit.unsaved = ['màu cửa'];
    commit.restored = { door1: { id: 'door1', slots: undefined } };
    for (const expected of [1, 2]) {
      await act(async () => {
        await result.current.onSave({ nodes: {}, rootNodeIds: [] });
      });
      expect(applied).toHaveLength(expected);
    }
    expect(applied[1]?.nodes).toEqual({ door1: { id: 'door1', slots: undefined }, wall1: { id: 'wall1' } });

    commit.unsaved = [];
    await act(async () => {
      await result.current.onSave({ nodes: {}, rootNodeIds: [] });
    });
    expect(applied).toHaveLength(2);
  });

  it('A3 — còn lượt sửa chờ debounce của editor thì bật hộp hỏi rời trang; hết thì thôi', async () => {
    const { result } = renderHook(() => usePascalProjectBridge('p1', undefined, () => ({ nodes: {}, rootNodeIds: [] })));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    const leave = (): boolean => {
      const event = new Event('beforeunload', { cancelable: true });

      window.dispatchEvent(event);

      return event.defaultPrevented;
    };

    expect(leave()).toBe(false);
    commit.pending = true;
    expect(leave()).toBe(true);
    commit.pending = false;
    expect(leave()).toBe(false);
  });

  it('W3e — lời báo của lượt sửa (vách mới): lên thẻ như câu chưa lưu, mỗi câu một lần mỗi phiên', async () => {
    const split = 'Phòng "Khách" có vách mới — mở màn Phòng để tách.';
    const { result } = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    commit.notices = [split];
    await act(async () => {
      await result.current.onSave({ nodes: {}, rootNodeIds: [] });
    });
    expect(textsOf(result.current)).toEqual([split]);

    act(() => result.current.save!.dismissNotice(result.current.save!.notices[0]!.id));
    commit.notices = [split, 'Phòng "Ngủ" có vách mới — mở màn Phòng để tách.'];
    await act(async () => {
      await result.current.onSave({ nodes: {}, rootNodeIds: [] });
    });
    expect(textsOf(result.current)).toEqual(['Phòng "Ngủ" có vách mới — mở màn Phòng để tách.']);
  });

  it('C1/F-01 — câu "Chưa lưu được" không bị lượt sau gỡ; nhãn mới là một thông báo riêng', async () => {
    const { result } = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    commit.unsaved = ['màu sàn'];
    await act(async () => {
      await result.current.onSave({ nodes: {}, rootNodeIds: [] });
    });
    expect(textsOf(result.current)).toEqual([unsavedNoticeOf(['màu sàn'])]);

    commit.unsaved = [];
    await act(async () => {
      await result.current.onSave({ nodes: {}, rootNodeIds: [] });
    });
    expect(textsOf(result.current)).toEqual([unsavedNoticeOf(['màu sàn'])]);

    commit.unsaved = ['kiểu cửa'];
    await act(async () => {
      await result.current.onSave({ nodes: {}, rootNodeIds: [] });
    });
    expect(textsOf(result.current)).toEqual([unsavedNoticeOf(['màu sàn']), unsavedNoticeOf(['kiểu cửa'])]);
  });

  it('C4/A2-02 — xoá nhiều: hộp xác nhận thay toast đỏ, cảnh đã xoá giữ nguyên; xác nhận thì mở cổng và lưu, không đặt lại cảnh', async () => {
    const applied: unknown[] = [];
    const { result } = renderHook(() => usePascalProjectBridge('p1', (scene) => applied.push(scene)));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    const deleted = { nodes: { a: {} }, rootNodeIds: ['a'] };
    commit.ok = false;
    commit.reason = 'Thay đổi này xoá 5 trong 10 đối tượng của một tầng nên phải được xác nhận trước.';
    commit.massDelete = ['n1', 'n2', 'n3', 'n4', 'n5'];
    await act(async () => {
      await expect(result.current.onSave(deleted)).rejects.toThrow(commit.reason ?? '');
    });
    expect(result.current.save?.confirm?.title).toBe(MASS_DELETE_TITLE);
    expect(textsOf(result.current)).toEqual([]);
    // Đang chờ hỏi: không đặt cảnh về kho (cả mô hình từng nháy hai lần — về rồi lại xoá).
    expect(applied).toHaveLength(0);

    commit.ok = true;
    commit.reason = null;
    commit.massDelete = null;
    await act(async () => {
      result.current.save?.confirm?.onConfirm();
      await Promise.resolve();
    });
    expect(commit.confirmed).toEqual([['n1', 'n2', 'n3', 'n4', 'n5']]);
    expect(applied).toHaveLength(0);
    expect(result.current.save?.confirm).toBeNull();
    await waitFor(() => expect(saver.saveNow.calls).toBe(1));
  });

  it('C4/A2-02 — xoá nhiều rồi Huỷ: cảnh đặt về kho', async () => {
    const applied: unknown[] = [];
    const { result } = renderHook(() => usePascalProjectBridge('p1', (scene) => applied.push(scene)));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    commit.ok = false;
    commit.reason = 'Thay đổi này xoá 5 trong 10 đối tượng của một tầng nên phải được xác nhận trước.';
    commit.massDelete = ['n1', 'n2', 'n3', 'n4', 'n5'];
    await act(async () => {
      await expect(result.current.onSave({ nodes: { a: {} }, rootNodeIds: ['a'] })).rejects.toThrow(commit.reason ?? '');
    });
    act(() => result.current.save?.confirm?.onCancel());
    expect(result.current.save?.confirm).toBeNull();
    expect(applied).toHaveLength(1);
  });

  it('K5/A2-06 — mất mạng là trạng thái riêng, không phải "đang lưu"', async () => {
    saver.state = 'offline';
    const { result } = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    expect(result.current.save?.state).toBe('offline');
  });

  it('L3a-01 — phiên hết giữa chừng: báo ngay, nói rõ chưa lưu, có đường đăng nhập lại về đúng 3D', async () => {
    const { result, rerender } = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    auth.anonymous = true;
    rerender();
    expect(result.current.save?.state).toBe('session');
    expect(result.current.save?.blockMessage).toBe(SESSION_LOST);
    expect(result.current.save?.loginHref).toBe(loginHrefOf('p1'));
    expect(loginHrefOf('p1')).toBe('/login?next=%2Fprojects%2Fp1%2F3d');

    saver.state = 'failed';
    rerender();
    expect(result.current.save?.blockMessage).toBe(SESSION_LOST_UNSAVED);
  });

  it('N1 — lượt bị từ chối: lý do lên thẻ dạng cảnh báo, không im lặng "đã lưu"', async () => {
    const { result } = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    commit.ok = false;
    commit.reason = 'Món đồ này đã có trong bản vẽ.';
    await act(async () => {
      await expect(result.current.onSave({ nodes: {}, rootNodeIds: [] })).rejects.toThrow(commit.reason ?? '');
    });
    expect(result.current.save?.notices).toMatchObject([{ text: 'Món đồ này đã có trong bản vẽ.', tone: 'alert' }]);

    // Câu báo thường đến sau là mục riêng, giọng `info` — không bị nhuộm đỏ vì dính câu lỗi.
    commit.reason = null;
    commit.unsaved = ['màu sàn'];
    await act(async () => {
      await result.current.onSave({ nodes: {}, rootNodeIds: [] });
    });
    expect(result.current.save?.notices.map((item) => item.tone)).toEqual(['alert', 'info']);
  });

  it('Codex P1 — tầng chưa có tỷ lệ: không dựng nội dung trong 3D, tầng vẫn còn; tỷ lệ máy đo vẫn dựng', async () => {
    scaleApi.sources = { [sampleLevelId(1)]: 'project_default', [sampleLevelId(2)]: 'pipeline' };
    const { result } = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    let scene: Awaited<ReturnType<typeof result.current.onLoad>> | undefined;
    await act(async () => {
      scene = await result.current.onLoad();
    });
    const sample = createSampleBuilding();
    const hidden = new Set([sampleLevelId(1)]);
    expect(scene).toEqual(markNotBuilt(standardSceneOf(withoutFloorContents(sample, hidden), { furnish: 'off' }).scene, hidden));
    // UX-R2 K36: danh sách tầng của editor đọc dấu này để ghi "Chưa dựng".
    const notBuilt = (levelId: string) =>
      (scene?.nodes[`level_${levelId}`] as { metadata?: Record<string, unknown> } | undefined)?.metadata?.[NOT_BUILT_KEY];
    expect(notBuilt(sampleLevelId(1))).toBe(true);
    expect(notBuilt(sampleLevelId(0))).toBeUndefined();
    expect(scene).not.toEqual(standardSceneOf(sample).scene);
  });

  it('Codex P1 — mọi tầng chưa có tỷ lệ: cảnh trống nhưng vẫn mở (không báo lỗi nạp)', async () => {
    const sample = createSampleBuilding();
    scaleApi.sources = Object.fromEntries(sample.levels.map((level) => [level.id, 'project_default' as const]));
    const { result } = renderHook(() => usePascalProjectBridge('p1'));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    let scene: Awaited<ReturnType<typeof result.current.onLoad>> | undefined;
    await act(async () => {
      scene = await result.current.onLoad();
    });
    const empty = withoutFloorContents(sample, new Set(sample.levels.map((level) => level.id)));
    expect(empty.levels).toHaveLength(sample.levels.length);
    expect([empty.walls, empty.openings, empty.rooms, empty.furniture].every((list) => list.length === 0)).toBe(true);
    expect(scene).toEqual(markNotBuilt(standardSceneOf(empty).scene, new Set(sample.levels.map((level) => level.id))));
  });
});

describe('withoutFloorContents', () => {
  it('bỏ tường, ô mở trên tường ấy, phòng, đồ, trục, kích thước, ghi chú của tầng; giữ tầng và tầng khác', () => {
    const sample = createSampleBuilding();
    const hidden = sampleLevelId(0);
    const graph = withoutFloorContents(sample, new Set([hidden]));
    const hiddenWalls = new Set(sample.walls.filter((wall) => wall.levelId === hidden).map((wall) => wall.id));

    expect(graph.levels).toEqual(sample.levels);
    expect(graph.walls).toEqual(sample.walls.filter((wall) => wall.levelId !== hidden));
    expect(graph.openings).toEqual(sample.openings.filter((opening) => !hiddenWalls.has(opening.wallId)));
    expect(graph.rooms.some((room) => room.levelId === hidden)).toBe(false);
    expect(graph.furniture.some((item) => item.levelId === hidden)).toBe(false);
    expect(graph.dimensions.some((item) => item.levelId === hidden)).toBe(false);
    expect(graph.axes.some((item) => item.levelId === hidden)).toBe(false);
    expect(graph.notes.some((note) => hiddenWalls.has(note.entityId as never))).toBe(false);
    expect(withoutFloorContents(sample, new Set())).toBe(sample);
  });
});

describe('undrawnFloors (U52, BUG-03)', () => {
  const graph = (levels: string[], walls: string[] = []) =>
    ({ levels: levels.map((id) => ({ id })), walls: walls.map((levelId) => ({ levelId })), rooms: [] }) as unknown as Parameters<
      typeof undrawnFloors
    >[1];

  it('dòng thêm chỉ cho tầng không có trong cảnh, tầng cao ở trên', () => {
    const floors = [
      { id: 'a', name: 'Tầng 1', order: 0 },
      { id: 'b', name: 'Tầng 2', order: 1 },
      { id: 'c', name: 'Tầng 3', order: 2 },
    ];
    expect(undrawnFloors(floors, graph(['a'], ['a']))).toEqual({ names: ['Tầng 3', 'Tầng 2'], levelIds: new Set() });
    expect(undrawnFloors(floors, graph(['a', 'b', 'c'], ['a', 'b', 'c'])).names).toEqual([]);
  });

  it('ghép theo id: tầng trùng tên không đánh dấu lẫn, tầng trống trong cảnh không thành dòng thứ hai', () => {
    const floors = [
      { id: 'g', name: 'Tầng trệt', order: 0, drawings: [{}] },
      { id: 'g2', name: 'Tầng trệt', order: 1, drawings: [] },
      { id: 'h', name: 'Tầng hầm', order: -1, drawings: [] },
    ];
    // `g` có tường; `h` có trong cảnh nhưng trống; `g2` không có trong cảnh.
    const result = undrawnFloors(floors, graph(['g', 'h'], ['g']));
    expect(result.names).toEqual(['Tầng trệt']);
    expect([...result.levelIds]).toEqual(['h']);
  });

  it('tầng đã tải bản vẽ (cùng nguồn bước Tải bản vẽ) không ghi "Chưa có bản vẽ" dù chưa có tường', () => {
    const floors = [{ id: 'a', name: 'Tầng 1', order: 0, drawings: [{}] }];
    expect(undrawnFloors(floors, graph(['a']))).toEqual({ names: [], levelIds: new Set() });
  });

  it('NO-482: bỏ dòng mặt cắt', () => {
    const floors = [
      { id: 'a', name: 'Tầng 1', order: 0 },
      { id: 's', isSection: true, name: 'Mặt cắt A-A', order: 3 },
    ];
    expect(undrawnFloors(floors, graph([])).names).toEqual(['Tầng 1']);
  });

  it('markUndrawn gắn dấu lên node tầng theo id', () => {
    const scene = { nodes: { level_h: { id: 'level_h', type: 'level', metadata: {} } }, rootNodeIds: [] } as unknown as Parameters<
      typeof markUndrawn
    >[0];
    const marked = markUndrawn(scene, new Set(['h']));
    expect((marked.nodes['level_h' as never] as { metadata: Record<string, unknown> }).metadata[UNDRAWN_KEY]).toBe(true);
    expect(markUndrawn(scene, new Set())).toBe(scene);
  });

  it('markSections gắn dấu mặt cắt lên node tầng theo id', () => {
    const scene = { nodes: { level_s: { id: 'level_s', type: 'level', metadata: {} } }, rootNodeIds: [] } as unknown as Parameters<
      typeof markSections
    >[0];
    const marked = markSections(scene, new Set(['s']));
    expect((marked.nodes['level_s' as never] as { metadata: Record<string, unknown> }).metadata[SECTION_KEY]).toBe(true);
  });
});

describe('drawnFloorIds (UX-32)', () => {
  it('counts a floor as drawn only when it has a wall or a room', () => {
    const drawn = drawnFloorIds({
      walls: [{ levelId: 'f0' }],
      rooms: [{ levelId: 'f1' }],
    } as unknown as Parameters<typeof drawnFloorIds>[0]);
    expect([...drawn].sort()).toEqual(['f0', 'f1']);
    expect(drawn.has('f2')).toBe(false);
  });
});
