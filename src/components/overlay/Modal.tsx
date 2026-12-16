import React, { createContext, useContext, useEffect, useRef, forwardRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from '../motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Z_INDEX } from '../../lib/zIndex';
import { DURATION, EASE } from '../../lib/motion';
import { useShortcut } from '../../hooks/useShortcut';
import { createFocusTrap } from '../../lib/input/focusTrap';
import { Button } from '../ui/Button';
import { IconButton } from '../ui/IconButton';

// ─── Context ──────────────────────────────────────────────────────────────────

interface ModalContextValue {
  onClose: () => void;
  titleId: string;
}

const ModalContext = createContext<ModalContextValue | null>(null);

function useModalContext(name: string) {
  const ctx = useContext(ModalContext);
  if (!ctx) throw new Error(`<${name}> phải dùng bên trong <Modal.Root>`);
  return ctx;
}

// ─── Modal.Root ───────────────────────────────────────────────────────────────

export interface ModalRootProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** Chiều rộng: 480 (nhỏ) | 560 (vừa) | 720 (lớn) */
  width?: 480 | 560 | 720;
  titleId?: string;
  /**
   * Nơi trả tiêu điểm khi không có người mở để trả về — nút mở bị khoá lúc mở hộp thoại
   * (tiêu điểm đã rơi về `body`) thì đóng hộp thoại vẫn về đúng nút ấy (G57).
   */
  returnFocusRef?: React.RefObject<HTMLElement | null>;
  /** 'top': neo mép trên, chỉ giãn xuống dưới — hộp thoại đổi chiều cao khi đang bấm (thêm dòng) thì nút không chạy chỗ (BUG-19). */
  align?: 'center' | 'top';
}

function ModalRoot({
  isOpen,
  onClose,
  children,
  width = 480,
  titleId: externalTitleId,
  returnFocusRef,
  align = 'center',
}: ModalRootProps) {
  const prefersReducedMotion = useReducedMotion();
  const modalRef = useRef<HTMLDivElement>(null);
  const autoTitleId = React.useId();
  const titleId = externalTitleId || `modal-title-${autoTitleId}`;

  // `onClose` giữ trong ref, đúng khuôn `useShortcut` đã dùng
  // (src/hooks/useShortcut.ts:86-89): một closure mới mỗi lần render — trường
  // hợp thường gặp, vì `onClose` một màn hình truyền vào hay đọc state hiện
  // tại (tên đang gõ, cờ isDirty…) — không được làm effect chạy lại. Bản cũ
  // liệt `onClose` vào mảng phụ thuộc, nên mỗi phím gõ trong ô nhập của modal
  // đổi tham chiếu `onClose`, effect chạy lại, bẫy tiêu điểm kích hoạt lại và
  // `activate()` nhảy tiêu điểm về phần tử focus được đầu tiên trong modal
  // (nút đóng, hay công tắc đầu tiên) — đúng lỗi "gõ chữ thì nhảy focus".
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Bẫy tiêu điểm dùng chung (src/lib/input/focusTrap): Tab vòng trong
  // modal, Esc gọi onClose rồi dừng lan để trọng tài không xử lý lần hai,
  // đóng thì trả tiêu điểm về đúng nơi đã mở.
  useEffect(() => {
    if (!isOpen) return;
    const container = modalRef.current;
    if (!container) return;

    const fallbackFocus = returnFocusRef?.current ?? undefined;
    const trap = createFocusTrap(container, {
      onEscape: () => onCloseRef.current(),
      ...(fallbackFocus === undefined ? {} : { fallbackFocus }),
    });
    // Delay để animation bắt đầu trước khi focus
    const raf = requestAnimationFrame(() => trap.activate());

    return () => {
      cancelAnimationFrame(raf);
      trap.release();
    };
  }, [isOpen, returnFocusRef]);

  // Esc khi focus nằm ngoài modal (trường hợp hiếm) — qua trọng tài phím tắt.
  // Binding scope 'dialog' cũng là thứ làm tầng dialog thành modal: phím công
  // cụ (V/W/M/L…) phía sau bị nuốt chừng nào modal còn mở.
  useShortcut(
    { id: 'modal.close', combo: 'Escape', scope: 'dialog', preventDefault: false, onTrigger: onClose },
    { enabled: isOpen },
  );

  // Animation variants — slide lên 8px + fade, đúng spec
  // `pointerEvents` flips at once with the variant: a veil/panel that is only fading out (exit) must not
  // catch clicks meant for what is behind it, e.g. the toast "Hoàn tác" after a restore (BUG-P06 32-C-040).
  const overlayVariants = {
    hidden:  { opacity: 0 },
    visible: { opacity: 1 },
    exit:    { opacity: 0, pointerEvents: 'none' as const },
  };

  const modalVariants = prefersReducedMotion
    ? {
        hidden:  { opacity: 0 },
        visible: { opacity: 1 },
        exit:    { opacity: 0, pointerEvents: 'none' as const },
      }
    : {
        hidden:  { opacity: 0, y: 8 },
        visible: { opacity: 1, y: 0 },
        exit:    { opacity: 0, y: 8, pointerEvents: 'none' as const },
      };

  // Portal ra `body`: luật con cháu của khung chứa (vd `[&_button]:w-full` ở chân cột duyệt) không lọt vào hộp thoại.
  return createPortal(
    <ModalContext.Provider value={{ onClose, titleId }}>
      <AnimatePresence>
        {isOpen && (
          <div
            className={cn('fixed inset-0 flex justify-center p-4 pointer-events-none', align === 'top' ? 'items-start pt-[5vh]' : 'items-center')}
            style={{ zIndex: Z_INDEX.modal }}
          >
            {/* Lớp phủ */}
            <motion.div
              initial="hidden" animate="visible" exit="exit"
              variants={overlayVariants}
              transition={{ duration: DURATION.default, ease: EASE.out }}
              className="absolute inset-0 bg-bg-overlay pointer-events-auto"
              onClick={onClose}
              aria-hidden="true"
            />

            {/* Modal */}
            <motion.div
              ref={modalRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              tabIndex={-1}
              initial="hidden" animate="visible" exit="exit"
              variants={modalVariants}
              transition={{
                duration: prefersReducedMotion ? DURATION.fast : DURATION.default,
                ease: EASE.out,
              }}
              // `max-w-full`: at 375 px the dialog is the 343 px the `p-4` frame leaves, whatever the
              // content's min-content width — not only when flex shrink happens to allow it (nợ B #4).
              className="relative bg-bg-surface rounded-2xl shadow-modal pointer-events-auto flex flex-col max-h-[90vh] max-w-full outline-hidden"
              style={{ width: `${width}px` }}
            >
              {children}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </ModalContext.Provider>,
    document.body,
  );
}
ModalRoot.displayName = 'Modal.Root';

// ─── Modal.Header ─────────────────────────────────────────────────────────────

export interface ModalHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  showClose?: boolean;
  /** Locks the close button while the dialog refuses to close (e.g. a create in flight), so it looks as dead as it is. */
  closeDisabled?: boolean;
}

const ModalHeader = forwardRef<HTMLDivElement, ModalHeaderProps>(
  ({ children, showClose = true, closeDisabled = false, className, ...props }, ref) => {
    const { onClose, titleId } = useModalContext('Modal.Header');
    return (
      <div
        ref={ref}
        className={cn('flex items-center justify-between px-8 pt-8 pb-4', className)}
        {...props}
      >
        <h2 id={titleId} className="text-[18px] font-semibold text-text-primary leading-tight">
          {children}
        </h2>
        {showClose && (
          <IconButton
            size="sm"
            icon={<X size={18} aria-hidden="true" />}
            aria-label="Đóng hộp thoại"
            onClick={onClose}
            disabled={closeDisabled}
            tooltip={false}
            className="-mr-2"
          />
        )}
      </div>

    );
  }
);
ModalHeader.displayName = 'Modal.Header';

// ─── Modal.Body ───────────────────────────────────────────────────────────────

const ModalBody = forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ children, className, ...props }, ref) => (
    <div
      ref={ref}
      // wrap-break-word (inherited): a long unbroken name wraps instead of scrolling the body sideways, in every dialog (BUG-195).
      className={cn('px-8 overflow-y-auto flex-1 text-[14px] text-text-primary leading-relaxed wrap-break-word', className)}
      {...props}
    >
      {children}
    </div>
  )
);
ModalBody.displayName = 'Modal.Body';

