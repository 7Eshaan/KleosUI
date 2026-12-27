'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { motion } from 'motion/react';

export type TabsVariant = 'pill' | 'segmented' | 'underline';
export type TabsIconAnimation = 'selected' | 'always' | 'none';
export type TabsSize = 'sm' | 'md' | 'lg';

interface TabsContextValue {
  variant: TabsVariant;
  iconAnimation: TabsIconAnimation;
  size: TabsSize;
  activeValue: string | undefined;
  sound: boolean;
  dir: 'ltr' | 'rtl';
  indicatorClassName?: string;
  indicatorStyle?: React.CSSProperties;
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext(): TabsContextValue {
  const ctx = useContext(TabsContext);
  if (!ctx) {
    throw new Error('Tabs sub-components must be used within <Tabs>.');
  }
  return ctx;
}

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

function useSoftTick(enabled: boolean) {
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  return useCallback(() => {
    if (!enabled || typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    try {
      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.022);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.028);
    } catch {
      // Ignore audio errors when blocked by autoplay policies
    }
  }, [enabled]);
}

export interface TabsProps {
  /** Controlled active tab value. */
  value?: string;
  /** Uncontrolled initial active tab value. */
  defaultValue?: string;
  /** Callback fired when the active tab changes. */
  onValueChange?: (value: string) => void;
  /** Visual indicator presentation style. */
  variant?: TabsVariant;
  /** Controls when trigger icons animate. */
  iconAnimation?: TabsIconAnimation;
  /** Sizing preset for triggers. */
  size?: TabsSize;
  /** Play a subtle synthesized tactile click on tab change. */
  sound?: boolean;
  /** Reading direction for keyboard navigation and layout. */
  dir?: 'ltr' | 'rtl';
  /** Whether keyboard focus automatically activates tabs or requires Enter/Space. */
  activationMode?: 'automatic' | 'manual';
  /** Custom CSS classes for the sliding indicator element. */
  indicatorClassName?: string;
  /** Inline styles for the sliding indicator element. */
  indicatorStyle?: React.CSSProperties;
  /** Additional CSS classes on the root element. */
  className?: string;
  children: React.ReactNode;
}

export function Tabs({
  value,
  defaultValue,
  onValueChange,
  variant = 'segmented',
  iconAnimation = 'selected',
  size = 'md',
  sound = false,
  dir = 'ltr',
  activationMode = 'automatic',
  indicatorClassName,
  indicatorStyle,
  className,
  children,
}: TabsProps) {
  const isControlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState<string | undefined>(
    defaultValue,
  );
  const activeValue = isControlled ? value : uncontrolledValue;
  const playTick = useSoftTick(sound);

  const handleValueChange = useCallback(
    (next: string) => {
      if (!isControlled) {
        setUncontrolledValue(next);
      }
      playTick();
      onValueChange?.(next);
    },
    [isControlled, onValueChange, playTick],
  );

  const contextValue = useMemo<TabsContextValue>(
    () => ({
      variant,
      iconAnimation,
      size,
      activeValue,
      sound,
      dir,
      indicatorClassName,
      indicatorStyle,
    }),
    [
      variant,
      iconAnimation,
      size,
      activeValue,
      sound,
      dir,
      indicatorClassName,
      indicatorStyle,
    ],
  );

  return (
    <TabsContext.Provider value={contextValue}>
      <TabsPrimitive.Root
        value={activeValue}
        defaultValue={defaultValue}
        onValueChange={handleValueChange}
        dir={dir}
        activationMode={activationMode}
        className={cx('flex flex-col', className)}
      >
        {children}
      </TabsPrimitive.Root>
    </TabsContext.Provider>
  );
}

export interface TabsListProps {
  /** Accessible label describing the tab list. */
  'aria-label'?: string;
  /** Additional CSS classes on the outer wrapper. */
  className?: string;
  /** Additional CSS classes on the scrollable inner track. */
  trackClassName?: string;
  children: React.ReactNode;
}

interface IndicatorMetrics {
  left: number;
  width: number;
  height: number;
  ready: boolean;
  animate: boolean;
}

