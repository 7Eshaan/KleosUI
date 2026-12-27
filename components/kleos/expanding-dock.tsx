'use client';

import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';

export interface ExpandingDockSpring {
  stiffness?: number;
  damping?: number;
  mass?: number;
}

export interface ExpandingDockItem {
  /** Unique identifier for this dock section. */
  id: string;
  /** Short label revealed when the tab expands and used as its accessible name. */
  label: string;
  /** Icon rendered inside the dock pill button. */
  icon: React.ReactNode;
  /** Custom content rendered inside the morphing tray above the dock. */
  content?: React.ReactNode;
  /** Optional per-section width in pixels for the morphing content tray. */
  panelWidth?: number;
  /** Disables interaction and skips this tab during keyboard navigation. */
  disabled?: boolean;
}

export interface ExpandingDockProps {
  /** Dock items rendered in the tactile pill bar and optional morphing tray. */
  items: readonly ExpandingDockItem[];
  /** Controlled active item ID (`null` when collapsed). */
  activeId?: string | null;
  /** Initial active item ID when uncontrolled. */
  defaultActiveId?: string | null;
  /** Fired whenever the active item changes or dismisses. */
  onActiveIdChange?: (id: string | null) => void;
  /** Fired when an item is explicitly activated by click, tap, or Enter/Space. */
  onItemSelect?: (id: string) => void;
  /** Fired when the pinned state changes (tapping/clicking pins or dismisses). */
  onPinnedChange?: (pinned: boolean) => void;
  /** Default tray width in pixels when an item does not define `panelWidth`. */
  panelWidth?: number;
  /** Maximum tray content height in pixels before scrolling vertically. */
  panelMaxHeight?: number;
  /** Gap in pixels between the dock pill bar and the morphing tray above it. */
  trayGap?: number;
  /** Grace window in milliseconds before an unpinned tray closes on pointer exit. */
  exitGraceMs?: number;
  /** Spring physics applied to tab expansion and tray morphing. */
  spring?: ExpandingDockSpring;
  /** Optional custom surface color (hex) for the dock pill and tray. Defaults to tactile dark monochrome. */
  surfaceColor?: string;
  /** Optional custom color (hex) for the active tab pill highlight. */
  accentColor?: string;
  /** Accessible label for the dock tablist. */
  'aria-label'?: string;
  /** Additional CSS classes on the outer anchor wrapper. */
  className?: string;
  /** Additional CSS classes on the floating tray surface. */
  trayClassName?: string;
  /** Additional CSS classes on the pill icon bar. */
  barClassName?: string;
}

const DEFAULT_SPRING: Required<ExpandingDockSpring> = {
  stiffness: 380,
  damping: 32,
  mass: 0.82,
};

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

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return [r, g, b];
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return [r, g, b];
  }
  return null;
}

function getRelativeLuminance(hex: string): number | null {
  const rgb = parseHexRgb(hex);
  if (!rgb) return null;
  const toLinear = (channel: number) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return (
    0.2126 * toLinear(rgb[0]) +
    0.7152 * toLinear(rgb[1]) +
    0.0722 * toLinear(rgb[2])
  );
}

function getContrastInk(hex: string): '#0a0a0a' | '#ffffff' {
  const lum = getRelativeLuminance(hex);
  if (lum === null) return '#ffffff';
  return lum > 0.179 ? '#0a0a0a' : '#ffffff';
}