// ─── Modal.Footer ─────────────────────────────────────────────────────────────

const ModalFooter = forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ children, className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'flex flex-wrap items-center justify-end gap-3 px-8 py-6 mt-2 border-t border-border-default',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
);
ModalFooter.displayName = 'Modal.Footer';

// ─── Modal.CloseButton ────────────────────────────────────────────────────────

const ModalCloseButton = forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  ({ children, className, ...props }, ref) => {
    const { onClose } = useModalContext('Modal.CloseButton');
    return (
      <Button
        ref={ref}
        type="button"
        variant="ghost"
        onClick={onClose}
        className={className}
        {...props}
      >
        {children}
      </Button>
    );
  }
);
ModalCloseButton.displayName = 'Modal.CloseButton';

// ─── Namespace ────────────────────────────────────────────────────────────────

export const Modal = Object.assign(
  // Legacy API — backward compatible
  function ModalLegacy({
    isOpen,
    onClose,
    title,
    width = 480,
    children,
    primaryAction,
    secondaryAction,
    returnFocusRef,
  }: LegacyModalProps) {
    return (
      <ModalRoot isOpen={isOpen} onClose={onClose} width={width} {...(returnFocusRef ? { returnFocusRef } : {})}>
        <ModalHeader>{title}</ModalHeader>
        <ModalBody>{children}</ModalBody>
        {(primaryAction || secondaryAction) && (
          <ModalFooter>
            {secondaryAction && (
              <Button
                variant="ghost"
                onClick={secondaryAction.onClick}
                disabled={secondaryAction.disabled}
              >
                {secondaryAction.label}
              </Button>
            )}
            {primaryAction && (
              <Button
                variant="primary"
                onClick={primaryAction.onClick}
                disabled={primaryAction.disabled ?? false}
                loading={primaryAction.loading ?? false}
              >

                {primaryAction.label}
              </Button>
            )}
          </ModalFooter>
        )}
      </ModalRoot>
    );
  },
  {
    Root:        ModalRoot,
    Header:      ModalHeader,
    Body:        ModalBody,
    Footer:      ModalFooter,
    CloseButton: ModalCloseButton,
  }
);

// ─── Legacy Types ─────────────────────────────────────────────────────────────

export interface LegacyModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  width?: 480 | 560 | 720;
  children: React.ReactNode;
  primaryAction?: { label: string; onClick: () => void; disabled?: boolean; loading?: boolean };
  secondaryAction?: { label: string; onClick: () => void; disabled?: boolean };
  /** Xem `ModalRootProps.returnFocusRef`. */
  returnFocusRef?: React.RefObject<HTMLElement | null>;
}

export type { LegacyModalProps as ModalProps };