export function TabsList({
  'aria-label': ariaLabel,
  className,
  trackClassName,
  children,
}: TabsListProps) {
  const { variant, activeValue, dir, indicatorClassName, indicatorStyle } =
    useTabsContext();
  const prefersReducedMotion = useHydratedReducedMotion();

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const hasScrolledOnceRef = useRef<boolean>(false);

  const [metrics, setMetrics] = useState<IndicatorMetrics>({
    left: 0,
    width: 0,
    height: 0,
    ready: false,
    animate: false,
  });
  const [fadeState, setFadeState] = useState<{ left: boolean; right: boolean }>({
    left: false,
    right: false,
  });

  const updateFades = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const maxScroll = scroller.scrollWidth - scroller.clientWidth;
    if (maxScroll <= 2) {
      setFadeState({ left: false, right: false });
      return;
    }
    const sl = Math.abs(scroller.scrollLeft);
    if (dir === 'rtl') {
      setFadeState({
        left: sl < maxScroll - 2,
        right: sl > 2,
      });
    } else {
      setFadeState({
        left: sl > 2,
        right: sl < maxScroll - 2,
      });
    }
  }, [dir]);

  const measureIndicator = useCallback(
    (scrollIntoView: boolean) => {
      const track = trackRef.current;
      const scroller = scrollerRef.current;
      if (!track) return;

      const activeEl = track.querySelector<HTMLElement>(
        '[role="tab"][data-state="active"]',
      );
      if (!activeEl) return;

      const trackRect = track.getBoundingClientRect();
      const activeRect = activeEl.getBoundingClientRect();

      setMetrics((prev) => ({
        left: activeRect.left - trackRect.left,
        width: activeRect.width,
        height: activeRect.height,
        ready: true,
        animate: prev.ready,
      }));

      if (scrollIntoView && scroller) {
        const scrollerRect = scroller.getBoundingClientRect();
        const pad = 28;
        if (activeRect.left < scrollerRect.left + pad) {
          const delta = activeRect.left - (scrollerRect.left + pad);
          scroller.scrollBy({
            left: delta,
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
          });
        } else if (activeRect.right > scrollerRect.right - pad) {
          const delta = activeRect.right - (scrollerRect.right - pad);
          scroller.scrollBy({
            left: delta,
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
          });
        }
      }
    },
    [prefersReducedMotion],
  );

  // Re-measure indicator whenever active tab, variant, direction, or children change
  const measureTrigger = `${activeValue ?? ''}|${variant}|${dir}`;
  useLayoutEffect(() => {
    const shouldScroll = hasScrolledOnceRef.current && measureTrigger.length > 0;
    measureIndicator(shouldScroll);
    updateFades();
    hasScrolledOnceRef.current = true;
  }, [measureTrigger, measureIndicator, updateFades]);

  // Re-measure on container or tab resize
  useEffect(() => {
    const track = trackRef.current;
    const scroller = scrollerRef.current;
    if (!track || !scroller || typeof ResizeObserver === 'undefined') return;

    const ro = new ResizeObserver(() => {
      measureIndicator(false);
      updateFades();
    });
    ro.observe(track);
    ro.observe(scroller);
    return () => ro.disconnect();
  }, [measureIndicator, updateFades]);

  const maskImage = useMemo(() => {
    if (fadeState.left && fadeState.right) {
      return 'linear-gradient(to right, transparent 0px, black 22px, black calc(100% - 22px), transparent 100%)';
    }
    if (fadeState.left) {
      return 'linear-gradient(to right, transparent 0px, black 22px, black 100%)';
    }
    if (fadeState.right) {
      return 'linear-gradient(to right, black 0px, black calc(100% - 22px), transparent 100%)';
    }
    return undefined;
  }, [fadeState.left, fadeState.right]);

  const outerStyles =
    variant === 'segmented'
      ? 'rounded-xl bg-neutral-100 p-1 ring-1 ring-neutral-200 dark:bg-neutral-900 dark:ring-neutral-800'
      : variant === 'underline'
        ? 'border-b border-neutral-200 dark:border-neutral-800'
        : '';

  const indicatorVariantStyles =
    variant === 'segmented'
      ? 'top-0 bottom-0 rounded-[9px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.08),0_0_0_1px_rgba(0,0,0,0.04)] dark:bg-neutral-800 dark:shadow-[0_1px_3px_rgba(0,0,0,0.5),0_0_0_1px_rgba(255,255,255,0.08)]'
      : variant === 'pill'
        ? 'top-0 bottom-0 rounded-full bg-neutral-950 shadow-[0_1px_3px_rgba(0,0,0,0.2)] dark:bg-white dark:shadow-[0_1px_3px_rgba(0,0,0,0.4)]'
        : 'bottom-0 h-[2px] rounded-full bg-neutral-950 dark:bg-white';

  return (
    <div className={cx('relative max-w-full', outerStyles, className)}>
      <div
        ref={scrollerRef}
        onScroll={updateFades}
        className="overflow-x-auto [&::-webkit-scrollbar]:hidden"
        style={{
          scrollbarWidth: 'none',
          WebkitMaskImage: maskImage,
          maskImage,
        }}
      >
        <TabsPrimitive.List
          ref={trackRef}
          aria-label={ariaLabel}
          className={cx(
            'relative inline-flex min-w-full items-center',
            variant === 'pill' && 'gap-1',
            variant === 'segmented' && 'gap-0.5',
            variant === 'underline' && 'gap-1',
            trackClassName,
          )}
        >
          {metrics.ready ? (
            <motion.span
              aria-hidden="true"
              style={indicatorStyle}
              className={cx(
                'pointer-events-none absolute left-0 z-0',
                indicatorVariantStyles,
                indicatorClassName,
              )}
              initial={false}
              animate={{
                x: metrics.left,
                width: metrics.width,
              }}
              transition={
                prefersReducedMotion || !metrics.animate
                  ? { duration: 0 }
                  : {
                      type: 'spring',
                      stiffness: 450,
                      damping: 33,
                      mass: 0.72,
                    }
              }
            />
          ) : null}
          {children}
        </TabsPrimitive.List>
      </div>
    </div>
  );
}

