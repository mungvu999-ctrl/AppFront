import React, { forwardRef } from 'react';
import { motion } from '../motion';
import { cn } from '../../lib/utils';
import { durationSeconds } from '../../lib/motion';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'size'> {
  checked?: boolean;
  indeterminate?: boolean;
  onChange?: (checked: boolean) => void;
  label?: string;
  error?: boolean;
  /** `sm` = nhãn 13 px, ngang nav/cây lớp của panel bên (BUG-614). Mặc định `md` 15 px. */
  size?: 'sm' | 'md';
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  {
    checked = false,
    indeterminate = false,
    onChange,
    disabled = false,
    readOnly = false,
    label,
    id,
    error,
    size = 'md',
    className = '',
    ...props
  },
  ref
) {
  const defaultId = React.useId();
  const internalId = id || defaultId;

  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const setRefs = (node: HTMLInputElement | null) => {
    inputRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };
  // G64: `indeterminate` chỉ có qua thuộc tính DOM, không có attribute HTML.
  React.useEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = indeterminate;
  }, [indeterminate]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === ' ' && !disabled && !readOnly) {
      e.preventDefault();
      onChange?.(!checked);
    }
  };

  return (
    <label
      htmlFor={internalId}
      className={cn(
        'group/checkbox flex min-w-0 items-center min-h-8 cursor-pointer outline-hidden',
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
    >
      <div className="relative flex shrink-0 items-center justify-center">
        <input
          ref={setRefs}
          aria-checked={indeterminate ? 'mixed' : undefined}
          id={internalId}
          type="checkbox"
          className="peer sr-only"
          checked={checked}
          disabled={disabled || readOnly}
          aria-invalid={error || undefined}
          onChange={(e) => onChange?.(e.target.checked)}
          onKeyDown={handleKeyDown}
          {...props}
        />
        
        {/* Nhấn bằng CSS (`group-active`), không `whileTap`: framer gắn `tabindex="0"` cho phần tử có
            cử chỉ nhấn, khung vẽ thành điểm dừng Tab thứ hai không tên (BUG-012). Ô input ẩn đã nhận focus. */}
        <div
          className={cn(
            'w-[18px] h-[18px] rounded-md border-[1.5px] flex items-center justify-center transition duration-120 motion-reduce:transition-none',
            'peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2',
            checked || indeterminate ? 'bg-accent border-accent' : 'border-border-control bg-bg-surface',
            error && 'border-state-violation',
            !disabled && !readOnly && 'motion-safe:group-active/checkbox:scale-[0.94]'
          )}
        >
          {indeterminate ? (
            <div className="w-2.5 h-0.5 bg-bg-surface rounded-full" />
          ) : (
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              className={cn('text-bg-surface transition-opacity duration-120', checked ? 'opacity-100' : 'opacity-0')}
            >
              <motion.path
                d="M3 7L6 10L11 4"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: checked ? 1 : 0 }}
                transition={{ duration: durationSeconds('fast'), ease: 'easeOut' }}
              />
            </svg>
          )}
        </div>
      </div>
      
      {label && (
        <span
          className={cn(
            'ml-2 min-w-0 select-none wrap-break-word',
            size === 'sm' ? 'text-[13px] leading-5' : 'text-[15px] leading-6',
            disabled ? 'text-text-muted' : 'text-text-primary'
          )}
        >
          {label}
        </span>
      )}
    </label>
  );
});

Checkbox.displayName = 'Checkbox';
