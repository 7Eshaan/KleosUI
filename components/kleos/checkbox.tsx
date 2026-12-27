'use client';

import React, { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'motion/react';

export type CheckedState = boolean | 'indeterminate';
export type CheckboxSize = 'sm' | 'md' | 'lg';

export interface CheckboxProps {
  /** Controlled checked state (true, false, or 'indeterminate'). */
  checked?: CheckedState;
  /** Uncontrolled initial checked state. */
  defaultChecked?: CheckedState;
  /** Callback fired when the checkbox toggles. */
  onCheckedChange?: (checked: CheckedState) => void;
  /** Disables interaction and form submission. */
  disabled?: boolean;
  /** Marks the native checkbox input as required. */
  required?: boolean;
  /** Native form field name. */
  name?: string;
  /** Native form value submitted when checked. */
  value?: string;
  /** Associates the input with an external form ID. */
  form?: string;
  /** Explicit ID for associating external <label htmlFor={id}> elements. */
  id?: string;
  /** Optional inline label rendered beside the checkbox. */
  label?: React.ReactNode;
  /** Optional supporting description linked via aria-describedby. */
  description?: React.ReactNode;
  /** Visual size preset. */
  size?: CheckboxSize;
  /** Custom fill color when checked or indeterminate. Defaults to adaptive monochrome. */
  accentColor?: string;
  /** Error state styling. */
  invalid?: boolean;
  /** Accessible label when no visible label is provided. */
  'aria-label'?: string;
  /** External labelling element ID(s). */
  'aria-labelledby'?: string;
  /** External description element ID(s); merged with description when present. */
  'aria-describedby'?: string;
  /** Native focus callback. */
  onFocus?: React.FocusEventHandler<HTMLInputElement>;
  /** Native blur callback. */
  onBlur?: React.FocusEventHandler<HTMLInputElement>;
  /** Additional CSS classes applied to the root wrapper. */
  className?: string;
}

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function getRelativeLuminance(color: string | undefined): number | null {
  if (!color) return null;
  const trimmed = color.trim();
  let r: number;
  let g: number;
  let b: number;

  if (trimmed.startsWith('#')) {
    const hex = trimmed.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      r = Number.parseInt(hex[0] + hex[0], 16);
      g = Number.parseInt(hex[1] + hex[1], 16);
      b = Number.parseInt(hex[2] + hex[2], 16);
    } else if (hex.length === 6 || hex.length === 8) {
      r = Number.parseInt(hex.slice(0, 2), 16);
      g = Number.parseInt(hex.slice(2, 4), 16);
      b = Number.parseInt(hex.slice(4, 6), 16);
    } else {
      return null;
    }
  } else {
    const match = trimmed.match(
      /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)/i,
    );
    if (!match) return null;
    r = Number(match[1]);
    g = Number(match[2]);
    b = Number(match[3]);
  }

  if ([r, g, b].some((v) => Number.isNaN(v))) return null;
  const toLinear = (c: number) => {
    const s = clamp(c / 255, 0, 1);
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

const BOX_SIZE: Record<CheckboxSize, string> = {
  sm: 'h-4 w-4 rounded-[5px]',
  md: 'h-5 w-5 rounded-[6px]',
  lg: 'h-6 w-6 rounded-[7px]',
};

const LABEL_TEXT_SIZE: Record<CheckboxSize, string> = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-[15px]',
};

function subscribeReducedMotion(cb: () => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

function getReducedMotionSnapshot(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
}

function useHydratedReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false,
  );
}

