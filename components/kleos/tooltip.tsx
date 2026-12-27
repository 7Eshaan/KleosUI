'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  type MotionValue,
} from 'motion/react';

export type TooltipSide = 'top' | 'right' | 'bottom' | 'left';
export type TooltipAlign = 'start' | 'center' | 'end';
export type TooltipFollowCursor = boolean | 'x' | 'y';
export type TooltipTouchBehavior = 'long-press' | 'tap' | 'none';

const ProviderPresenceContext = createContext<boolean>(false);

/**
 * Passed via spread instead of a JSX `asChild` attribute so the shadcn CLI's
 * Base UI transform does not strip it or rewrite Radix primitives to `render`.
 */
const slotProps = { asChild: true } as const;

interface TooltipInstanceContextValue {
  open: boolean;
  setOpen: (next: boolean) => void;
  followCursor: TooltipFollowCursor;
  touchBehavior: TooltipTouchBehavior;
  followX: MotionValue<number>;
  followY: MotionValue<number>;
  rawX: MotionValue<number>;
  rawY: MotionValue<number>;
  triggerRef: React.RefObject<HTMLElement | null>;
}

const TooltipInstanceContext =
  createContext<TooltipInstanceContextValue | null>(null);

function useTooltipInstance(): TooltipInstanceContextValue {
  const ctx = useContext(TooltipInstanceContext);
  if (!ctx) {
    throw new Error('Tooltip sub-components must be used within <Tooltip>.');
  }
  return ctx;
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

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export interface TooltipProviderProps {
  /** Warmup delay in milliseconds before the first tooltip opens. */
  delayDuration?: number;
  /** Shared grace window in milliseconds to skip warmup when moving between tooltips. */
  skipDelayDuration?: number;
  /** Disables keeping the tooltip open when hovering over its content. */
  disableHoverableContent?: boolean;
  children: React.ReactNode;
}

export function TooltipProvider({
  delayDuration = 360,
  skipDelayDuration = 300,
  disableHoverableContent = false,
  children,
}: TooltipProviderProps) {
  return (
    <ProviderPresenceContext.Provider value={true}>
      <TooltipPrimitive.Provider
        delayDuration={delayDuration}
        skipDelayDuration={skipDelayDuration}
        disableHoverableContent={disableHoverableContent}
      >
        {children}
      </TooltipPrimitive.Provider>
    </ProviderPresenceContext.Provider>
  );
}

export interface TooltipProps {
  /** Controlled open state. */
  open?: boolean;
  /** Uncontrolled initial open state. */
  defaultOpen?: boolean;
  /** Callback fired when open state changes. */
  onOpenChange?: (open: boolean) => void;
  /** Optional per-tooltip delay override in milliseconds. */
  delayDuration?: number;
  /** Disables hoverable grace over tooltip content. */
  disableHoverableContent?: boolean;
  /** Smoothly track cursor movement along one or both axes while hovering the trigger. */
  followCursor?: TooltipFollowCursor;
  /** How touch pointers reveal the tooltip without blocking normal clicks. */
  touchBehavior?: TooltipTouchBehavior;
  /** Simple mode: supply tooltip content directly and wrap the trigger as children. */
  content?: React.ReactNode;
  /** Simple mode: optional keyboard shortcut badge. */
  shortcut?: string;
  /** Simple mode: preferred placement side. */
  side?: TooltipSide;
  /** Simple mode: alignment along the side axis. */
  align?: TooltipAlign;
  /** Simple mode: gap in pixels between trigger and tooltip. */
  sideOffset?: number;
  /** Simple mode: show pointer arrow. */
  arrow?: boolean;
  /** Simple mode: custom className for TooltipContent. */
  contentClassName?: string;
  /** Simple mode: custom inline styles for TooltipContent. */
  contentStyle?: React.CSSProperties;
  children: React.ReactNode;
}

export function Tooltip({
  open,
  defaultOpen = false,
  onOpenChange,
  delayDuration,
  disableHoverableContent,
  followCursor = false,
  touchBehavior = 'long-press',
  content,
  shortcut,
  side = 'top',
  align = 'center',
  sideOffset = 8,
  arrow = true,
  contentClassName,
  contentStyle,
  children,
}: TooltipProps) {
  const hasProvider = useContext(ProviderPresenceContext);
  const isControlled = open !== undefined;
  const [uncontrolledOpen, setUncontrolledOpen] = useState<boolean>(defaultOpen);
  const isOpen = isControlled ? open : uncontrolledOpen;

  const triggerRef = useRef<HTMLElement | null>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const followX = useSpring(rawX, { stiffness: 360, damping: 28, mass: 0.4 });
  const followY = useSpring(rawY, { stiffness: 360, damping: 28, mass: 0.4 });

  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolledOpen(next);
      if (!next) {
        rawX.set(0);
        rawY.set(0);
      }
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange, rawX, rawY],
  );

  const instanceValue = useMemo<TooltipInstanceContextValue>(
    () => ({
      open: isOpen,
      setOpen: handleOpenChange,
      followCursor,
      touchBehavior,
      followX,
      followY,
      rawX,
      rawY,
      triggerRef,
    }),
    [
      isOpen,
      handleOpenChange,
      followCursor,
      touchBehavior,
      followX,
      followY,
      rawX,
      rawY,
    ],
  );

  const tree = (
    <TooltipInstanceContext.Provider value={instanceValue}>
      <TooltipPrimitive.Root
        open={isOpen}
        onOpenChange={handleOpenChange}
        delayDuration={delayDuration}
        disableHoverableContent={disableHoverableContent}
      >
        {content !== undefined ? (
          <>
            <TooltipTrigger {...slotProps}>{children}</TooltipTrigger>
            <TooltipContent
              side={side}
              align={align}
              sideOffset={sideOffset}
              arrow={arrow}
              shortcut={shortcut}
              className={contentClassName}
              style={contentStyle}
            >
              {content}
            </TooltipContent>
          </>
        ) : (
          children
        )}
      </TooltipPrimitive.Root>
    </TooltipInstanceContext.Provider>
  );

  if (hasProvider) return tree;
  return <TooltipProvider>{tree}</TooltipProvider>;
}

