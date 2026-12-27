'use client';

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { motion } from 'motion/react';

export type TextRevealElement =
  | 'p'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'span'
  | 'div'
  | 'blockquote';

export interface TextRevealSpring {
  stiffness?: number;
  damping?: number;
  mass?: number;
}

export interface TextRevealProps {
  /** Text content to reveal. Supports newlines and preserved whitespace. */
  children: string;
  /** Granularity of the staggered reveal animation. */
  by?: 'words' | 'graphemes';
  /** Semantic HTML tag for the root element. */
  as?: TextRevealElement;
  /** Initial delay in seconds before the first unit rises. */
  delay?: number;
  /** Stagger interval in seconds between consecutive units. */
  stagger?: number;
  /** Initial Gaussian blur in pixels before settling sharp. */
  blur?: number;
  /** Initial vertical rise offset in pixels. */
  yOffset?: number;
  /** Spring physics configuration for each rising unit. */
  spring?: TextRevealSpring;
  /** Trigger the reveal when entering the viewport. */
  inView?: boolean;
  /** Only reveal once when inView is enabled. */
  once?: boolean;
  /** IntersectionObserver rootMargin for viewport triggering. */
  margin?: string;
  /** Change this value to cleanly replay the reveal animation. */
  replayKey?: string | number;
  /** Invoked once the final unit finishes settling. */
  onComplete?: () => void;
  /** Additional CSS classes on the root element. */
  className?: string;
  /** Inline styles applied to the root element. */
  style?: React.CSSProperties;
}

interface IndexedToken {
  kind: 'space' | 'word';
  text: string;
  graphemes?: Array<{ char: string; unitIndex: number }>;
  unitIndex?: number;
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

function segmentGraphemes(input: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    const out: string[] = [];
    for (const seg of segmenter.segment(input)) {
      out.push(seg.segment);
    }
    return out;
  }
  return Array.from(input);
}

function parseLines(
  text: string,
  by: 'words' | 'graphemes',
): { lines: IndexedToken[][]; totalUnits: number } {
  const rawLines = text.split('\n');
  let cursor = 0;

  const lines: IndexedToken[][] = rawLines.map((line) => {
    if (line.length === 0) return [];
    const parts = line.split(/(\s+)/).filter((part) => part.length > 0);
    return parts.map((part) => {
      if (/^\s+$/.test(part)) return { kind: 'space', text: part };
      if (by === 'graphemes') {
        const graphemes = segmentGraphemes(part).map((char) => ({
          char,
          unitIndex: cursor++,
        }));
        return { kind: 'word', text: part, graphemes };
      }
      return { kind: 'word', text: part, unitIndex: cursor++ };
    });
  });

  return { lines, totalUnits: cursor };
}

export function TextReveal({
  children,
  by = 'words',
  as = 'p',
  delay = 0,
  stagger,
  blur = 8,
  yOffset = 14,
  spring,
  inView = true,
  once = true,
  margin = '-24px',
  replayKey = 0,
  onComplete,
  className,
  style,
}: TextRevealProps) {
  const reducedMotion = useHydratedReducedMotion();
  const rootRef = useRef<HTMLElement | null>(null);
  const [observedInView, setObservedInView] = useState<boolean>(false);

  const effectiveStagger = stagger ?? (by === 'graphemes' ? 0.022 : 0.055);
  const stiffness = spring?.stiffness ?? 260;
  const damping = spring?.damping ?? 26;
  const mass = spring?.mass ?? 0.85;

  const { lines, totalUnits } = useMemo(
    () => parseLines(children ?? '', by),
    [children, by],
  );

  useEffect(() => {
    if (!inView) return;

    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      const id = window.setTimeout(() => setObservedInView(true), 0);
      return () => window.clearTimeout(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          setObservedInView(true);
          if (once) observer.disconnect();
        } else if (!once) {
          setObservedInView(false);
        }
      },
      { rootMargin: margin, threshold: 0.05 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [inView, once, margin]);

  const shouldShow = reducedMotion || !inView || observedInView;
  const lastUnitIndex = totalUnits - 1;
  const Tag = as;
  const hiddenState = {
    opacity: 0,
    y: yOffset,
    filter: blur > 0 ? `blur(${blur}px)` : 'blur(0px)',
  };
  const visibleState = { opacity: 1, y: 0, filter: 'blur(0px)' };

  const renderUnit = (content: string, unitIndex: number, key: React.Key) => (
    <motion.span
      key={key}
      className="inline-block will-change-transform"
      initial={hiddenState}
      animate={shouldShow ? visibleState : hiddenState}
      transition={
        reducedMotion
          ? { duration: 0 }
          : {
              type: 'spring',
              stiffness,
              damping,
              mass,
              delay: shouldShow ? delay + unitIndex * effectiveStagger : 0,
            }
      }
      onAnimationComplete={
        shouldShow && unitIndex === lastUnitIndex ? onComplete : undefined
      }
    >
      {content}
    </motion.span>
  );

  const setNodeRef = (node: HTMLElement | null) => {
    rootRef.current = node;
  };

  return (
    <Tag ref={setNodeRef as React.Ref<never>} className={className} style={style}>
      <span className="sr-only">{children}</span>

      <span
        key={`${replayKey}-${by}`}
        aria-hidden="true"
        className="inline whitespace-pre-wrap"
      >
        {lines.map((tokens, lineIdx) => (
          <React.Fragment key={lineIdx}>
            {tokens.map((token, tokenIdx) => {
              if (token.kind === 'space') {
                return (
                  <React.Fragment key={`${lineIdx}-s-${tokenIdx}`}>
                    {token.text}
                  </React.Fragment>
                );
              }
              if (by === 'graphemes' && token.graphemes) {
                return (
                  <span
                    key={`${lineIdx}-w-${tokenIdx}`}
                    className="inline-block whitespace-nowrap"
                  >
                    {token.graphemes.map(({ char, unitIndex }) =>
                      renderUnit(char, unitIndex, unitIndex),
                    )}
                  </span>
                );
              }
              return renderUnit(
                token.text,
                token.unitIndex ?? 0,
                `${lineIdx}-w-${tokenIdx}`,
              );
            })}
            {lineIdx < lines.length - 1 ? <br /> : null}
          </React.Fragment>
        ))}
      </span>
    </Tag>
  );
}
