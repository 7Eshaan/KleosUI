'use client';

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'motion/react';

export type ChromaticTextElement = 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'div';

export interface ChromaticTextProps {
  /** Static text rendered before the rotating word. */
  prefix?: string;
  /** Optional static text rendered after the rotating word. */
  suffix?: string;
  /** Sequence of words to cycle through with the diffraction sweep. */
  words: string[];
  /** Gradient stop colors used for the sweeping diffraction edge and optical fringe (defaults to theme-aware monochrome). */
  palette?: string[];
  /** Settled text color for incoming words. Defaults to currentColor. */
  foreground?: string;
  /** Duration of the spectrum sweep animation in seconds. */
  duration?: number;
  /** Initial delay before the first diffraction reveal begins, in seconds. */
  initialDelay?: number;
  /** Time each word stays settled before advancing, in seconds. */
  pause?: number;
  /** Whether to loop continuously after reaching the last word. */
  loop?: boolean;
  /** Delay reveal and rotation until the element enters the viewport. */
  inView?: boolean;
  /** When inView is true, trigger only once instead of pausing offscreen. */
  once?: boolean;
  /** IntersectionObserver rootMargin for viewport triggering (e.g. "-40px"). */
  margin?: string;
  /** Horizontal pixel offset for the subtle optical fringe split. */
  chromaticOffset?: number;
  /** Semantic wrapper element. */
  as?: ChromaticTextElement;
  /** Additional classes applied to the root element. */
  className?: string;
  /** Additional classes applied to the rotating word slot. */
  wordClassName?: string;
}

const LIGHT_DEFAULT_PALETTE = ['#0a0a0a', '#d4d4d4', '#525252'];
const DARK_DEFAULT_PALETTE = ['#ffffff', '#525252', '#a3a3a3'];

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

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

function subscribeDarkTheme(cb: () => void): () => void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return () => {};
  }
  const observer = new MutationObserver(cb);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'class'],
  });
  const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
  mq?.addEventListener('change', cb);
  return () => {
    observer.disconnect();
    mq?.removeEventListener('change', cb);
  };
}

function getDarkThemeSnapshot(): boolean {
  if (typeof document === 'undefined') return false;
  const root = document.documentElement;
  const dataTheme = root.getAttribute('data-theme');
  if (dataTheme === 'dark') return true;
  if (dataTheme === 'light') return false;
  if (root.classList.contains('dark')) return true;
  if (root.classList.contains('light')) return false;
  return Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches);
}

function useHydratedDarkTheme(): boolean {
  return useSyncExternalStore(
    subscribeDarkTheme,
    getDarkThemeSnapshot,
    () => false,
  );
}

