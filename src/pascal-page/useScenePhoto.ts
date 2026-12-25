/** GEMINI-01 — một lượt "Tạo ảnh": gửi, đổi lỗi thành câu tiếng Việt, huỷ khi đóng hộp thoại. */
import { useCallback, useEffect, useRef, useState } from 'react';

import { renderScenePhoto } from '@/api/scenePhotoClient';
import { readWireError } from '@/lib/errors/wireError';

const DISABLED = 'Tính năng tạo ảnh đang tắt trên máy chủ.';
const QUOTA = 'Hôm nay đã hết lượt tạo ảnh. Hãy quay lại vào ngày mai.';
const REJECTED = 'Máy chủ không nhận ảnh hoặc câu mô tả này. Hãy sửa câu mô tả, hoặc đóng lại và chụp góc khác.';
const REFUSED = 'AI từ chối tạo ảnh này. Hãy đổi câu mô tả, hoặc đóng lại và chụp góc khác.';
const FAILED = 'Chưa tạo được ảnh. Hãy thử lại sau giây lát.';

const messageOf = (error: unknown): string => {
  const wire = readWireError(error);
  if (wire?.code === 'DESIGN_DIRECTOR_DISABLED') return DISABLED;
  if (wire?.code === 'DESIGN_DIRECTOR_QUOTA') return QUOTA;
  if (wire?.code === 'DESIGN_DIRECTOR_PHOTO_REFUSED') return REFUSED;
  return wire?.status === 422 ? REJECTED : FAILED;
};

export interface ScenePhotoState {
  readonly working: boolean;
  readonly error: string | null;
  /** Ảnh gần nhất tạo được; lượt sau hỏng thì vẫn giữ. */
  readonly photo: Blob | null;
  readonly create: (prompt: string) => void;
}

export function useScenePhoto(projectId: string, image: Blob): ScenePhotoState {
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const request = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      request.current?.abort();
      request.current = null;
    },
    [],
  );

  const create = useCallback(
    (prompt: string) => {
      if (request.current !== null) return;
      const controller = new AbortController();
      request.current = controller;
      setWorking(true);
      setError(null);
      void renderScenePhoto({ projectId, image, prompt, signal: controller.signal })
        .then(
          (result) => {
            if (controller.signal.aborted) return;
            if (!result.ok) setError(messageOf(result.error));
            else if (result.data.size === 0 || !/^image\/(png|jpeg)$/.test(result.data.type)) setError(FAILED);
            else setPhoto(result.data);
          },
          () => {
            if (!controller.signal.aborted) setError(FAILED);
          },
        )
        .finally(() => {
          if (controller.signal.aborted) return;
          request.current = null;
          setWorking(false);
        });
    },
    [image, projectId],
  );

  return { working, error, photo, create };
}
