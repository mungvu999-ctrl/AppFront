import { render, screen } from '@testing-library/react';
import { Suspense } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { lazyScreen, preloadFirstScreen, screenPreloads } from './lazyScreens';

function Screen() {
  return <p>Nội dung màn</p>;
}

const inSuspense = (node: React.ReactNode) => <Suspense fallback={<p>Đang tải màn hình</p>}>{node}</Suspense>;

describe('lazyScreen', () => {
  it('chunk đã nạp trước thì màn vẽ ngay trong lượt đầu, không qua vỏ chờ', async () => {
    const Lazy = lazyScreen(() => Promise.resolve({ default: Screen }));
    await Lazy.preload();

    render(inSuspense(<Lazy />));

    expect(screen.getByText('Nội dung màn')).toBeInTheDocument();
    expect(screen.queryByText('Đang tải màn hình')).not.toBeInTheDocument();
  });

  it('chưa nạp trước thì đi đường cũ: vỏ chờ rồi mới tới màn', async () => {
    const load = vi.fn(() => Promise.resolve({ default: Screen }));
    const Lazy = lazyScreen(load);

    render(inSuspense(<Lazy />));

    expect(screen.getByText('Đang tải màn hình')).toBeInTheDocument();
    expect(await screen.findByText('Nội dung màn')).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(1);
  });
});

describe('screenPreloads', () => {
  it('tìm màn lười xuyên qua Suspense và phần tử bọc có nhiều con', () => {
    const Lazy = lazyScreen(() => Promise.resolve({ default: Screen }));
    const tree = (
      <div>
        <span />
        {inSuspense(<Lazy />)}
      </div>
    );

    expect(screenPreloads([null, tree])).toEqual([Lazy.preload]);
    expect(screenPreloads(<div />)).toEqual([]);
  });
});

describe('preloadFirstScreen', () => {
  it('màn công khai: chờ chunk về mới cho vẽ', async () => {
    let finish: (value: { default: typeof Screen }) => void = () => undefined;
    const Lazy = lazyScreen(() => new Promise<{ default: typeof Screen }>((resolve) => { finish = resolve; }));
    const ready = vi.fn();

    const waiting = preloadFirstScreen([inSuspense(<Lazy />)], '/login').then(ready);
    await Promise.resolve();
    expect(ready).not.toHaveBeenCalled();

    finish({ default: Screen });
    await waiting;
    expect(ready).toHaveBeenCalled();
  });

  it('màn cần phiên: nạp song song nhưng không giữ lượt vẽ', async () => {
    const load = vi.fn(() => new Promise<{ default: typeof Screen }>(() => undefined));
    const Lazy = lazyScreen(load);

    await preloadFirstScreen([inSuspense(<Lazy />)], '/projects/p1/walls');

    expect(load).toHaveBeenCalledTimes(1);
  });

  it('nạp hỏng không chặn lượt vẽ', async () => {
    const Lazy = lazyScreen(() => Promise.reject(new Error('mất mạng')));

    await expect(preloadFirstScreen([inSuspense(<Lazy />)], '/login')).resolves.toBeUndefined();
  });
});
