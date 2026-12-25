/**
 * GEMINI-01 — phần không giao diện của nút "Tạo ảnh đẹp": chụp góc đang nhìn bằng lệnh chụp của Pascal, tìm phòng
 * đang đứng, viết sẵn câu mô tả. Chỉ nhập KIỂU của Pascal (vitest không nạp được gói chưa dựng).
 */
import type { emitter as pascalEmitter } from '@pascal-app/core';

import { pointInPolygon, type Polygon } from './realism/roomLights';

/** Cạnh dài của ảnh gửi đi. */
export const PHOTO_MAX_EDGE = 1536;
/** Trần độ dài câu mô tả của máy chủ. */
export const PHOTO_PROMPT_MAX = 1000;
/** Chờ ảnh chụp tối đa chừng này; quá thì báo hỏng. */
export const SHOT_TIMEOUT_MS = 30_000;
const SHOT_REQUEST_PREFIX = 'appfront-scene-photo-';

export interface PhotoShot {
  readonly blob: Blob;
  /** Vị trí mắt máy ảnh lúc chụp (m). */
  readonly position: readonly [number, number, number];
}

let shotCount = 0;
let waiting: { readonly requestId: string; readonly settle: (shot: PhotoShot | null) => void } | null = null;

/** Chụp khung đang nhìn (cảnh thôi, không có thanh công cụ hay nhãn). Ném khi hỏng, ảnh rỗng hoặc quá giờ. */
export function captureView(bus: Pick<typeof pascalEmitter, 'emit' | 'on' | 'off'>, projectId: string): Promise<PhotoShot> {
  shotCount += 1;
  const requestId = `${SHOT_REQUEST_PREFIX}${shotCount}`;
  return new Promise((resolve, reject) => {
    const settle = (shot: PhotoShot | null) => {
      clearTimeout(timer);
      bus.off('snapshot:capture-failed', onFailed);
      waiting = null;
      if (shot === null || shot.blob.size === 0) reject(new Error('scene capture failed'));
      else resolve(shot);
    };
    const onFailed = (failure: { requestId: string }) => {
      if (failure.requestId === requestId) settle(null);
    };
    const timer = setTimeout(() => settle(null), SHOT_TIMEOUT_MS);
    waiting = { requestId, settle };
    bus.on('snapshot:capture-failed', onFailed);
    bus.emit('camera-controls:generate-thumbnail', { projectId, requestId, captureMode: 'viewport' });
  });
}

/** `onThumbnailCapture` của trang đưa ảnh vào đây trước; `true` = ảnh của nút này, đừng tải về máy. */
export function takePhotoShot(blob: Blob, camera: { readonly requestId?: string | undefined; readonly position: PhotoShot['position'] }): boolean {
  if (camera.requestId?.startsWith(SHOT_REQUEST_PREFIX) !== true) return false;
  if (camera.requestId === waiting?.requestId) waiting.settle({ blob, position: camera.position });
  return true;
}

/** Mắt cao hơn sàn quá chừng này (m) là đang nhìn từ trên xuống, không phải đứng trong phòng. */
const ROOM_HEIGHT = 3;

export interface RoomFootprint {
  readonly name: string;
  readonly polygon: Polygon;
  readonly floorY: number;
}

/** Tên phòng chứa vị trí máy ảnh; `null` = đang đứng ngoài. */
export const roomNameAt = ([x, y, z]: PhotoShot['position'], rooms: readonly RoomFootprint[]): string | null =>
  rooms.find(({ polygon, floorY }) => y >= floorY && y <= floorY + ROOM_HEIGHT && pointInPolygon(x, z, polygon))?.name ?? null;

/** Câu mô tả điền sẵn, người dùng sửa được. */
export const photoPromptOf = (roomName: string | null, styleLabel: string): string =>
  `${roomName ?? 'Mặt ngoài nhà'}, phong cách ${styleLabel}, ánh sáng ban ngày tự nhiên, vật liệu rõ vân, như ảnh chụp thật.`.slice(0, PHOTO_PROMPT_MAX);