export function ChromaticText({
  prefix,
  suffix,
  words,
  palette,
  foreground = 'currentColor',
  duration = 0.88,
  initialDelay = 0.25,
  pause = 2.35,
  loop = true,
  inView = true,
  once = true,
  margin = '0px',
  chromaticOffset = 1.6,
  as = 'span',
  className,
  wordClassName,
}: ChromaticTextProps) {
  const reducedMotion = useHydratedReducedMotion();
  const isDark = useHydratedDarkTheme();
  const rootRef = useRef<HTMLElement | null>(null);

  const sanitizedWords = useMemo(
    () => words.filter((w) => typeof w === 'string' && w.length > 0),
    [words],
  );
  const wordsKey = useMemo(() => sanitizedWords.join('\u0000'), [sanitizedWords]);

  const [cycle, setCycle] = useState<{
    key: string;
    index: number;
    revealed: boolean;
  }>({ key: wordsKey, index: 0, revealed: false });

  const [viewState, setViewState] = useState<{
    entered: boolean;
    visible: boolean;
  }>({ entered: false, visible: false });

  // Viewport observation for inView/once and offscreen timer pausing
  useEffect(() => {
    if (!inView) return;

    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      const id = window.setTimeout(
        () => setViewState({ entered: true, visible: true }),
        0,
      );
      return () => window.clearTimeout(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          setViewState({ entered: true, visible: true });
          if (once) observer.disconnect();
        } else if (!once) {
          setViewState((prev) => ({ ...prev, visible: false }));
        }
      },
      { rootMargin: margin, threshold: 0.05 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [inView, once, margin]);

  const active = !inView || (once ? viewState.entered : viewState.visible);
  const activeIndex = cycle.key === wordsKey ? cycle.index : 0;
  const hasRevealed =
    reducedMotion || (cycle.key === wordsKey && cycle.revealed);
  const safeIndex =
    sanitizedWords.length > 0
      ? Math.min(activeIndex, sanitizedWords.length - 1)
      : 0;
  const currentWord = sanitizedWords[safeIndex] ?? '';

  // Trigger initial diffraction sweep after initialDelay once active (including 1-word arrays)
  useEffect(() => {
    if (sanitizedWords.length === 0 || hasRevealed || reducedMotion || !active) {
      return;
    }

    const delayMs = Math.max(0, initialDelay) * 1000;
    const timer = window.setTimeout(() => {
      setCycle({ key: wordsKey, index: 0, revealed: true });
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [active, hasRevealed, initialDelay, reducedMotion, sanitizedWords.length, wordsKey]);

  // Cycle through subsequent words after the current word settles + pause
  useEffect(() => {
    if (reducedMotion || !active || !hasRevealed) return;
    if (sanitizedWords.length <= 1) return;
    if (!loop && safeIndex >= sanitizedWords.length - 1) return;

    const waitMs = (Math.max(0.18, duration) + Math.max(0.2, pause)) * 1000;
    const timer = window.setTimeout(() => {
      setCycle((prev) => {
        const baseIndex = prev.key === wordsKey ? prev.index : 0;
        const next = baseIndex + 1;
        const clampedNext =
          next >= sanitizedWords.length
            ? loop
              ? 0
              : sanitizedWords.length - 1
            : next;
        return { key: wordsKey, index: clampedNext, revealed: true };
      });
    }, waitMs);

    return () => window.clearTimeout(timer);
  }, [
    reducedMotion,
    active,
    hasRevealed,
    sanitizedWords.length,
    loop,
    safeIndex,
    pause,
    duration,
    wordsKey,
  ]);

  const defaultPalette = isDark ? DARK_DEFAULT_PALETTE : LIGHT_DEFAULT_PALETTE;
  const effectivePalette =
    palette && palette.length >= 2 ? palette : defaultPalette;
  const spectrumGradient = useMemo(() => {
    const stops = effectivePalette.map((color, i) => {
      const pct = 18 + (i / Math.max(1, effectivePalette.length - 1)) * 64;
      return `${color} ${pct.toFixed(1)}%`;
    });
    return `linear-gradient(92deg, transparent 0%, transparent 10%, ${stops.join(', ')}, transparent 90%, transparent 100%)`;
  }, [effectivePalette]);

  const rgbLeftColor =
    effectivePalette[0] ?? (isDark ? '#ffffff' : '#0a0a0a');
  const rgbRightColor =
    effectivePalette[effectivePalette.length - 1] ??
    (isDark ? '#a3a3a3' : '#525252');

  const displayWord = reducedMotion ? (sanitizedWords[0] ?? '') : currentWord;
  const accessibleText = `${prefix ?? ''}${displayWord}${suffix ?? ''}`;
  const clampedDuration = Math.max(0.18, duration);
  const exitDuration = Math.min(clampedDuration * 0.42, 0.34);

  const Tag = as;
  const setNodeRef = (node: HTMLElement | null) => {
    rootRef.current = node;
  };

  return (
    <Tag
      ref={setNodeRef as React.Ref<never>}
      className={cx('inline-flex flex-wrap items-baseline', className)}
    >
      <span className="sr-only">{accessibleText}</span>

      <span
        aria-hidden="true"
        className="inline-flex max-w-full flex-wrap items-baseline [justify-content:inherit]"
      >
        {prefix ? <span className="whitespace-break-spaces">{prefix}</span> : null}

        {sanitizedWords.length > 0 ? (
          <span
            className={cx(
              'relative inline-grid max-w-full items-baseline justify-items-start align-baseline text-start',
              wordClassName,
            )}
          >
            {/* Intrinsic sizer preserving widest word width with zero layout shift */}
            {sanitizedWords.map((word, i) => (
              <span
                key={`${word}-${i}`}
                className="pointer-events-none col-start-1 row-start-1 invisible select-none whitespace-pre"
              >
                {word}
              </span>
            ))}

            <AnimatePresence mode="sync">
              <motion.span
                key={
                  reducedMotion
                    ? 'static'
                    : `${wordsKey}-${safeIndex}-${hasRevealed ? 'in' : 'wait'}`
                }
                className="relative col-start-1 row-start-1 inline-grid items-baseline justify-items-start text-start whitespace-pre"
                initial={{ opacity: 1 }}
                animate={{ opacity: 1 }}
                exit={
                  reducedMotion
                    ? { opacity: 0, transition: { duration: 0 } }
                    : {
                        opacity: 0,
                        y: -3,
                        filter: 'blur(2.5px)',
                        transition: {
                          duration: exitDuration,
                          ease: [0.4, 0, 1, 1],
                        },
                      }
                }
              >
                {/* Optical left chromatic split ghost */}
                <motion.span
                  className="pointer-events-none col-start-1 row-start-1 select-none whitespace-pre"
                  style={{ color: rgbLeftColor }}
                  initial={false}
                  animate={
                    reducedMotion || !hasRevealed
                      ? { x: 0, opacity: 0, clipPath: 'inset(0 100% 0 0)' }
                      : {
                          x: [-chromaticOffset, -chromaticOffset * 0.45, 0],
                          opacity: [0, 0.48, 0],
                          clipPath: [
                            'inset(0 100% 0 0)',
                            'inset(0 0% 0 0)',
                            'inset(0 0% 0 0)',
                          ],
                        }
                  }
                  transition={
                    reducedMotion || !hasRevealed
                      ? { duration: 0 }
                      : {
                          duration: clampedDuration,
                          times: [0, 0.45, 1],
                          ease: [0.22, 1, 0.36, 1],
                        }
                  }
                >
                  {displayWord}
                </motion.span>

                {/* Optical right chromatic split ghost */}
                <motion.span
                  className="pointer-events-none col-start-1 row-start-1 select-none whitespace-pre"
                  style={{ color: rgbRightColor }}
                  initial={false}
                  animate={
                    reducedMotion || !hasRevealed
                      ? { x: 0, opacity: 0, clipPath: 'inset(0 100% 0 0)' }
                      : {
                          x: [chromaticOffset, chromaticOffset * 0.45, 0],
                          opacity: [0, 0.44, 0],
                          clipPath: [
                            'inset(0 100% 0 0)',
                            'inset(0 0% 0 0)',
                            'inset(0 0% 0 0)',
                          ],
                        }
                  }
                  transition={
                    reducedMotion || !hasRevealed
                      ? { duration: 0 }
                      : {
                          duration: clampedDuration,
                          times: [0, 0.45, 1],
                          ease: [0.22, 1, 0.36, 1],
                        }
                  }
                >
                  {displayWord}
                </motion.span>

                {/* Settled foreground text revealing behind the diffraction edge */}
                <motion.span
                  className="col-start-1 row-start-1 whitespace-pre"
                  style={{ color: foreground }}
                  initial={false}
                  animate={
                    reducedMotion
                      ? { clipPath: 'inset(0 0% 0 0)', opacity: 1 }
                      : hasRevealed
                        ? {
                            clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'],
                            opacity: [0.72, 1],
                          }
                        : { clipPath: 'inset(0 100% 0 0)', opacity: 0 }
                  }
                  transition={
                    reducedMotion || !hasRevealed
                      ? { duration: 0 }
                      : {
                          duration: clampedDuration * 0.92,
                          ease: [0.22, 1, 0.36, 1],
                        }
                  }
                >
                  {displayWord}
                </motion.span>

                {/* Sweeping spectral diffraction prism band clipped to glyphs */}
                <motion.span
                  className="pointer-events-none col-start-1 row-start-1 select-none whitespace-pre"
                  style={{
                    backgroundImage: spectrumGradient,
                    backgroundSize: '230% 100%',
                    WebkitBackgroundClip: 'text',
                    backgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    color: 'transparent',
                  }}
                  initial={false}
                  animate={
                    reducedMotion || !hasRevealed
                      ? { backgroundPosition: '115% 50%', opacity: 0 }
                      : {
                          backgroundPosition: ['115% 50%', '-115% 50%'],
                          opacity: [0, 1, 0.95, 0],
                        }
                  }
                  transition={
                    reducedMotion || !hasRevealed
                      ? { duration: 0 }
                      : {
                          duration: clampedDuration,
                          times: [0, 0.14, 0.72, 1],
                          ease: [0.22, 1, 0.36, 1],
                        }
                  }
                >
                  {displayWord}
                </motion.span>
              </motion.span>
            </AnimatePresence>
          </span>
        ) : null}

        {suffix ? <span className="whitespace-break-spaces">{suffix}</span> : null}
      </span>
    </Tag>
  );
}
