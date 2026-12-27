/** Sổ saver lớp tầng: kiểu, chủ của sổ và câu báo — tách khỏi `useAutosave.ts` (trần độ dài file). */
import type { ApiClient } from '@/api/client';
import { getSessionSnapshot } from '@/lib/auth/state';
import type { AutosaveEngine } from '@/lib/autosave/createAutosave';
import type { FloorLayerSaver } from '@/lib/autosave/spatialLayerSave';

import type { RootState } from '../store';

export type SpatialClient = Pick<ApiClient, 'spatial'>;

export interface SaverBook {
  readonly userId: string;
  readonly projectId: string;
  readonly engine: AutosaveEngine;
  readonly reloadErrors: Map<string, string>;
  readonly listeners: Set<() => void>;
  readonly stops: Array<() => void>;
  /** Còn sửa chưa gửi, kể cả sửa xảy ra trước khi ống gắn. */
  readonly hasPending: () => boolean;
  /**
   * Mốc so cho những sửa xảy ra trước khi ống nạp xong: đồ thị lúc mở sổ, dời theo mỗi lượt
   * nạp máy chủ (NO-359 — không thì lượt nạp ấy bị tính là sửa, sinh một PUT thừa).
   */
  opened: RootState['spatial'];
  saver: FloorLayerSaver | null;
  api: SpatialClient | null;
  /**
   * Bản cuối của dự án này khi kho đã rời sang dự án khác (cổng nạp ghi kho TRƯỚC khi hook
   * khoá mới gắn) — lượt xả lúc đóng sổ đọc lớp và revision từ đây (review F-04x-1 P2-1).
   */
  departed: Pick<RootState, 'spatial' | 'floorMeta'> | null;
  version: number;
  disposed: boolean;
  /** Đã báo "chưa lưu được" cho lần mất phiên này. */
  warned: boolean;
}

const currentUserId = (): string => getSessionSnapshot().user?.id ?? '';

export const isSameUser = ({ userId }: Pick<SaverBook, 'userId'>): boolean => currentUserId() === userId;

/** Phiên đã hết mà chưa ai khác vào: sửa của sổ được giữ, chờ đúng người ấy đăng nhập lại. */
export const isSignedOut = (book: Pick<SaverBook, 'userId'>): boolean => currentUserId() === '' && !isSameUser(book);

export const RELOAD_FAILED = 'Không tải lại được tầng này. Thử lại sau.';
export const SAVE_UNAVAILABLE = 'Không lưu được thay đổi của tầng này.';
/** Toast khi rời dự án mà lượt gửi phần sửa cuối của nó hỏng hẳn. */
export const DEPARTED_SAVE_FAILED = 'Thay đổi cuối ở dự án vừa rời chưa lưu được. Mở lại dự án đó để kiểm tra.';
/** Toast sau "Tải lại" ở dải xung đột: sửa cục bộ (vd. duyệt tường) đã bị bỏ — `vi.json` `floorLayerSave.reloadDiscarded`. */
export const FLOOR_LAYER_RELOAD_DISCARDED = 'Đã tải lại bản mới nhất của tầng; các thay đổi chưa lưu đã bị bỏ.';
/** Toast khi quay lại tab mà tầng đã được sửa ở nơi khác (U14): kho nạp bản mới, không đợi 409. */
export const FLOOR_LAYER_UPDATED_ELSEWHERE = 'Tầng này vừa được sửa ở nơi khác. Đã cập nhật bản mới nhất.';
/** Toast khi mở lại dự án mà phần sửa cuối của lần trước vẫn chưa gửi được: đồ thị vừa nạp chưa có nó. */
export const DEPARTED_STILL_SENDING =
  'Thay đổi cuối của bạn ở dự án này chưa lên được máy chủ nên chưa hiện ở đây. Đang gửi lại; đợi một lát rồi hãy sửa tiếp.';
