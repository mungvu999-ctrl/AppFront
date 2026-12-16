import React, { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import type { ButtonVariant, ButtonSize } from './buttonVariants';
import { getButtonStyles } from './buttonVariants';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Icon placed before label */
  iconBefore?: React.ReactNode;
  /** Icon placed after label */
  iconAfter?: React.ReactNode;
  /** @deprecated use iconBefore */
  icon?: React.ReactNode;
  iconOnly?: boolean;
  loading?: boolean;
  shortcut?: string;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      iconBefore,
      iconAfter,
      icon,
      iconOnly = false,
      loading = false,
      disabled,
      shortcut,
      fullWidth = false,
      children,
      title,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;
    const leadIcon = iconBefore ?? icon;
    // Không có `title` thì gợi ý lấy chính nhãn chữ — không bao giờ còn trơ "(N)" (BUG-088).
    const hintBase = title ?? (typeof children === 'string' ? children : undefined);
    const hint = shortcut && hintBase ? `${hintBase} (${shortcut})` : title;

    return (
      <button
        ref={ref}
        disabled={isDisabled}
        className={getButtonStyles({
          variant,
          size,
          iconOnly,
          disabled: isDisabled,
          className: `${iconOnly ? 'touch-44' : ''} ${fullWidth ? 'w-full' : ''} ${className ?? ''}`.trim(),
        })}
        title={hint}
        {...props}
      >
        {iconOnly ? (
          loading ? (
            <Loader2 className="h-[18px] w-[18px] shrink-0 animate-spin motion-reduce:animate-none" />
          ) : (
            <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center">
              {leadIcon}
            </span>
          )
        ) : (
          <span className="relative inline-grid place-items-center w-full">
            {/* Invisible layout constraint to prevent width shifting on loading.
                aria-hidden because it is a copy of the label: `visibility: hidden`
                already keeps it out of the accessibility tree in a browser, but
                only once a stylesheet has said so. Anything reading this markup
                without the CSS — jsdom in a unit test, an extension parsing the
                DOM — otherwise computes the button's name as its label twice
                over ("Thu hồi Thu hồi"). Saying it here makes the two agree. */}
            <span aria-hidden="true" className="invisible flex items-center gap-2">
              {leadIcon && <span className="w-[18px] shrink-0" />}
              <span className="whitespace-nowrap">{children}</span>
              {iconAfter && <span className="w-[18px] shrink-0" />}
              {shortcut && <kbd className="text-[13px] font-mono">{shortcut}</kbd>}
            </span>

            {/* Visible content */}
            <span className="absolute inset-0 flex items-center justify-center gap-2">
              {loading ? (
                <Loader2 className="h-[18px] w-[18px] shrink-0 animate-spin motion-reduce:animate-none" />
              ) : (
                leadIcon && (
                  <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center">
                    {leadIcon}
                  </span>
                )
              )}
              <span className="whitespace-nowrap">{children}</span>
              {!loading && iconAfter && (
                <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center">
                  {iconAfter}
                </span>
              )}
              {shortcut && !loading && (
                // Trên nền nhấn, chữ muted gần như vô hình: theo màu chữ của nút (BUG-088).
                <kbd className={`text-[13px] font-mono ${variant === 'primary' ? '' : 'text-text-muted'}`}>
                  {shortcut}
                </kbd>
              )}
            </span>
          </span>
        )}
      </button>
    );
  }
);
Button.displayName = 'Button';
