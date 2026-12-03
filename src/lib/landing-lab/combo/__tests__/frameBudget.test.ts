/** @vitest-environment node */
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { FrameStore, KEY_STRIDE, keyOrder } from '../frames';
import { frameSizeFor, strideAt } from '../sources';

const flush = async (): Promise<void> => {
  for (let k = 0; k < 200; k += 1) await Promise.resolve();
};

beforeAll(() => {
  vi.stubGlobal('createImageBitmap', () => Promise.resolve({ close: () => {} }));
});

describe('welcome frame budget (PERF-08/19)', () => {
  it('background lane holds only key frames, first and last up front', () => {
    const order = keyOrder(335);
    expect(order.slice(0, 2)).toEqual([0, 334]);
    expect(order.every((i) => i % KEY_STRIDE === 0 || i === 334)).toBe(true);
    expect(order).toHaveLength(Math.ceil(335 / KEY_STRIDE) + 1);
  });

  it('demand lane fetches only the warm window, at the asked stride', async () => {
    const asked: string[] = [];
    const store = new FrameStore(
      (i) => String(i),
      200,
      () => {},
      (url) => {
        asked.push(url);
        return Promise.resolve(new Blob([url]));
      },
      1,
    );
    await flush();
    const background = asked.length;
    expect(background).toBe(keyOrder(200).length);
    store.warm(100, 112, 100, 4);
    await flush();
    const fetched = asked.slice(background).map(Number);
    expect(fetched.length).toBeGreaterThan(0);
    expect(fetched.every((i) => i >= 100 && i <= 112 && i % 4 === 0)).toBe(true);
    store.stop();
  });

  it('picks the frame set by canvas device width', () => {
    expect(frameSizeFor(780)).toBe('640');
    expect(frameSizeFor(1534)).toBe('1280');
    expect(frameSizeFor(1920)).toBe('1920');
  });

  it('fetches sparser frames while the playhead races', () => {
    expect(strideAt(0.5)).toBe(1);
    expect(strideAt(2)).toBe(2);
    expect(strideAt(1)).toBe(1);
    expect(strideAt(6)).toBe(4);
  });
});
