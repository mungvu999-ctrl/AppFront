/** @vitest-environment node */
import { describe, expect, it } from 'vitest';

import { cameraKeyAction, zoomPose, ZOOM_STEP } from './camera-keys';

const key = (
  k: string,
  mods: Partial<{ ctrlKey: boolean; metaKey: boolean; altKey: boolean }> = {},
) => ({
  key: k,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...mods,
});
const inside = (owner: boolean) => ({ closest: () => (owner ? {} : null) }) as unknown as EventTarget;

describe('3D-28: phím tắt camera', () => {
  it('mũi tên xoay, +/− phóng, Home/0 xem toàn bộ', () => {
    expect(cameraKeyAction(key('ArrowLeft'), null)).toBe('orbit-ccw');
    expect(cameraKeyAction(key('ArrowRight'), null)).toBe('orbit-cw');
    expect(cameraKeyAction(key('+'), null)).toBe('zoom-in');
    expect(cameraKeyAction(key('='), null)).toBe('zoom-in');
    expect(cameraKeyAction(key('-'), null)).toBe('zoom-out');
    expect(cameraKeyAction(key('Home'), null)).toBe('fit');
    expect(cameraKeyAction(key('0'), null)).toBe('fit');
    expect(cameraKeyAction(key('ArrowUp'), null)).toBeNull();
  });

  it('bỏ qua phím kèm Ctrl/⌘/Alt và phím gõ trong ô nhập, thanh trượt, menu', () => {
    expect(cameraKeyAction(key('+', { ctrlKey: true }), null)).toBeNull();
    expect(cameraKeyAction(key('0', { metaKey: true }), null)).toBeNull();
    expect(cameraKeyAction(key('ArrowLeft'), inside(true))).toBeNull();
    expect(cameraKeyAction(key('ArrowLeft'), inside(false))).toBe('orbit-ccw');
  });

  it('zoomPose giữ đích, kéo camera lại gần theo hệ số; trực giao co bề rộng nhìn', () => {
    const pose = {
      position: [10, 10, 10] as [number, number, number],
      target: [0, 0, 0] as [number, number, number],
      projection: 'perspective' as const,
    };
    expect(zoomPose(pose, ZOOM_STEP).position).toEqual([8, 8, 8]);
    expect(zoomPose(pose, ZOOM_STEP).target).toEqual([0, 0, 0]);
    expect(zoomPose({ ...pose, projection: 'orthographic', viewWidth: 20 }, 0.5).viewWidth).toBe(
      10,
    );
  });
});
