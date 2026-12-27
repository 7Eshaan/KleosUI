'use client';

import React, {
  useCallback,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';

export interface MemberSpotlightItem {
  /** Stable identifier for the member. */
  id: string;
  /** Full display name shown in the kinetic spotlight heading. */
  name: string;
  /** Role, title, or discipline displayed beneath the name. */
  role: string;
  /** Optional portrait image URL. Omit to render a monochrome initial tile. */
  image?: string;
  /** Optional accessible alt text for the portrait image. Defaults to name. */
  alt?: string;
  /** Optional custom initials shown when no image is provided. */
  initials?: string;
  /** CSS object-position for portrait framing (for example, 'center 25%'). */
  objectPosition?: string;
}

export interface MemberSpotlightProps {
  /** Ordered list of members rendered in the editorial photo strip. */
  members: MemberSpotlightItem[];
  /** Default heading displayed when no member is hovered, focused, or pinned. */
  heading?: string;
  /** Optional subtitle displayed beneath the default heading when idle. */
  subheading?: string;
  /** Controlled pinned member index, or null when unpinned. */
  value?: number | null;
  /** Initial pinned member index in uncontrolled mode. Defaults to 0 (first member). */
  defaultValue?: number | null;
  /** Fired when a member is pinned or unpinned via click, tap, or keyboard. */
  onValueChange?: (index: number | null) => void;
  /** Allow tapping or clicking the currently pinned portrait to unpin back to the default heading. */
  allowUnpin?: boolean;
  /** Width weight of the spotlighted portrait relative to inactive tiles (2 = double width). */
  expansion?: number;
  /** Height of the portrait strip in pixels. */
  tileHeight?: number;
  /** Horizontal gap between portrait tiles in pixels. */
  gap?: number;
  /** Corner radius of each portrait tile in pixels. */
  radius?: number;
  /** Spring bounce from 0 (critically damped) to 0.5 (playful). */
  bounce?: number;
  /** Visual duration of the spring settle in seconds. */
  duration?: number;
  /** Optional custom hex accent color applied to the active portrait frame and spotlight highlight. */
  accentColor?: string;
  /** Accessible label for the spotlight region. */
  ariaLabel?: string;
  /** Additional classes applied to the root container. */
  className?: string;
  /** Inline styles applied to the root container. */
  style?: React.CSSProperties;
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

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function normalizeIndex(
  index: number | null | undefined,
  length: number,
): number | null {
  if (index === null || index === undefined || length <= 0) return null;
  if (!Number.isFinite(index)) return null;
  return clamp(Math.trunc(index), 0, length - 1);
}

function getInitials(name: string, override?: string): string {
  const custom = override?.trim();
  if (custom) return custom.slice(0, 3).toUpperCase();
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatIndex(value: number): string {
  return String(value).padStart(2, '0');
}

const HEADLINE_WRAPPER_VARIANTS = {
  enter: { opacity: 1, y: '0%' },
  center: { opacity: 1, y: '0%' },
  exit: ({
    direction,
    reduced,
  }: {
    direction: 1 | -1;
    reduced: boolean;
  }) =>
    reduced
      ? { opacity: 0, transition: { duration: 0 } }
      : {
          y: direction >= 0 ? '-115%' : '115%',
          opacity: 0,
          transition: {
            duration: 0.2,
            ease: [0.32, 0, 0.67, 0] as const,
          },
        },
};

const SUBTITLE_VARIANTS = {
  enter: ({
    direction,
    reduced,
  }: {
    direction: 1 | -1;
    reduced: boolean;
  }) =>
    reduced
      ? { opacity: 1, y: '0%' }
      : {
          y: direction >= 0 ? '115%' : '-115%',
          opacity: 0,
        },
  center: ({ reduced }: { direction: 1 | -1; reduced: boolean }) => ({
    y: '0%',
    opacity: 1,
    transition: reduced
      ? { duration: 0 }
      : {
          type: 'spring' as const,
          stiffness: 420,
          damping: 34,
          mass: 0.78,
          delay: 0.025,
        },
  }),
  exit: ({
    direction,
    reduced,
  }: {
    direction: 1 | -1;
    reduced: boolean;
  }) =>
    reduced
      ? { opacity: 0, transition: { duration: 0 } }
      : {
          y: direction >= 0 ? '-115%' : '115%',
          opacity: 0,
          transition: {
            duration: 0.18,
            ease: [0.32, 0, 0.67, 0] as const,
          },
        },
};

function MonochromeTileMotif({
  variant,
  active,
}: {
  variant: number;
  active: boolean;
}) {
  const strokeOpacity = active ? 0.16 : 0.085;
  const patternIndex = ((variant % 4) + 4) % 4;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 120"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full text-neutral-950 transition-opacity duration-300 dark:text-neutral-50"
      style={{ opacity: strokeOpacity }}
    >
      {patternIndex === 0 ? (
        <g fill="none" stroke="currentColor" strokeWidth="0.9">
          <circle cx="116" cy="116" r="46" />
          <circle cx="116" cy="116" r="76" />
          <circle cx="116" cy="116" r="106" />
        </g>
      ) : patternIndex === 1 ? (
        <g fill="none" stroke="currentColor" strokeWidth="0.9">
          <line x1="24" y1="0" x2="24" y2="120" />
          <line x1="48" y1="0" x2="48" y2="120" />
          <line x1="72" y1="0" x2="72" y2="120" />
          <line x1="96" y1="0" x2="96" y2="120" />
          <line x1="0" y1="88" x2="120" y2="88" />
        </g>
      ) : patternIndex === 2 ? (
        <g fill="none" stroke="currentColor" strokeWidth="0.9">
          <line x1="-10" y1="40" x2="40" y2="-10" />
          <line x1="-10" y1="80" x2="80" y2="-10" />
          <line x1="-10" y1="120" x2="120" y2="-10" />
          <line x1="30" y1="120" x2="120" y2="30" />
          <line x1="70" y1="120" x2="120" y2="70" />
        </g>
      ) : (
        <g fill="none" stroke="currentColor" strokeWidth="0.9">
          <rect x="14" y="14" width="92" height="92" rx="6" />
          <line x1="60" y1="0" x2="60" y2="20" />
          <line x1="60" y1="100" x2="60" y2="120" />
          <line x1="0" y1="60" x2="20" y2="60" />
          <line x1="100" y1="60" x2="120" y2="60" />
        </g>
      )}
    </svg>
  );
}

export function MemberSpotlight({
  members,
  heading = 'The Studio',
  subheading,
  value,
  defaultValue = 0,
  onValueChange,
  allowUnpin = true,
  expansion = 2,
  tileHeight = 108,
  gap = 8,
  radius = 14,
  bounce = 0.18,
  duration = 0.46,
  accentColor,
  ariaLabel = 'Team member spotlight',
  className = '',
  style,
}: MemberSpotlightProps) {
  const prefersReducedMotion = useHydratedReducedMotion();
  const baseId = useId();
  const isControlled = value !== undefined;

  const [uncontrolledPinned, setUncontrolledPinned] = useState<number | null>(
    () => normalizeIndex(defaultValue, members.length),
  );
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [suppressedIndex, setSuppressedIndex] = useState<number | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const stripRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const pinnedIndex = normalizeIndex(
    isControlled ? value : uncontrolledPinned,
    members.length,
  );

  const effectiveHover =
    hoveredIndex !== null && hoveredIndex !== suppressedIndex
      ? hoveredIndex
      : null;
  const effectiveFocus =
    focusedIndex !== null && focusedIndex !== suppressedIndex
      ? focusedIndex
      : null;

  const activeIndex = normalizeIndex(
    effectiveHover ?? effectiveFocus ?? pinnedIndex,
    members.length,
  );

  const [motionTrack, setMotionTrack] = useState<{
    lastIndex: number | null;
    direction: 1 | -1;
  }>({
    lastIndex: activeIndex,
    direction: 1,
  });

  if (motionTrack.lastIndex !== activeIndex) {
    const nextDirection: 1 | -1 =
      activeIndex === null
        ? -1
        : motionTrack.lastIndex === null
          ? 1
          : activeIndex >= motionTrack.lastIndex
            ? 1
            : -1;
    setMotionTrack({
      lastIndex: activeIndex,
      direction: nextDirection,
    });
  }

  const direction = motionTrack.direction;

  const commitPinned = useCallback(
    (next: number | null) => {
      const normalized = normalizeIndex(next, members.length);
      if (!isControlled) {
        setUncontrolledPinned(normalized);
      }
      onValueChange?.(normalized);
    },
    [isControlled, members.length, onValueChange],
  );

  const focusAndPin = useCallback(
    (next: number) => {
      const normalized = normalizeIndex(next, members.length);
      if (normalized === null) return;
      setHoveredIndex(null);
      setSuppressedIndex(null);
      commitPinned(normalized);
      setFocusedIndex(normalized);
      buttonRefs.current[normalized]?.focus();
    },
    [commitPinned, members.length],
  );

  const handleTileClick = useCallback(
    (index: number) => {
      if (pinnedIndex === index && allowUnpin) {
        setSuppressedIndex(index);
        commitPinned(null);
        return;
      }
      setSuppressedIndex(null);
      commitPinned(index);
    },
    [allowUnpin, commitPinned, pinnedIndex],
  );

  const handleTileKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      if (members.length === 0) return;
      switch (event.key) {
        case 'ArrowRight':
        case 'ArrowDown': {
          event.preventDefault();
          focusAndPin((index + 1) % members.length);
          break;
        }
        case 'ArrowLeft':
        case 'ArrowUp': {
          event.preventDefault();
          focusAndPin((index - 1 + members.length) % members.length);
          break;
        }
        case 'Home': {
          event.preventDefault();
          focusAndPin(0);
          break;
        }
        case 'End': {
          event.preventDefault();
          focusAndPin(members.length - 1);
          break;
        }
        case 'Escape': {
          if (pinnedIndex !== null && allowUnpin) {
            event.preventDefault();
            setSuppressedIndex(index);
            commitPinned(null);
          }
          break;
        }
        default:
          break;
      }
    },
    [allowUnpin, commitPinned, focusAndPin, members.length, pinnedIndex],
  );

  const handleStripPointerLeave = useCallback(() => {
    setHoveredIndex(null);
    setSuppressedIndex(null);
  }, []);

  const handleStripBlur = useCallback(
    (event: React.FocusEvent<HTMLDivElement>) => {
      if (!stripRef.current?.contains(event.relatedTarget as Node | null)) {
        setFocusedIndex(null);
        setSuppressedIndex(null);
      }
    },
    [],
  );

  if (members.length === 0) {
    return null;
  }

  const safeExpansion = clamp(
    Number.isFinite(expansion) ? expansion : 2,
    1.2,
    4,
  );
  const safeHeight = clamp(
    Number.isFinite(tileHeight) ? tileHeight : 108,
    64,
    220,
  );
  const safeGap = clamp(Number.isFinite(gap) ? gap : 8, 0, 24);
  const safeRadius = clamp(Number.isFinite(radius) ? radius : 14, 0, 32);
  const safeBounce = clamp(Number.isFinite(bounce) ? bounce : 0.18, 0, 0.5);
  const safeDuration = clamp(
    Number.isFinite(duration) ? duration : 0.46,
    0.15,
    1.2,
  );

  const tileSpring = prefersReducedMotion
    ? { duration: 0 }
    : {
        type: 'spring' as const,
        bounce: safeBounce,
        visualDuration: safeDuration,
      };

  const textTransition = prefersReducedMotion
    ? { duration: 0 }
    : {
        type: 'spring' as const,
        stiffness: 420,
        damping: 34,
        mass: 0.78,
      };

  const activeMember = activeIndex !== null ? members[activeIndex] : null;
  const pinnedMember = pinnedIndex !== null ? members[pinnedIndex] : null;
  const headerKey = activeMember
    ? `member-${activeMember.id}`
    : 'spotlight-heading';
  const displayTitle = activeMember ? activeMember.name : heading;
  const displaySubtitle = activeMember
    ? activeMember.role
    : (subheading ?? `${members.length} members`);
  const titleWords = displayTitle.trim().split(/\s+/).filter(Boolean);

  const isPreviewingUnpinned =
    activeIndex !== null && activeIndex !== pinnedIndex;
  const statusLabel =
    activeIndex === null
      ? 'All'
      : isPreviewingUnpinned
        ? 'Preview'
        : 'Pinned';

  const rovingIndex = focusedIndex ?? pinnedIndex ?? 0;
  const presenceCustom = { direction, reduced: prefersReducedMotion };

  return (
    <section
      aria-label={ariaLabel}
      className={`flex w-full min-w-0 flex-col gap-3.5 select-none ${className}`}
      style={style}
    >
      {/* Screen-reader announcement for committed pin changes only */}
      <output className="sr-only" aria-live="polite">
        {pinnedMember
          ? `${pinnedMember.name}, ${pinnedMember.role} pinned`
          : `${heading} overview`}
      </output>

      {/* Editorial masked kinetic heading & role stage (fixed height prevents layout shift) */}
      <div className="flex min-w-0 items-end justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="relative h-[30px] overflow-hidden sm:h-[36px]">
            <AnimatePresence initial={false} custom={presenceCustom}>
              <motion.h3
                key={headerKey}
                id={`${baseId}-heading`}
                custom={presenceCustom}
                variants={HEADLINE_WRAPPER_VARIANTS}
                initial="enter"
                animate="center"
                exit="exit"
                className="absolute inset-0 m-0 flex items-center truncate text-[21px] leading-none font-semibold tracking-[-0.035em] text-neutral-950 dark:text-neutral-50 sm:text-[26px]"
              >
                <span className="inline-flex min-w-0 items-baseline gap-x-[0.26em] truncate">
                  {titleWords.map((word, wordIdx) => (
                    <motion.span
                      key={`${headerKey}-w-${wordIdx}`}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 1, y: '0%' }
                          : {
                              y: direction >= 0 ? '115%' : '-115%',
                              opacity: 0,
                            }
                      }
                      animate={{ y: '0%', opacity: 1 }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : {
                              ...textTransition,
                              delay: wordIdx * 0.032,
                            }
                      }
                      className="inline-block will-change-transform"
                    >
                      {word}
                    </motion.span>
                  ))}
                </span>
              </motion.h3>
            </AnimatePresence>
          </div>

          <div className="relative mt-0.5 h-[19px] overflow-hidden">
            <AnimatePresence initial={false} custom={presenceCustom}>
              <motion.p
                key={headerKey}
                custom={presenceCustom}
                variants={SUBTITLE_VARIANTS}
                initial="enter"
                animate="center"
                exit="exit"
                className="absolute inset-0 m-0 flex min-w-0 items-center gap-1.5 text-[12.5px] leading-none font-medium tracking-[-0.01em] text-neutral-600 dark:text-neutral-300"
              >
                <span
                  aria-hidden="true"
                  style={
                    activeMember && accentColor
                      ? { backgroundColor: accentColor }
                      : undefined
                  }
                  className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors ${
                    activeMember
                      ? accentColor
                        ? ''
                        : 'bg-neutral-950 dark:bg-white'
                      : 'bg-neutral-400 dark:bg-neutral-500'
                  }`}
                />
                <span className="truncate">{displaySubtitle}</span>
              </motion.p>
            </AnimatePresence>
          </div>
        </div>

        {/* Fixed-width editorial index & pin state metadata */}
        <div className="flex shrink-0 flex-col items-end justify-end gap-0.5 pb-[1px] text-right">
          <span className="font-mono text-[11px] leading-none font-medium tabular-nums text-neutral-600 dark:text-neutral-400">
            <span
              style={
                activeIndex !== null && accentColor
                  ? { color: accentColor }
                  : undefined
              }
              className={
                activeIndex !== null
                  ? accentColor
                    ? 'font-semibold'
                    : 'font-semibold text-neutral-950 dark:text-neutral-50'
                  : 'text-neutral-600 dark:text-neutral-400'
              }
            >
              {activeIndex !== null ? formatIndex(activeIndex + 1) : '—'}
            </span>
            <span className="mx-0.5">/</span>
            <span>{formatIndex(members.length)}</span>
          </span>
          <span className="text-[10px] leading-none font-medium tracking-[0.06em] text-neutral-600 uppercase dark:text-neutral-400">
            {statusLabel}
          </span>
        </div>
      </div>

      {/* Editorial photo strip */}
      <div
        ref={stripRef}
        role="toolbar"
        aria-label="Member portraits"
        aria-orientation="horizontal"
        onPointerLeave={handleStripPointerLeave}
        onBlur={handleStripBlur}
        className="flex w-full min-w-0 items-stretch"
        style={{
          height: `${safeHeight}px`,
          gap: `${safeGap}px`,
        }}
      >
        {members.map((member, index) => {
          const isActive = index === activeIndex;
          const isPinned = index === pinnedIndex;
          const hasPhoto = Boolean(member.image) && !failedImages[member.id];
          const indexLabel = formatIndex(index + 1);
          const monogram = getInitials(member.name, member.initials);
          const tileLabel = hasPhoto
            ? `${member.name}, ${member.role}${isPinned ? ' (pinned)' : ''}`
            : `${indexLabel} ${monogram} — ${member.name}, ${member.role}${isPinned ? ' (pinned)' : ''}`;

          return (
            <motion.button
              key={member.id}
              ref={(el) => {
                buttonRefs.current[index] = el;
              }}
              type="button"
              id={`${baseId}-tile-${index}`}
              aria-pressed={isPinned}
              aria-label={tileLabel}
              tabIndex={index === rovingIndex ? 0 : -1}
              initial={false}
              animate={{
                flexGrow: isActive ? safeExpansion : 1,
              }}
              transition={tileSpring}
              onPointerEnter={(event) => {
                if (event.pointerType !== 'touch') {
                  if (suppressedIndex !== null && suppressedIndex !== index) {
                    setSuppressedIndex(null);
                  }
                  setHoveredIndex(index);
                }
              }}
              onPointerLeave={() => {
                if (suppressedIndex === index) {
                  setSuppressedIndex(null);
                }
              }}
              onClick={() => handleTileClick(index)}
              onFocus={() => setFocusedIndex(index)}
              onKeyDown={(event) => handleTileKeyDown(event, index)}
              className="group relative min-w-0 cursor-pointer overflow-hidden border-0 bg-neutral-100 p-0 text-left outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:bg-neutral-900 dark:focus-visible:ring-white dark:focus-visible:ring-offset-black"
              style={{
                flexBasis: 0,
                flexShrink: 1,
                borderRadius: `${safeRadius}px`,
                WebkitTapHighlightColor: 'transparent',
              }}
            >
              {hasPhoto ? (
                <motion.img
                  src={member.image}
                  alt={member.alt ?? member.name}
                  draggable={false}
                  onError={() =>
                    setFailedImages((prev) =>
                      prev[member.id] ? prev : { ...prev, [member.id]: true },
                    )
                  }
                  initial={false}
                  animate={{
                    scale: isActive ? 1.01 : 1.08,
                    filter: isActive
                      ? 'grayscale(0%) contrast(1.02) brightness(1)'
                      : 'grayscale(100%) contrast(1.02) brightness(0.9)',
                  }}
                  transition={tileSpring}
                  className="pointer-events-none h-full w-full object-cover will-change-transform"
                  style={{
                    objectPosition: member.objectPosition ?? 'center 25%',
                  }}
                />
              ) : (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none relative flex h-full w-full items-center justify-center transition-colors duration-300 ${
                    isActive
                      ? 'bg-neutral-200 text-neutral-950 dark:bg-neutral-800 dark:text-neutral-50'
                      : 'bg-neutral-100 text-neutral-800 dark:bg-neutral-900 dark:text-neutral-200'
                  }`}
                >
                  <MonochromeTileMotif variant={index} active={isActive} />

                  <span className="absolute top-2 left-2.5 hidden font-mono text-[9.5px] leading-none font-medium tabular-nums text-neutral-600 dark:text-neutral-400 sm:inline">
                    {indexLabel}
                  </span>

                  <motion.span
                    initial={false}
                    animate={{
                      scale: isActive ? 1.08 : 0.96,
                    }}
                    transition={tileSpring}
                    className="relative z-10 text-[13px] font-semibold tracking-[-0.04em] will-change-transform sm:text-[15px]"
                  >
                    {monogram}
                  </motion.span>
                </div>
              )}

              {/* Subtle pinned indicator dot in upper-right corner */}
              <motion.span
                aria-hidden="true"
                initial={false}
                animate={{
                  scale: isPinned ? 1 : 0,
                  opacity: isPinned ? 1 : 0,
                }}
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 460, damping: 28 }
                }
                style={
                  accentColor ? { backgroundColor: accentColor } : undefined
                }
                className={`pointer-events-none absolute top-2 right-2 h-2 w-2 rounded-full ring-2 ${
                  hasPhoto
                    ? 'ring-white/85 dark:ring-black/75'
                    : 'ring-neutral-100 dark:ring-neutral-900'
                } ${accentColor ? '' : 'bg-neutral-950 dark:bg-white'}`}
              />

              {/* Crisp inset border / active accent frame */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 transition-shadow duration-200 ${
                  !accentColor
                    ? isActive
                      ? 'ring-2 ring-inset ring-neutral-950/90 dark:ring-white/90'
                      : 'ring-1 ring-inset ring-black/10 dark:ring-white/12'
                    : ''
                }`}
                style={{
                  borderRadius: `${safeRadius}px`,
                  ...(accentColor
                    ? {
                        boxShadow: isActive
                          ? `inset 0 0 0 2px ${accentColor}`
                          : 'inset 0 0 0 1px rgba(128, 128, 128, 0.2)',
                      }
                    : undefined),
                }}
              />
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
