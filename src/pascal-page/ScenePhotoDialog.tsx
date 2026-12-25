/**
 * GEMINI-01 — hộp thoại "Tạo ảnh đẹp": ảnh vừa chụp + câu mô tả sửa được → ảnh AI tạo, trước và sau cạnh nhau.
 * Kiểu theo `ConfirmBox` (`./BackToProjectCard`): hộp thoại của app dùng token mà trang này không nạp.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { createFocusTrap } from '@/lib/input/focusTrap';

import { aiPhotoFileName, saveBlob } from './realism/snapshot';
import { PHOTO_PROMPT_MAX } from './scenePhoto';
import { useScenePhoto } from './useScenePhoto';

const FOCUS =
  'outline-2 outline-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pa-accent)]';
const BUTTON = `${FOCUS} h-9 rounded-lg border border-[var(--pa-border)] px-3 font-medium hover:bg-[var(--pa-sunken)]`;
const PRIMARY = `${FOCUS} h-9 rounded-lg bg-[var(--pa-accent)] px-3 font-medium text-[var(--pa-surface)] hover:bg-[var(--pa-accent-hover)] aria-disabled:cursor-default aria-disabled:opacity-50`;
const FRAME = 'aspect-video w-full rounded-lg border border-[var(--pa-border)] bg-[var(--pa-sunken)] object-contain';

/** URL `blob:` của ảnh, thu hồi khi đổi ảnh hoặc đóng hộp thoại. */
function useObjectUrl(blob: Blob | null): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (blob === null) return undefined;
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return url;
}

export interface ScenePhotoDialogProps {
  readonly projectId: string;
  readonly projectName?: string | undefined;
  /** Ảnh góc nhìn vừa chụp, đã là JPEG gửi được. */
  readonly image: Blob;
  readonly initialPrompt: string;
  readonly onClose: () => void;
}

export function ScenePhotoDialog({ projectId, projectName, image, initialPrompt, onClose }: ScenePhotoDialogProps) {
  const [prompt, setPrompt] = useState(initialPrompt);
  const { working, error, photo, create } = useScenePhoto(projectId, image);
  const before = useObjectUrl(image);
  const after = useObjectUrl(photo);
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const container = box.current;
    if (container === null) return undefined;
    const trap = createFocusTrap(container, { onEscape: () => close.current() });
    // Phím tắt của trình dựng nghe ở `window`: gõ trong hộp thoại không được xoá đồ hay đổi công cụ phía sau.
    const keepKeys = (event: KeyboardEvent) => event.stopPropagation();
    container.addEventListener('keydown', keepKeys);
    trap.activate();
    return () => {
      container.removeEventListener('keydown', keepKeys);
      trap.release();
    };
  }, []);

  const text = prompt.trim();
  const blocked = working || text === '';

  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-[var(--pa-overlay)] p-4">
      <div
        aria-labelledby={`${id}-title`}
        aria-modal="true"
        className="flex max-h-full w-full max-w-4xl flex-col gap-3 overflow-y-auto rounded-2xl border border-[var(--pa-border)] bg-[var(--pa-surface)] p-5 text-[14px] text-[var(--pa-text)] leading-[22px] shadow-[var(--pa-shadow-overlay)] outline-none"
        ref={box}
        role="dialog"
      >
        <h2 className="font-semibold text-[16px]" id={`${id}-title`}>
          Tạo ảnh đẹp
        </h2>
        <div className={`grid gap-3 ${photo !== null || working ? 'sm:grid-cols-2' : ''}`}>
          <figure className="flex flex-col gap-1">
            <img alt="Góc nhìn vừa chụp từ mô hình 3D" className={FRAME} src={before} />
            <figcaption className="text-[12px] text-[var(--pa-text-2)]">Trước: mô hình 3D</figcaption>
          </figure>
          {photo !== null ? (
            <figure className="flex flex-col gap-1">
              <img alt="Ảnh minh hoạ do AI tạo từ góc nhìn này" className={FRAME} src={after} />
              <figcaption className="text-[12px] text-[var(--pa-text-2)]">Sau: ảnh do AI tạo</figcaption>
            </figure>
          ) : working ? (
            <div aria-hidden="true" className={`${FRAME} animate-pulse motion-reduce:animate-none`} />
          ) : null}
        </div>
        <label className="font-medium" htmlFor={`${id}-prompt`}>
          Mô tả ảnh muốn có
        </label>
        <textarea
          className={`${FOCUS} shrink-0 rounded-lg border border-[var(--pa-border-control)] bg-[var(--pa-surface)] px-3 py-2`}
          data-autofocus=""
          id={`${id}-prompt`}
          maxLength={PHOTO_PROMPT_MAX}
          onChange={(event) => setPrompt(event.target.value)}
          readOnly={working}
          rows={3}
          value={prompt}
        />
        <div className="text-[13px] text-[var(--pa-text-2)]">
          <p>Ảnh minh hoạ do AI tạo, có thể khác bản vẽ. Mô hình 3D mới là bản đúng.</p>
          <p>Ảnh góc nhìn và câu mô tả được gửi tới Google để tạo ảnh.</p>
        </div>
        <p role="status">{working ? 'Đang tạo ảnh, có thể mất một hai phút…' : photo !== null && error === null ? 'Đã tạo xong ảnh.' : ''}</p>
        {error !== null ? (
          <p className="text-[var(--pa-danger)]" role="alert">
            {error}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          <button className={BUTTON} onClick={onClose} type="button">
            Đóng
          </button>
          {photo !== null ? (
            <button className={BUTTON} onClick={() => saveBlob(photo, aiPhotoFileName(projectName, photo.type))} type="button">
              Tải ảnh về
            </button>
          ) : null}
          {/* `aria-disabled`, không `disabled`: nút đang giữ tiêu điểm mà bị khoá thì Esc và Tab hết tác dụng. */}
          <button
            aria-disabled={blocked}
            className={PRIMARY}
            onClick={() => {
              if (!blocked) create(text);
            }}
            type="button"
          >
            {photo !== null ? 'Làm lại' : 'Tạo ảnh'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