export interface TabsTriggerProps {
  /** Unique value matching its corresponding TabsContent. */
  value: string;
  /** Optional icon rendered before the label. */
  icon?: React.ReactNode;
  /** Optional subtle badge rendered after the label. */
  badge?: React.ReactNode;
  /** Disables interaction and removes from keyboard tabbing order. */
  disabled?: boolean;
  /** Additional CSS classes for custom trigger styling. */
  className?: string;
  children: React.ReactNode;
}

const SIZE_CLASSES: Record<TabsSize, string> = {
  sm: 'px-2.5 py-1.5 text-xs gap-1.5',
  md: 'px-3.5 py-2 text-sm gap-2',
  lg: 'px-4 py-2.5 text-sm gap-2',
};

export function TabsTrigger({
  value,
  icon,
  badge,
  disabled = false,
  className,
  children,
}: TabsTriggerProps) {
  const { variant, iconAnimation, size, activeValue } = useTabsContext();
  const prefersReducedMotion = useHydratedReducedMotion();
  const isSelected = activeValue === value;
  const [hovered, setHovered] = useState<boolean>(false);

  const stateColor =
    variant === 'pill'
      ? isSelected
        ? 'text-white dark:text-black'
        : 'text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white'
      : isSelected
        ? 'text-neutral-950 dark:text-white'
        : 'text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white';

  const iconColor =
    variant === 'pill'
      ? isSelected
        ? 'text-white dark:text-black'
        : 'text-neutral-500 dark:text-neutral-400'
      : isSelected
        ? 'text-neutral-950 dark:text-white'
        : 'text-neutral-500 dark:text-neutral-400';

  const shouldPopIcon =
    !prefersReducedMotion &&
    !disabled &&
    ((iconAnimation === 'selected' && isSelected) ||
      (iconAnimation === 'always' && (isSelected || hovered)));

  return (
    <TabsPrimitive.Trigger
      value={value}
      disabled={disabled}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      className={cx(
        'relative z-10 inline-flex shrink-0 cursor-pointer items-center justify-center font-medium whitespace-nowrap transition-colors duration-150 select-none',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white',
        variant === 'pill' && 'rounded-full',
        variant === 'segmented' && 'rounded-[9px]',
        variant === 'underline' && 'rounded-t-md pb-2.5',
        SIZE_CLASSES[size],
        stateColor,
        disabled &&
          'cursor-not-allowed opacity-40 hover:text-neutral-600 dark:hover:text-neutral-400',
        className,
      )}
    >
      {icon ? (
        <motion.span
          aria-hidden="true"
          className={cx(
            'inline-flex shrink-0 items-center justify-center transition-colors duration-150',
            iconColor,
          )}
          animate={
            shouldPopIcon
              ? {
                  scale: isSelected ? [1, 1.18, 1] : 1.09,
                  rotate: isSelected ? [0, -8, 0] : -4,
                }
              : { scale: 1, rotate: 0 }
          }
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 520, damping: 24 }
          }
        >
          {icon}
        </motion.span>
      ) : null}

      <span>{children}</span>

      {badge !== undefined ? (
        <span
          className={cx(
            'inline-flex items-center rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none tabular-nums transition-colors',
            variant === 'pill' && isSelected
              ? 'bg-white/20 text-white dark:bg-black/15 dark:text-black'
              : 'bg-neutral-200/80 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300',
          )}
        >
          {badge}
        </span>
      ) : null}
    </TabsPrimitive.Trigger>
  );
}

export interface TabsContentProps {
  /** Value matching the controlling TabsTrigger. */
  value: string;
  /** Keep content mounted in DOM while inactive. */
  forceMount?: true;
  /** Additional CSS classes on the panel. */
  className?: string;
  children: React.ReactNode;
}

export function TabsContent({
  value,
  forceMount,
  className,
  children,
}: TabsContentProps) {
  const prefersReducedMotion = useHydratedReducedMotion();

  return (
    <TabsPrimitive.Content
      value={value}
      forceMount={forceMount}
      className={cx(
        'mt-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white data-[state=inactive]:hidden',
        className,
      )}
    >
      <motion.div
        key={value}
        initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }
        }
      >
        {children}
      </motion.div>
    </TabsPrimitive.Content>
  );
}