export interface TooltipTriggerProps
  extends React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Trigger> {}

export function TooltipTrigger({
  onPointerMove,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  onPointerLeave,
  ...props
}: TooltipTriggerProps) {
  const {
    open,
    setOpen,
    followCursor,
    touchBehavior,
    rawX,
    rawY,
    triggerRef,
  } = useTooltipInstance();

  const longPressTimerRef = useRef<number | null>(null);
  const autoHideTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    if (autoHideTimerRef.current !== null) {
      window.clearTimeout(autoHideTimerRef.current);
      autoHideTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  // Dismiss touch-opened tooltip on outside tap
  useEffect(() => {
    if (!open || touchBehavior === 'none') return;
    const onOutsideTouch = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') return;
      const node = triggerRef.current;
      if (node && event.target instanceof Node && !node.contains(event.target)) {
        setOpen(false);
      }
    };
    window.addEventListener('pointerdown', onOutsideTouch, { passive: true });
    return () => window.removeEventListener('pointerdown', onOutsideTouch);
  }, [open, setOpen, touchBehavior, triggerRef]);

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerMove?.(e);
    if (!followCursor || e.pointerType === 'touch') return;
    const el = triggerRef.current ?? e.currentTarget;
    const rect = el.getBoundingClientRect();
    const dx = clamp(
      e.clientX - (rect.left + rect.width / 2),
      -rect.width * 0.65,
      rect.width * 0.65,
    );
    const dy = clamp(
      e.clientY - (rect.top + rect.height / 2),
      -rect.height * 0.65,
      rect.height * 0.65,
    );
    rawX.set(followCursor === 'y' ? 0 : dx);
    rawY.set(followCursor === 'x' ? 0 : dy);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerDown?.(e);
    if (e.pointerType !== 'touch' || touchBehavior === 'none') return;
    clearTimers();
    if (touchBehavior === 'tap') {
      setOpen(!open);
      return;
    }
    longPressTimerRef.current = window.setTimeout(() => {
      setOpen(true);
      autoHideTimerRef.current = window.setTimeout(() => setOpen(false), 2400);
    }, 360);
  };

  const handlePointerEnd = (
    e: React.PointerEvent<HTMLButtonElement>,
    cb?: React.PointerEventHandler<HTMLButtonElement>,
  ) => {
    cb?.(e);
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  return (
    <TooltipPrimitive.Trigger
      ref={(node) => {
        triggerRef.current = node;
      }}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerUp={(e) => handlePointerEnd(e, onPointerUp)}
      onPointerCancel={(e) => handlePointerEnd(e, onPointerCancel)}
      onPointerLeave={(e) => {
        handlePointerEnd(e, onPointerLeave);
        rawX.set(0);
        rawY.set(0);
      }}
      {...props}
    />
  );
}

export interface TooltipContentProps {
  /** Preferred side relative to the trigger (collision-aware). */
  side?: TooltipSide;
  /** Alignment along the chosen side. */
  align?: TooltipAlign;
  /** Distance in pixels between the trigger and tooltip. */
  sideOffset?: number;
  /** Offset in pixels along the alignment axis. */
  alignOffset?: number;
  /** Minimum viewport padding in pixels before flipping/shifting. */
  collisionPadding?: number;
  /** Show a crisp directional pointer arrow. */
  arrow?: boolean;
  /** Optional subtle keyboard shortcut hint rendered next to the label. */
  shortcut?: string;
  /** Additional CSS classes on the tooltip surface. */
  className?: string;
  /** Inline styles on the tooltip surface (backgroundColor also tints the arrow). */
  style?: React.CSSProperties;
  children: React.ReactNode;
}

function getOriginVector(side: TooltipSide): { x: number; y: number } {
  switch (side) {
    case 'top':
      return { x: 0, y: 5 };
    case 'bottom':
      return { x: 0, y: -5 };
    case 'left':
      return { x: 5, y: 0 };
    case 'right':
      return { x: -5, y: 0 };
  }
}