export function Checkbox({
  checked,
  defaultChecked = false,
  onCheckedChange,
  disabled = false,
  required = false,
  name,
  value = 'on',
  form,
  id,
  label,
  description,
  size = 'md',
  accentColor,
  invalid = false,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': externalDescribedBy,
  onFocus,
  onBlur,
  className,
}: CheckboxProps) {
  const prefersReducedMotion = useHydratedReducedMotion();
  const generatedId = useId();
  const inputId = id ?? `kleos-checkbox-${generatedId}`;
  const descriptionId = `kleos-checkbox-desc-${generatedId}`;

  const inputRef = useRef<HTMLInputElement | null>(null);
  const isControlled = checked !== undefined;
  const [uncontrolledState, setUncontrolledState] =
    useState<CheckedState>(defaultChecked);
  const [isPressed, setIsPressed] = useState<boolean>(false);

  const state: CheckedState = isControlled ? checked : uncontrolledState;
  const isChecked = state === true;
  const isIndeterminate = state === 'indeterminate';
  const isActive = isChecked || isIndeterminate;

  const hasCustomAccent = Boolean(accentColor?.trim());
  const accentLuminance = hasCustomAccent
    ? getRelativeLuminance(accentColor)
    : null;
  const customAccentIsLight =
    accentLuminance !== null ? accentLuminance > 0.22 : false;

  // Keep native DOM indeterminate property synced
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = isIndeterminate;
    }
  }, [isIndeterminate]);

  // Restore uncontrolled state on native <form> reset
  useEffect(() => {
    const input = inputRef.current;
    const ownerForm = input?.form;
    if (!ownerForm || isControlled) return;

    const handleFormReset = () => {
      setUncontrolledState(defaultChecked);
    };

    ownerForm.addEventListener('reset', handleFormReset);
    return () => ownerForm.removeEventListener('reset', handleFormReset);
  }, [defaultChecked, isControlled]);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;
    const next: boolean = isIndeterminate ? true : event.target.checked;
    if (!isControlled) {
      setUncontrolledState(next);
    }
    onCheckedChange?.(next);
  };

  const describedBy =
    [description ? descriptionId : undefined, externalDescribedBy]
      .filter(Boolean)
      .join(' ') || undefined;

  const customActiveStyle: React.CSSProperties | undefined =
    isActive && hasCustomAccent
      ? {
          backgroundColor: accentColor,
          borderColor: accentColor,
          boxShadow:
            accentLuminance !== null && accentLuminance > 0.78
              ? 'inset 0 0 0 1px rgba(0, 0, 0, 0.2)'
              : accentLuminance !== null && accentLuminance < 0.04
                ? '0 0 0 1px rgba(255, 255, 255, 0.14)'
                : undefined,
          color: customAccentIsLight ? '#0A0A0A' : '#FFFFFF',
        }
      : undefined;

  const boxControl = (
    <span className="relative inline-flex shrink-0 items-center justify-center">
      <input
        ref={inputRef}
        id={inputId}
        type="checkbox"
        name={name}
        value={value}
        form={form}
        required={required}
        disabled={disabled}
        checked={isChecked}
        onChange={handleChange}
        onFocus={onFocus}
        onBlur={onBlur}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        aria-checked={isIndeterminate ? 'mixed' : isChecked}
        onPointerDown={() => {
          if (!disabled) setIsPressed(true);
        }}
        onPointerUp={() => setIsPressed(false)}
        onPointerLeave={() => setIsPressed(false)}
        onPointerCancel={() => setIsPressed(false)}
        className="peer absolute inset-0 z-10 m-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
      />

      <motion.span
        aria-hidden="true"
        animate={
          prefersReducedMotion
            ? undefined
            : {
                scale: isPressed ? 0.9 : 1,
              }
        }
        transition={{ type: 'spring', stiffness: 560, damping: 28 }}
        style={customActiveStyle}
        className={cx(
          'relative inline-flex items-center justify-center border transition-colors duration-150',
          invalid &&
            'outline-1 outline-dashed outline-offset-2 outline-neutral-950 dark:outline-white',
          'peer-focus-visible:outline-2 peer-focus-visible:outline-solid peer-focus-visible:outline-offset-2 peer-focus-visible:outline-neutral-950 dark:peer-focus-visible:outline-white',
          BOX_SIZE[size],
          isActive
            ? hasCustomAccent
              ? ''
              : 'border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-neutral-950'
            : invalid
              ? 'border-neutral-950 bg-white dark:border-white dark:bg-neutral-950'
              : 'border-neutral-300 bg-white peer-hover:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:peer-hover:border-neutral-300',
          disabled && 'opacity-45',
        )}
      >
        <svg
          viewBox="0 0 20 20"
          fill="none"
          className="h-[78%] w-[78%]"
          aria-hidden="true"
        >
          <AnimatePresence mode="wait" initial={false}>
            {isChecked ? (
              <motion.path
                key="check"
                d="M 4.2 10.4 L 8.1 14.3 L 15.8 6.1"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={
                  prefersReducedMotion
                    ? { pathLength: 1, opacity: 1 }
                    : { pathLength: 0, opacity: 0.4 }
                }
                animate={{ pathLength: 1, opacity: 1 }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { pathLength: 0, opacity: 0 }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : {
                        pathLength: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
                        opacity: { duration: 0.12 },
                      }
                }
              />
            ) : null}

            {isIndeterminate ? (
              <motion.path
                key="dash"
                d="M 5 10 L 15 10"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                initial={
                  prefersReducedMotion
                    ? { pathLength: 1, opacity: 1 }
                    : { pathLength: 0, opacity: 0.4 }
                }
                animate={{ pathLength: 1, opacity: 1 }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { pathLength: 0, opacity: 0 }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : {
                        pathLength: { duration: 0.18, ease: [0.22, 1, 0.36, 1] },
                        opacity: { duration: 0.1 },
                      }
                }
              />
            ) : null}
          </AnimatePresence>
        </svg>
      </motion.span>
    </span>
  );

  if (!label && !description) {
    return (
      <span className={cx('inline-flex items-center align-middle', className)}>
        {boxControl}
      </span>
    );
  }

  return (
    <div
      className={cx(
        'inline-flex items-start gap-2.5',
        disabled && 'cursor-not-allowed',
        className,
      )}
    >
      <span className="mt-[1px] inline-flex">{boxControl}</span>
      <div className="flex flex-col gap-0.5 leading-snug">
        {label ? (
          <label
            htmlFor={inputId}
            className={cx(
              'font-medium text-neutral-950 select-none dark:text-neutral-50',
              LABEL_TEXT_SIZE[size],
              disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
            )}
          >
            {label}
          </label>
        ) : null}
        {description ? (
          <p
            id={descriptionId}
            className={cx(
              'text-xs text-neutral-600 dark:text-neutral-400',
              disabled && 'opacity-50',
            )}
          >
            {description}
          </p>
        ) : null}
      </div>
    </div>
  );
}