export function ExpandingDock({
  items,
  activeId,
  defaultActiveId = null,
  onActiveIdChange,
  onItemSelect,
  onPinnedChange,
  panelWidth = 264,
  panelMaxHeight = 260,
  trayGap = 10,
  exitGraceMs = 160,
  spring,
  surfaceColor,
  accentColor,
  'aria-label': ariaLabel = 'Expanding dock',
  className,
  trayClassName,
  barClassName,
}: ExpandingDockProps) {
  const dockId = useId();
  const prefersReducedMotion = useHydratedReducedMotion();
  const isControlled = activeId !== undefined;

  const initialActiveId = activeId !== undefined ? activeId : defaultActiveId;

  const [uncontrolledActiveId, setUncontrolledActiveId] = useState<
    string | null
  >(defaultActiveId);
  const [pinned, setPinned] = useState<boolean>(initialActiveId !== null);
  const [direction, setDirection] = useState<number>(1);
  const [panelHeight, setPanelHeight] = useState<number>(0);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const measureRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevActiveIdRef = useRef<string | null>(initialActiveId);
  const suppressNextFocusOpenRef = useRef<boolean>(false);

  const resolvedActiveId = isControlled ? activeId : uncontrolledActiveId;

  const activeItem = useMemo(
    () =>
      resolvedActiveId
        ? (items.find((item) => item.id === resolvedActiveId && !item.disabled) ??
          null)
        : null,
    [items, resolvedActiveId],
  );

  const hasTrayContent = Boolean(activeItem && activeItem.content !== undefined);
  const isOpen = activeItem !== null;

  const resolvedSpring = useMemo(
    () => ({
      type: 'spring' as const,
      stiffness: spring?.stiffness ?? DEFAULT_SPRING.stiffness,
      damping: spring?.damping ?? DEFAULT_SPRING.damping,
      mass: spring?.mass ?? DEFAULT_SPRING.mass,
    }),
    [spring?.stiffness, spring?.damping, spring?.mass],
  );

  const pillSpring = useMemo(
    () => ({
      type: 'spring' as const,
      stiffness: Math.round(resolvedSpring.stiffness * 1.12),
      damping: Math.round(resolvedSpring.damping * 1.02),
      mass: Math.max(0.55, Number((resolvedSpring.mass * 0.88).toFixed(2))),
    }),
    [resolvedSpring],
  );

  const cancelClose = useCallback(() => {
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const updatePinned = useCallback(
    (nextPinned: boolean) => {
      setPinned((prev) => {
        if (prev === nextPinned) return prev;
        onPinnedChange?.(nextPinned);
        return nextPinned;
      });
    },
    [onPinnedChange],
  );

  const setActive = useCallback(
    (nextId: string | null) => {
      const prevId = prevActiveIdRef.current;
      if (nextId !== null && prevId !== null && nextId !== prevId) {
        const prevIdx = items.findIndex((item) => item.id === prevId);
        const nextIdx = items.findIndex((item) => item.id === nextId);
        if (prevIdx !== -1 && nextIdx !== -1) {
          setDirection(nextIdx >= prevIdx ? 1 : -1);
        }
      }
      const changed = nextId !== prevId;
      prevActiveIdRef.current = nextId;

      if (!isControlled) {
        setUncontrolledActiveId(nextId);
      }
      if (changed) {
        onActiveIdChange?.(nextId);
      }
    },
    [isControlled, items, onActiveIdChange],
  );

  useEffect(() => {
    const externallyOpened =
      resolvedActiveId !== null && resolvedActiveId !== prevActiveIdRef.current;
    prevActiveIdRef.current = resolvedActiveId;
    if (resolvedActiveId === null) {
      updatePinned(false);
    } else if (externallyOpened) {
      updatePinned(true);
    }
  }, [resolvedActiveId, updatePinned]);

  const dismiss = useCallback(
    (restoreFocusToTab = false) => {
      cancelClose();
      const targetId = prevActiveIdRef.current;
      updatePinned(false);
      setActive(null);

      if (restoreFocusToTab && targetId) {
        const btn = tabRefs.current.get(targetId);
        if (btn && document.activeElement !== btn) {
          suppressNextFocusOpenRef.current = true;
          btn.focus();
        }
      }
    },
    [cancelClose, setActive, updatePinned],
  );

  const scheduleClose = useCallback(() => {
    cancelClose();
    if (pinned) return;

    const delay = Math.max(0, exitGraceMs);
    if (delay === 0) {
      setActive(null);
      return;
    }
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      setActive(null);
    }, delay);
  }, [cancelClose, exitGraceMs, pinned, setActive]);

  useEffect(() => {
    return () => {
      cancelClose();
    };
  }, [cancelClose]);

  // Dismiss on outside pointerdown or Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        dismiss(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const focusInsideRoot = Boolean(
        rootRef.current?.contains(document.activeElement),
      );
      event.preventDefault();
      dismiss(focusInsideRoot);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [dismiss, isOpen]);

  // Observe active tray content height for smooth vertical morphing
  useLayoutEffect(() => {
    if (!hasTrayContent) {
      setPanelHeight(0);
      return;
    }
    const el = measureRef.current;
    if (!el) return;

    const measure = () => {
      const nextHeight = Math.ceil(el.getBoundingClientRect().height);
      if (nextHeight > 0) {
        setPanelHeight(nextHeight);
      }
    };

    measure();

    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [activeItem?.id, hasTrayContent]);

  const handleHoverOpen = useCallback(
    (id: string) => {
      cancelClose();
      // Keep a pinned section stable while moving the pointer unless the user clicks another tab.
      if (pinned && resolvedActiveId !== null && resolvedActiveId !== id) {
        return;
      }
      setActive(id);
    },
    [cancelClose, pinned, resolvedActiveId, setActive],
  );

  const handleTabClick = useCallback(
    (id: string) => {
      cancelClose();
      if (resolvedActiveId === id && pinned) {
        updatePinned(false);
        setActive(null);
        return;
      }
      updatePinned(true);
      setActive(id);
      onItemSelect?.(id);
    },
    [cancelClose, onItemSelect, pinned, resolvedActiveId, setActive, updatePinned],
  );

  const handleTabFocus = useCallback(
    (id: string) => {
      if (suppressNextFocusOpenRef.current) {
        suppressNextFocusOpenRef.current = false;
        return;
      }
      cancelClose();
      setActive(id);
    },
    [cancelClose, setActive],
  );

  const handleRootBlur = useCallback(
    (event: React.FocusEvent<HTMLDivElement>) => {
      const nextTarget = event.relatedTarget as Node | null;
      if (nextTarget && rootRef.current?.contains(nextTarget)) {
        return;
      }
      if (!pinned) {
        scheduleClose();
      }
    },
    [pinned, scheduleClose],
  );

  const handleTabKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>, currentId: string) => {
      const enabledItems = items.filter((item) => !item.disabled);
      if (enabledItems.length === 0) return;

      const currentIdx = enabledItems.findIndex((item) => item.id === currentId);
      if (currentIdx === -1) return;

      let nextIdx: number | null = null;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        nextIdx = (currentIdx + 1) % enabledItems.length;
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        nextIdx =
          (currentIdx - 1 + enabledItems.length) % enabledItems.length;
      } else if (event.key === 'Home') {
        nextIdx = 0;
      } else if (event.key === 'End') {
        nextIdx = enabledItems.length - 1;
      }

      if (nextIdx !== null) {
        event.preventDefault();
        const nextItem = enabledItems[nextIdx];
        if (!nextItem) return;
        cancelClose();
        setActive(nextItem.id);
        tabRefs.current.get(nextItem.id)?.focus();
      }
    },
    [cancelClose, items, setActive],
  );

  // Surface color contrast tokens (tactile dark pill by default; adapts if surfaceColor is customized)
  const surfaceTokens = useMemo(() => {
    if (!surfaceColor) {
      return {
        isLight: false,
        surfaceStyle: undefined as React.CSSProperties | undefined,
        inactiveInk: undefined as string | undefined,
        activeInk: undefined as string | undefined,
        defaultPillBg: undefined as string | undefined,
      };
    }

    const lum = getRelativeLuminance(surfaceColor);
    const isLight = lum !== null && lum > 0.179;
    return {
      isLight,
      surfaceStyle: {
        backgroundColor: surfaceColor,
        color: isLight ? '#0a0a0a' : '#f5f5f5',
        borderColor: isLight
          ? 'rgba(10, 10, 10, 0.14)'
          : 'rgba(255, 255, 255, 0.14)',
      } satisfies React.CSSProperties,
      inactiveInk: isLight
        ? 'rgba(10, 10, 10, 0.58)'
        : 'rgba(245, 245, 245, 0.62)',
      activeInk: isLight ? '#0a0a0a' : '#ffffff',
      defaultPillBg: isLight
        ? 'rgba(10, 10, 10, 0.1)'
        : 'rgba(255, 255, 255, 0.14)',
    };
  }, [surfaceColor]);

  const activePillStyle = useMemo<React.CSSProperties | undefined>(() => {
    if (accentColor) {
      return { backgroundColor: accentColor };
    }
    if (surfaceTokens.defaultPillBg) {
      return { backgroundColor: surfaceTokens.defaultPillBg };
    }
    return undefined;
  }, [accentColor, surfaceTokens.defaultPillBg]);

  const resolvedActiveInk = accentColor
    ? getContrastInk(accentColor)
    : surfaceTokens.activeInk;

  const firstEnabledId = useMemo(
    () => items.find((item) => !item.disabled)?.id ?? null,
    [items],
  );

  const focusableTabId = activeItem?.id ?? firstEnabledId;
  const targetTrayWidth = activeItem?.panelWidth ?? panelWidth;
  const resolvedGap = Math.max(0, trayGap);

  return (
    <div
      ref={rootRef}
      data-open={isOpen ? 'true' : 'false'}
      data-pinned={pinned ? 'true' : 'false'}
      onPointerEnter={(event) => {
        if (event.pointerType !== 'touch') cancelClose();
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== 'touch') scheduleClose();
      }}
      onBlur={handleRootBlur}
      className={cx(
        'relative inline-flex max-w-full flex-col items-center select-none',
        className,
      )}
    >
      {/* Tactile dark pill icon bar (rendered first in DOM so Tab moves into open tray) */}
      <div
        ref={barRef}
        role="tablist"
        aria-label={ariaLabel}
        style={surfaceTokens.surfaceStyle}
        className={cx(
          'relative z-10 inline-flex max-w-full items-center gap-[3px] rounded-full border p-[5px] transition-shadow',
          !surfaceColor &&
            'border-white/[0.11] bg-[#111111] text-neutral-100 shadow-[0_12px_30px_-8px_rgba(0,0,0,0.42),0_2px_6px_rgba(0,0,0,0.22),inset_0_1px_0_rgba(255,255,255,0.08)] dark:border-white/[0.14] dark:bg-[#161616] dark:shadow-[0_14px_34px_-8px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(255,255,255,0.09)]',
          surfaceColor &&
            'shadow-[0_10px_28px_-8px_rgba(0,0,0,0.28),0_2px_6px_rgba(0,0,0,0.12)]',
          barClassName,
        )}
      >
        {items.map((item) => {
          const isActive = activeItem?.id === item.id;
          const isFocusable = focusableTabId === item.id;
          const itemHasContent = item.content !== undefined;

          return (
            <motion.button
              key={item.id}
              ref={(node) => {
                if (node) {
                  tabRefs.current.set(item.id, node);
                } else {
                  tabRefs.current.delete(item.id);
                }
              }}
              id={`${dockId}-tab-${item.id}`}
              type="button"
              role="tab"
              tabIndex={item.disabled ? -1 : isFocusable ? 0 : -1}
              disabled={item.disabled}
              aria-selected={isActive}
              aria-expanded={itemHasContent ? isActive : undefined}
              aria-controls={
                itemHasContent ? `${dockId}-panel-${item.id}` : undefined
              }
              aria-label={item.label}
              data-active={isActive ? 'true' : 'false'}
              data-pinned={isActive && pinned ? 'true' : 'false'}
              onPointerEnter={(event) => {
                if (event.pointerType !== 'touch' && !item.disabled) {
                  handleHoverOpen(item.id);
                }
              }}
              onFocus={() => {
                if (!item.disabled) {
                  handleTabFocus(item.id);
                }
              }}
              onClick={() => {
                if (!item.disabled) {
                  handleTabClick(item.id);
                }
              }}
              onKeyDown={(event) => handleTabKeyDown(event, item.id)}
              layout={!prefersReducedMotion}
              transition={prefersReducedMotion ? { duration: 0 } : pillSpring}
              style={{
                color: isActive ? resolvedActiveInk : surfaceTokens.inactiveInk,
              }}
              className={cx(
                'relative inline-flex h-8 min-w-8 shrink-0 cursor-pointer items-center justify-center rounded-full whitespace-nowrap transition-colors duration-150 outline-none',
                surfaceTokens.isLight
                  ? 'focus-visible:ring-2 focus-visible:ring-neutral-950/80 focus-visible:ring-offset-1 focus-visible:ring-offset-white'
                  : 'focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-1 focus-visible:ring-offset-neutral-950',
                isActive ? 'px-2.5' : 'px-2',
                !surfaceColor &&
                  !isActive &&
                  'text-neutral-400 hover:bg-white/[0.06] hover:text-neutral-100',
                !surfaceColor && !accentColor && isActive && 'text-white',
                item.disabled && 'cursor-not-allowed opacity-35',
              )}
            >
              {isActive ? (
                <motion.span
                  layoutId={`expanding-dock-pill-${dockId}`}
                  aria-hidden="true"
                  style={activePillStyle}
                  transition={
                    prefersReducedMotion ? { duration: 0 } : pillSpring
                  }
                  className={cx(
                    'pointer-events-none absolute inset-0 z-0 rounded-full',
                    !accentColor &&
                      !surfaceColor &&
                      'bg-white/[0.15] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]',
                    pinned && 'ring-1 ring-inset ring-white/25',
                  )}
                />
              ) : null}

              <span
                aria-hidden="true"
                className="relative z-10 inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center"
              >
                {item.icon}
              </span>

              <motion.span
                aria-hidden={!isActive}
                initial={false}
                animate={
                  isActive
                    ? { width: 'auto', opacity: 1, marginLeft: 5 }
                    : { width: 0, opacity: 0, marginLeft: 0 }
                }
                transition={
                  prefersReducedMotion
                    ? { duration: 0 }
                    : isActive
                      ? {
                          width: pillSpring,
                          marginLeft: pillSpring,
                          opacity: { duration: 0.14, delay: 0.04 },
                        }
                      : {
                          width: { duration: 0.14, ease: 'easeInOut' },
                          marginLeft: { duration: 0.14, ease: 'easeInOut' },
                          opacity: { duration: 0.07 },
                        }
                }
                className="relative z-10 inline-flex items-center overflow-hidden"
              >
                <span className="text-[12px] leading-none font-medium tracking-[-0.01em]">
                  {item.label}
                </span>
              </motion.span>
            </motion.button>
          );
        })}
      </div>

      {/* Morphing content tray positioned above the dock bar with an invisible gap bridge */}
      <AnimatePresence initial={false}>
        {hasTrayContent && activeItem ? (
          <motion.div
            key="expanding-dock-tray-wrapper"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 6, scale: 0.97 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 5, scale: 0.97 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.16, ease: [0.22, 1, 0.36, 1] }
            }
            style={{
              paddingBottom: resolvedGap,
              minWidth: '100%',
            }}
            className="absolute bottom-full left-1/2 z-20 flex -translate-x-1/2 justify-center"
          >
            <motion.div
              initial={false}
              animate={{
                width: targetTrayWidth,
                height: panelHeight > 0 ? panelHeight : 'auto',
              }}
              transition={
                prefersReducedMotion ? { duration: 0 } : resolvedSpring
              }
              style={{
                maxWidth: 'calc(100vw - 24px)',
                ...surfaceTokens.surfaceStyle,
              }}
              className={cx(
                'overflow-hidden rounded-[18px] border',
                !surfaceColor &&
                  'border-white/[0.11] bg-[#111111] text-neutral-100 shadow-[0_18px_42px_-12px_rgba(0,0,0,0.48),0_4px_12px_rgba(0,0,0,0.24),inset_0_1px_0_rgba(255,255,255,0.08)] dark:border-white/[0.14] dark:bg-[#161616] dark:shadow-[0_20px_48px_-12px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.09)]',
                surfaceColor &&
                  'shadow-[0_16px_38px_-12px_rgba(0,0,0,0.32),0_4px_12px_rgba(0,0,0,0.14)]',
                trayClassName,
              )}
            >
              <div
                ref={measureRef}
                style={{ maxHeight: panelMaxHeight }}
                className="overflow-y-auto p-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                <AnimatePresence
                  mode="popLayout"
                  initial={false}
                  custom={direction}
                >
                  <motion.div
                    key={activeItem.id}
                    id={`${dockId}-panel-${activeItem.id}`}
                    role="tabpanel"
                    aria-labelledby={`${dockId}-tab-${activeItem.id}`}
                    custom={direction}
                    variants={{
                      enter: (dir: number) =>
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, x: dir * 12 },
                      center: { opacity: 1, x: 0 },
                      exit: (dir: number) =>
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, x: dir * -10 },
                    }}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : {
                            x: resolvedSpring,
                            opacity: { duration: 0.14, ease: 'easeOut' },
                          }
                    }
                    className="w-full"
                  >
                    {activeItem.content}
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