export function TooltipContent({
  side = 'top',
  align = 'center',
  sideOffset = 8,
  alignOffset = 0,
  collisionPadding = 10,
  arrow = true,
  shortcut,
  className,
  style,
  children,
}: TooltipContentProps) {
  const { open, followCursor, followX, followY } = useTooltipInstance();
  const reducedMotion = useHydratedReducedMotion();
  const [observedSide, setObservedSide] = useState<{
    requested: TooltipSide;
    actual: TooltipSide;
  } | null>(null);
  const contentElRef = useRef<HTMLDivElement | null>(null);

  const resolvedSide =
    observedSide && observedSide.requested === side
      ? observedSide.actual
      : side;

  const attachContentRef = useCallback(
    (node: HTMLDivElement | null) => {
      contentElRef.current = node;
      if (!node) return;
      const attr = node.getAttribute('data-side') as TooltipSide | null;
      if (attr) setObservedSide({ requested: side, actual: attr });
    },
    [side],
  );

  useEffect(() => {
    if (!open) return;
    const node = contentElRef.current;
    if (!node || typeof MutationObserver === 'undefined') return;

    const readSide = () => {
      const attr = node.getAttribute('data-side') as TooltipSide | null;
      if (attr) setObservedSide({ requested: side, actual: attr });
    };

    const mo = new MutationObserver(readSide);
    mo.observe(node, { attributes: true, attributeFilter: ['data-side'] });
    return () => mo.disconnect();
  }, [open, side]);

  const originOffset = getOriginVector(resolvedSide);
  const showArrow = arrow && !followCursor;

  return (
    <TooltipPrimitive.Portal forceMount>
      <AnimatePresence>
        {open ? (
          <TooltipPrimitive.Content
            ref={attachContentRef}
            forceMount
            {...slotProps}
            side={side}
            align={align}
            sideOffset={sideOffset}
            alignOffset={alignOffset}
            collisionPadding={collisionPadding}
          >
            <div className="z-50 outline-none">
              <motion.div
                style={{
                  ...style,
                  transformOrigin: 'var(--radix-tooltip-content-transform-origin)',
                  x: followCursor && !reducedMotion ? followX : undefined,
                  y: followCursor && !reducedMotion ? followY : undefined,
                }}
                initial={
                  reducedMotion
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        scale: 0.92,
                        x: originOffset.x,
                        y: originOffset.y,
                      }
                }
                animate={
                  reducedMotion
                    ? { opacity: 1 }
                    : {
                        opacity: 1,
                        scale: 1,
                        x: 0,
                        y: 0,
                      }
                }
                exit={
                  reducedMotion
                    ? { opacity: 0, transition: { duration: 0.08 } }
                    : {
                        opacity: 0,
                        scale: 0.94,
                        x: originOffset.x * 0.65,
                        y: originOffset.y * 0.65,
                        transition: { duration: 0.11, ease: [0.4, 0, 1, 1] },
                      }
                }
                transition={
                  reducedMotion
                    ? { duration: 0.1 }
                    : {
                        type: 'spring',
                        stiffness: 520,
                        damping: 30,
                        mass: 0.65,
                      }
                }
                className={cx(
                  'relative inline-flex items-center gap-2 rounded-lg bg-neutral-950 px-2.5 py-1.5 text-xs leading-none font-medium text-white shadow-[0_8px_24px_rgba(0,0,0,0.2),0_1px_3px_rgba(0,0,0,0.12)] ring-1 ring-black/10 select-none dark:bg-white dark:text-neutral-950 dark:shadow-[0_8px_24px_rgba(0,0,0,0.5),0_1px_3px_rgba(0,0,0,0.3)] dark:ring-white/15',
                  className,
                )}
              >
                <span>{children}</span>
                {shortcut ? (
                  <kbd
                    className={cx(
                      'inline-flex items-center rounded px-1.5 py-0.5 font-mono text-[10px] leading-none',
                      style?.backgroundColor || style?.color
                        ? 'border border-current/25 bg-transparent text-current opacity-85'
                        : 'bg-white/15 text-white/90 dark:bg-black/10 dark:text-neutral-900',
                    )}
                  >
                    {shortcut}
                  </kbd>
                ) : null}
                {showArrow ? (
                  <TooltipPrimitive.Arrow
                    width={10}
                    height={5}
                    style={
                      style?.backgroundColor
                        ? { fill: style.backgroundColor }
                        : undefined
                    }
                    className={
                      style?.backgroundColor
                        ? undefined
                        : 'fill-neutral-950 dark:fill-white'
                    }
                  />
                ) : null}
              </motion.div>
            </div>
          </TooltipPrimitive.Content>
        ) : null}
      </AnimatePresence>
    </TooltipPrimitive.Portal>
  );
}

export interface SimpleTooltipProps
  extends Omit<TooltipProps, 'content'> {
  /** Tooltip label or rich content. */
  content: React.ReactNode;
}

export function SimpleTooltip(props: SimpleTooltipProps) {
  return <Tooltip {...props} />;
}
