/** @vitest-environment node */
import { describe, expect, it } from 'vitest';

import { millimetresPerPixel, pixels } from '@/domain/units/scale';

import type { ScaleRawSnapTarget } from './scaleCalibrationGateway';
import { imageFrameOf, type PixelPoint } from './scaleGeometry';
import {
  nearestSnapTarget,
  resolveEndpoint,
  snapRadiusPxOf,
  type EndpointSnapContext,
} from './snapEndpoint';

const at = (x: number, y: number): PixelPoint => ({ x: pixels(x), y: pixels(y) });

const corner: ScaleRawSnapTarget = {
  id: 'c',
  kind: 'wallVertex',
  xPx: pixels(100),
  yPx: pixels(100),
};
const crossing: ScaleRawSnapTarget = {
  id: 'x',
  kind: 'intersection',
  xPx: pixels(104),
  yPx: pixels(100),
};

const noSnap: EndpointSnapContext = { targets: [], radiusPx: 8, workingRatio: null };

describe('nearestSnapTarget', () => {
  it('lấy điểm gần nhất trong bán kính, bỏ điểm ngoài bán kính', () => {
    expect(nearestSnapTarget({ x: 103, y: 100 }, [corner, crossing], 8)?.id).toBe('x');
    expect(nearestSnapTarget({ x: 120, y: 100 }, [corner, crossing], 8)).toBeNull();
  });
});

describe('snapRadiusPxOf', () => {
  it('quy 8 px màn hình về px ảnh theo khung và mức phóng', () => {
    const frame = imageFrameOf({ widthPx: pixels(800), heightPx: pixels(400) } as Parameters<
      typeof imageFrameOf
    >[0]);

    // Ảnh 800 px vẽ vào khung 400 px ở zoom 1: một px màn hình là 2 px ảnh.
    expect(snapRadiusPxOf(frame, { width: 400, height: 400 }, 1)).toBe(16);
    expect(snapRadiusPxOf(frame, { width: 400, height: 400 }, 2)).toBe(8);
  });

  it('chưa đo khung thì giữ 8', () => {
    expect(snapRadiusPxOf(null, { width: 0, height: 0 }, 1)).toBe(8);
  });
});

describe('resolveEndpoint', () => {
  it('bắt vào điểm máy dò trong bán kính, kể cả khi chưa có tỷ lệ', () => {
    const resolved = resolveEndpoint(at(0, 0), at(98, 103), false, false, {
      ...noSnap,
      targets: [corner],
    });

    expect(resolved).toEqual({ point: { x: 100, y: 100 }, kind: 'wallVertex' });
  });

  it('giữ Alt thì không bắt gì', () => {
    const resolved = resolveEndpoint(at(0, 0), at(98, 103), false, true, {
      ...noSnap,
      targets: [corner],
    });

    expect(resolved).toEqual({ point: { x: 98, y: 103 }, kind: null });
  });

  it('chưa có tỷ lệ và không có điểm máy dò thì giữ nguyên con trỏ', () => {
    expect(resolveEndpoint(at(0, 0), at(37, 11), false, false, noSnap)).toEqual({
      point: { x: 37, y: 11 },
      kind: null,
    });
  });

  it('khoá trục kéo đoạn gần ngang về đúng phương ngang, giữ chiều dài', () => {
    const { point } = resolveEndpoint(at(10, 10), at(110, 14), true, true, noSnap);

    expect(point.y).toBeCloseTo(10, 6);
    expect(point.x).toBeCloseTo(10 + Math.hypot(100, 4), 6);
  });

  it('có tỷ lệ thì bắt vào lưới mm của snapToTargets', () => {
    // 10 mm/px: lưới 50 mm là 5 px ảnh, nên 23 px (230 mm) về 25 px (250 mm).
    const { point } = resolveEndpoint(at(0, 0), at(23, 0), false, false, {
      ...noSnap,
      workingRatio: millimetresPerPixel(10),
    });

    expect(point.x).toBeCloseTo(25, 6);
    expect(point.y).toBeCloseTo(0, 6);
  });
});
