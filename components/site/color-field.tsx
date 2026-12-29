'use client';

import React, { useId, useState } from 'react';
import { cn } from '@/lib/cn';

export interface ColorFieldProps {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  disabled?: boolean;
  className?: string;
}

const FULL_HEX_RE = /^#?([0-9a-fA-F]{6})$/;
const SHORT_HEX_RE = /^#?([0-9a-fA-F]{3})$/;

function parseFullHex(raw: string): string | null {
  const match = FULL_HEX_RE.exec(raw.trim());
  if (!match) return null;
  return `#${match[1].toLowerCase()}`;
}

function parseHex(raw: string): string | null {
  const trimmed = raw.trim();
  const full = FULL_HEX_RE.exec(trimmed);
  if (full) {
    return `#${full[1].toLowerCase()}`;
  }
  const short = SHORT_HEX_RE.exec(trimmed);
  if (short) {
    const [r, g, b] = short[1].toLowerCase();
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return null;
}

function normalizePropValue(value: string): string {
  return parseHex(value) ?? '#000000';
}

export function ColorField({
  label,
  value,
  onChange,
  disabled = false,
  className,
}: ColorFieldProps) {
  const inputId = useId();
  const pickerId = useId();
  const normalizedValue = normalizePropValue(value);

  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState(normalizedValue);

  const commitDraft = (raw: string) => {
    const parsed = parseHex(raw);
    if (parsed) {
      setDraft(parsed);
      if (parsed !== normalizedValue) {
        onChange(parsed);
      }
      return;
    }
    setDraft(normalizedValue);
  };

  const handlePickerChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const parsed = parseFullHex(event.target.value);
    if (!parsed) return;
    setDraft(parsed);
    if (parsed !== normalizedValue) {
      onChange(parsed);
    }
  };

  const handleTextFocus = () => {
    setDraft(normalizedValue);
    setIsFocused(true);
  };

  const handleTextChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value;
    setDraft(next);
    const parsed = parseFullHex(next);
    if (parsed && parsed !== normalizedValue) {
      onChange(parsed);
    }
  };

  const handleTextBlur = () => {
    commitDraft(draft);
    setIsFocused(false);
  };

  const handleTextKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      commitDraft(draft);
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      setDraft(normalizedValue);
    }
  };

  return (
    <div data-color-field=""
      className={cn(
        'flex min-w-0 flex-col gap-1.5',
        disabled && 'opacity-55',
        className,
      )}
    >
      <label
        htmlFor={inputId}
        className="text-xs font-medium tracking-[-0.01em] text-neutral-600 dark:text-neutral-400"
      >
        {label}
      </label>

      <div
        className={cn(
          'flex h-8 w-full items-center gap-2 rounded-lg border px-1.5 transition-colors',
          'border-black/[0.12] bg-white hover:border-black/[0.22]',
          'dark:border-white/[0.12] dark:bg-neutral-950/80 dark:hover:border-white/[0.22]',
          'focus-within:border-neutral-900 focus-within:ring-2 focus-within:ring-neutral-900/15',
          'dark:focus-within:border-neutral-200 dark:focus-within:ring-white/15',
          disabled && 'cursor-not-allowed',
        )}
      >
        <span
          className={cn(
            'relative h-5 w-5 shrink-0 overflow-hidden rounded-[5px] border border-black/15 transition-shadow dark:border-white/20',
            'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-neutral-900 has-[:focus-visible]:ring-offset-1 has-[:focus-visible]:ring-offset-white',
            'dark:has-[:focus-visible]:ring-neutral-100 dark:has-[:focus-visible]:ring-offset-neutral-950',
          )}
          style={{ backgroundColor: normalizedValue }}
        >
          <input
            id={pickerId}
            type="color"
            value={normalizedValue}
            disabled={disabled}
            aria-label={`${label} color picker`}
            onChange={handlePickerChange}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
          />
        </span>

        <input
          id={inputId}
          type="text"
          inputMode="text"
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          disabled={disabled}
          value={isFocused ? draft : normalizedValue}
          onFocus={handleTextFocus}
          onChange={handleTextChange}
          onBlur={handleTextBlur}
          onKeyDown={handleTextKeyDown}
          className="min-w-0 flex-1 bg-transparent font-mono text-[12px] tracking-[0.02em] text-neutral-900 outline-none placeholder:text-neutral-400 disabled:cursor-not-allowed dark:text-neutral-100 dark:placeholder:text-neutral-500"
        />
      </div>
    </div>
  );
}
