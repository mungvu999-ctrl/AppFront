import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SCENE_STYLE_STORAGE_KEY, SCENE_STYLES, sceneStylePreviewKey } from '@/lib/pascal/sceneStyles';

import type { ProjectDesignConcept, ProjectSceneStyle } from '../bridge';
import { CONCEPT_FAILED, CONCEPT_POLL_MS, CONCEPT_WORKING, SceneStyleCard } from '../SceneStyleCard';

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');

describe('SceneStyleCard', () => {
  beforeEach(() => localStorage.clear());

  it('năm phong cách, phong cách đang dùng được đánh dấu', () => {
    render(<SceneStyleCard flushAutosaves={vi.fn()} reload={vi.fn()} saveNow={vi.fn()} source={{ projectId: 'p1', id: 'go-am' }} />);

    const buttons = screen.getByRole('list', { name: 'Danh sách phong cách' }).querySelectorAll('button');
    expect([...buttons].map((b) => b.textContent)).toEqual(Object.values(SCENE_STYLES).map((s) => s.label));
    expect(screen.getByRole('button', { pressed: true }).textContent).toBe(SCENE_STYLES['go-am'].label);
    expect(screen.getByText('Mô hình sẽ dựng lại vài giây')).toBeTruthy();
  });

  it('W4a — không sửa được cài đặt: chỉ máy này (khoá riêng dự án), rồi Pascal lưu → xả tự lưu → nạp lại', async () => {
    const calls: string[] = [];
    const saveNow = vi.fn(() => {
      calls.push(`save:${localStorage.getItem(sceneStylePreviewKey('p1'))}`);
      return Promise.resolve();
    });
    const flushAutosaves = vi.fn(() => (calls.push('flush'), Promise.resolve()));
    const reload = vi.fn(() => calls.push('reload'));
    render(<SceneStyleCard flushAutosaves={flushAutosaves} reload={reload} saveNow={saveNow} source={{ projectId: 'p1', id: 'am-ap' }} />);

    expect(screen.getByText('Chỉ áp dụng trên máy này')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: SCENE_STYLES['toi-gian'].label }));

    await waitFor(() => expect(calls).toEqual(['save:toi-gian', 'flush', 'reload']));
    expect(localStorage.getItem(SCENE_STYLE_STORAGE_KEY)).toBeNull();
  });

  it('W4a — sửa được cài đặt: PUT vào dự án trước, bỏ bản xem thử, rồi lưu → xả → nạp lại; không có câu "máy này"', async () => {
    localStorage.setItem(sceneStylePreviewKey('p1'), 'go-am');
    const calls: string[] = [];
    const saveToProject = vi.fn((id: string) => (calls.push(`put:${id}`), Promise.resolve()));
    render(
      <SceneStyleCard
        flushAutosaves={() => (calls.push('flush'), Promise.resolve())}
        reload={() => calls.push('reload')}
        saveNow={() => (calls.push('save'), Promise.resolve())}
        source={{ projectId: 'p1', id: 'am-ap', saveToProject }}
      />,
    );

    expect(screen.queryByText('Chỉ áp dụng trên máy này')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: SCENE_STYLES['sang-trong-toi'].label }));

    await waitFor(() => expect(calls).toEqual(['put:sang-trong-toi', 'save', 'flush', 'reload']));
    expect(localStorage.getItem(sceneStylePreviewKey('p1'))).toBeNull();
  });

  describe('MAU-01 — mặt ngoài theo hồ sơ', () => {
    const show = (documentLook: ProjectSceneStyle['documentLook'], calls: string[] = []) =>
      render(
        <SceneStyleCard
          flushAutosaves={() => (calls.push('flush'), Promise.resolve())}
          reload={() => calls.push('reload')}
          saveNow={() => (calls.push('save'), Promise.resolve())}
          source={{ projectId: 'p1', id: 'am-ap', ...(documentLook === undefined ? {} : { documentLook }) }}
        />,
      );

    it('hồ sơ không có màu: không có công tắc', () => {
      show(undefined);
      expect(screen.queryByRole('button', { name: /theo hồ sơ/ })).toBeNull();
    });

    it('đang bật: bấm thì ghi tắt, rồi lưu → xả → nạp lại; phong cách gợi ý được đánh dấu', async () => {
      const calls: string[] = [];
      show({ on: true, suggested: 'go-am', save: (on) => (calls.push(`put:${String(on)}`), Promise.resolve()) }, calls);
      expect(screen.getByRole('button', { name: `${SCENE_STYLES['go-am'].label} (gợi ý từ hồ sơ)` })).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: 'Mặt ngoài theo hồ sơ: bật' }));
      await waitFor(() => expect(calls).toEqual(['put:false', 'save', 'flush', 'reload']));
    });

    it('ghi hỏng: báo lỗi, không nạp lại; không có quyền: nút tắt', async () => {
      const calls: string[] = [];
      const { unmount } = show({ on: false, save: () => Promise.reject(new Error('409')) }, calls);
      fireEvent.click(screen.getByRole('button', { name: 'Mặt ngoài theo hồ sơ: tắt' }));
      expect((await screen.findByRole('alert')).textContent).toContain('Chưa lưu được');
      expect(calls).toEqual([]);
      unmount();

      show({ on: true });
      expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Mặt ngoài theo hồ sơ: bật' }).disabled).toBe(true);
    });
  });

  it('W4a — PUT hỏng (vd. 409): không lưu, không nạp lại, báo lỗi', async () => {
    const reload = vi.fn();
    const saveNow = vi.fn();
    render(
      <SceneStyleCard
        flushAutosaves={vi.fn()}
        reload={reload}
        saveNow={saveNow}
        source={{ projectId: 'p1', id: 'am-ap', saveToProject: () => Promise.reject(new Error('409')) }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: SCENE_STYLES['go-am'].label }));

    expect((await screen.findByRole('alert')).textContent).toContain('Chưa lưu được');
    expect(saveNow).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it('lưu hỏng: không nạp lại, báo lỗi, mở lại nút', async () => {
    const reload = vi.fn();
    render(
      <SceneStyleCard
        flushAutosaves={vi.fn()}
        reload={reload}
        saveNow={() => Promise.reject(new Error('x'))}
        source={{ projectId: 'p1', id: 'am-ap' }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: SCENE_STYLES['go-am'].label }));

    expect((await screen.findByRole('alert')).textContent).toContain('Chưa lưu được');
    expect(reload).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: SCENE_STYLES['go-am'].label }).hasAttribute('disabled')).toBe(false);
  });

  it('V11 — menu mở thì chip trợ giúp "?" ẩn (không đè mục đầu "Ấm áp")', () => {
    const rule = /([^{}]*\.appfront-canvas-help)\s*\{\s*visibility:\s*hidden/.exec(read('../pascal.css'));
    expect(rule).not.toBeNull();
    const selector = rule![1]!.replace(/\/\*[\s\S]*?\*\//g, '').trim();
    expect(read('../upstream/components/canvas-help.tsx')).toContain('className="appfront-canvas-help ');

    const { container } = render(
      <>
        <SceneStyleCard flushAutosaves={vi.fn()} reload={vi.fn()} saveNow={vi.fn()} source={{ projectId: 'p1', id: 'go-am' }} />
        <div className="appfront-canvas-help" data-testid="chip" />
      </>,
    );
    const chip = screen.getByTestId('chip');
    expect(document.querySelector(selector)).toBeNull();
    container.querySelector('details')!.open = true;
    expect(document.querySelector(selector)).toBe(chip);
    fireEvent.click(screen.getByRole('button', { name: SCENE_STYLES['am-ap'].label }));
  });

  describe('AID-01 — AI phong cách', () => {
    const createdAt = '2026-11-02T01:00:00.000Z';
    const conceptOf = (over: Partial<ProjectDesignConcept> = {}): ProjectDesignConcept => ({
      state: { enabled: true, suggestedStyleId: 'japandi' },
      select: vi.fn(),
      read: vi.fn(),
      ...over,
    });

    it('bật: "AI đề xuất" đứng đầu rồi 12 kiểu, không còn 5 kiểu cũ', () => {
      render(
        <SceneStyleCard
          flushAutosaves={vi.fn()}
          reload={vi.fn()}
          saveNow={vi.fn()}
          source={{ projectId: 'p1', id: 'am-ap', designConcept: conceptOf() }}
        />,
      );
      const labels = [...screen.getByRole('list', { name: 'Danh sách phong cách' }).querySelectorAll('button')].map(
        (b) => b.textContent,
      );
      expect(labels[0]).toBe('AI đề xuất cho căn này: Japandi');
      expect(labels).toHaveLength(13);
      expect(labels).toContain('Hiện đại tối giản');
      expect(labels).not.toContain(SCENE_STYLES['am-ap'].label);
    });

    it('chọn kiểu đang chạy → dòng chờ, thăm dò N47 tới khi xong → lưu → xả → nạp lại', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const calls: string[] = [];
      const running = { id: 'dcn_1', styleId: 'rustic', suggested: false, status: 'running', createdAt, startedAt: createdAt } as const;
      const read = vi
        .fn()
        .mockResolvedValueOnce({ enabled: true, active: running })
        .mockResolvedValueOnce({
          enabled: true,
          active: { ...running, status: 'done', endedAt: createdAt, result: {} },
        });
      const select = vi.fn((styleId: string | undefined) => (calls.push(`select:${String(styleId)}`), Promise.resolve(running)));
      render(
        <SceneStyleCard
          flushAutosaves={() => (calls.push('flush'), Promise.resolve())}
          reload={() => calls.push('reload')}
          saveNow={() => (calls.push('save'), Promise.resolve())}
          source={{ projectId: 'p1', id: 'am-ap', designConcept: conceptOf({ read, select }) as ProjectDesignConcept }}
        />,
      );

      fireEvent.click(screen.getByRole('button', { name: 'Rustic' }));
      expect(await screen.findByText(CONCEPT_WORKING)).toBeTruthy();
      await vi.advanceTimersByTimeAsync(CONCEPT_POLL_MS * 2);
      await waitFor(() => expect(calls).toEqual(['select:rustic', 'save', 'flush', 'reload']));
      expect(read).toHaveBeenCalledTimes(2);
      vi.useRealTimers();
    });

    it('"AI đề xuất" gửi không kiểu; N48 hỏng → câu nhẹ, không nạp lại', async () => {
      const reload = vi.fn();
      const select = vi.fn(() => Promise.reject(new Error('503')));
      render(
        <SceneStyleCard
          flushAutosaves={vi.fn()}
          reload={reload}
          saveNow={vi.fn()}
          source={{ projectId: 'p1', id: 'am-ap', designConcept: conceptOf({ select }) }}
        />,
      );

      fireEvent.click(screen.getByRole('button', { name: 'AI đề xuất cho căn này: Japandi' }));
      expect(await screen.findByText(CONCEPT_FAILED)).toBeTruthy();
      expect(select).toHaveBeenCalledWith(undefined);
      expect(reload).not.toHaveBeenCalled();
    });
  });
});
