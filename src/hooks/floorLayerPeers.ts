/** Kênh báo "tầng vừa lưu" giữa các tab — tách khỏi `useAutosave.ts` (trần độ dài file). */

/**
 * UX-43: tab lưu xong một tầng thì báo các tab khác cùng trình duyệt — tab cũ đọc bản mới ngay,
 * không đợi người dùng sửa rồi mới gặp 409 (focus/visibilitychange không phải lúc nào cũng có).
 */
export const FLOOR_LAYER_SAVED_CHANNEL = 'floor-layer-saved';

export interface PeerSaved {
  floorId?: string;
  projectId?: string;
}

/** Một kênh cho cả tab, gửi và nghe chung: kênh không tự nhận tin của chính nó, nên tab không tự đọc lại. */
let peerChannel: BroadcastChannel | null | undefined;
export const peerListeners = new Set<(saved: PeerSaved) => void>();

export const notifyPeers = (saved: PeerSaved): void => {
  peerListeners.forEach((listener) => listener(saved));
};

export const peer = (): BroadcastChannel | null => {
  if (peerChannel === undefined) {
    peerChannel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(FLOOR_LAYER_SAVED_CHANNEL);

    if (peerChannel) {
      peerChannel.onmessage = (event: MessageEvent<PeerSaved | null>) => {
        notifyPeers(event.data ?? {});
      };
    }
  }

  return peerChannel;
};

export const announceSaved = (projectId: string, floorId: string): void => {
  peer()?.postMessage({ floorId, projectId });
};

/** Đóng kênh — chỉ cho `beforeEach` của test. */
export const closePeerChannel = (): void => {
  peerChannel?.close();
  peerChannel = undefined;
};
