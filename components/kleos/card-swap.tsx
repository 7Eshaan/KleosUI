'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from 'motion/react';

export interface CardSwapItem {
  id?: string;
  src: string;
  alt: string;
  label?: string;
}

export interface CardSwapProps {
  items: CardSwapItem[];
  /** Controlled index of the front card. */
  activeIndex?: number;
  /** Initial front card index when uncontrolled. */
  defaultIndex?: number;
  /** Called whenever the front card changes. */
  onIndexChange?: (index: number) => void;
  /** Base width of the front card in pixels. */
  width?: number;
  /** Base height of the front card in pixels. */
  height?: number;
  /** Maximum number of visible stacked cards. */
  maxVisible?: number;
  /** Optional autoplay interval in seconds (0 disables). */
  autoplay?: number;
  /** Fan rotation step per background layer in degrees. */
  tilt?: number;
  /** Horizontal rightward peek per layer in pixels. */
  offsetX?: number;
  /** Vertical upward peek per layer in pixels (negative peeks up). */
  offsetY?: number;
  /** Inset frame thickness in pixels. */
  framePadding?: number;
  /** Optional custom frame surface color (defaults to monochrome white/dark neutral). */
  frameColor?: string;
  /** Allow drag and fling gestures on the front card. */
  draggable?: boolean;
  className?: string;
  ariaLabel?: string;
}

interface FlyingState {
  itemIndex: number;
  direction: 1 | -1;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

function elasticLimit(value: number, limit: number): number {
  return limit * Math.tanh(value / limit);
}

interface DeckCardProps {
  item: CardSwapItem;
  isFront: boolean;
  isFlying: boolean;
  flyDirection: 1 | -1;
  clampedDepth: number;
  visibleCount: number;
  targetX: number;
  targetY: number;
  targetRotate: number;
  targetRotateY: number;
  targetScale: number;
  targetOpacity: number;
  left: number;
  top: number;
  width: number;
  height: number;
  framePadding: number;
  frameColor?: string;
  scale: number;
  draggable: boolean;
  canInteract: boolean;
  reducedMotion: boolean;
  onDragStateChange: (dragging: boolean) => void;
  onSwipeOut: (direction: 1 | -1) => void;
}

function DeckCard({
  item,
  isFront,
  isFlying,
  flyDirection,
  clampedDepth,
  visibleCount,
  targetX,
  targetY,
  targetRotate,
  targetRotateY,
  targetScale,
  targetOpacity,
  left,
  top,
  width,
  height,
  framePadding,
  frameColor,
  scale,
  draggable,
  canInteract,
  reducedMotion,
  onDragStateChange,
  onSwipeOut,
}: DeckCardProps) {
  const x = useMotionValue(targetX);
  const y = useMotionValue(targetY);
  const rotate = useMotionValue(targetRotate);
  const rotateY = useMotionValue(targetRotateY);
  const cardScale = useMotionValue(targetScale);
  const opacity = useMotionValue(targetOpacity);

  const [draggingLocal, setDraggingLocal] = useState(false);

  const pointerRef = useRef<{
    id: number;
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    vx: number;
    dragging: boolean;
    pointerType: string;
  } | null>(null);

  const animsRef = useRef<ReturnType<typeof animate>[]>([]);
  const stopAnims = useCallback(() => {
    for (const ctrl of animsRef.current) ctrl.stop();
    animsRef.current = [];
  }, []);

  // Animate seamlessly from exact current x/y/rotate whenever stack slot or arc phase changes.
  useEffect(() => {
    if (draggingLocal) return;
    stopAnims();

    const destX = isFlying
      ? flyDirection * Math.max(width * 0.82, Math.abs(x.get()) + 48)
      : targetX;
    const destY = isFlying ? Math.min(y.get() - 22, -24) : targetY;
    const destRotate = isFlying ? flyDirection * 15 : targetRotate;
    const destRotateY = isFlying ? flyDirection * -12 : targetRotateY;
    const destScale = isFlying ? 0.94 : targetScale;
    const destOpacity = isFlying ? 0.92 : targetOpacity;

    if (reducedMotion) {
      x.jump(destX);
      y.jump(destY);
      rotate.jump(destRotate);
      rotateY.jump(destRotateY);
      cardScale.jump(destScale);
      opacity.jump(destOpacity);
      return;
    }

    const opts = isFlying
      ? { duration: 0.21, ease: [0.22, 1, 0.36, 1] as const }
      : { type: 'spring' as const, stiffness: 320, damping: 27, mass: 0.85 };

    animsRef.current = [
      animate(x, destX, opts),
      animate(y, destY, opts),
      animate(rotate, destRotate, opts),
      animate(rotateY, destRotateY, opts),
      animate(cardScale, destScale, opts),
      animate(opacity, destOpacity, opts),
    ];

    return stopAnims;
  }, [
    cardScale,
    draggingLocal,
    flyDirection,
    isFlying,
    opacity,
    reducedMotion,
    rotate,
    rotateY,
    stopAnims,
    targetOpacity,
    targetRotate,
    targetRotateY,
    targetScale,
    targetX,
    targetY,
    width,
    x,
    y,
  ]);

  const springBack = useCallback(() => {
    stopAnims();
    const opts = reducedMotion
      ? { duration: 0 }
      : { type: 'spring' as const, stiffness: 460, damping: 28 };
    animsRef.current = [
      animate(x, 0, opts),
      animate(y, 0, opts),
      animate(rotate, 0, opts),
      animate(rotateY, 0, opts),
    ];
  }, [reducedMotion, rotate, rotateY, stopAnims, x, y]);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!isFront || !canInteract || event.button !== 0 || pointerRef.current !== null) {
        return;
      }
      stopAnims();
      pointerRef.current = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        lastX: event.clientX,
        lastTime: performance.now(),
        vx: 0,
        dragging: false,
        pointerType: event.pointerType,
      };
      if (event.pointerType === 'mouse') {
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Ignore if capture is unavailable.
        }
      }
    },
    [canInteract, isFront, stopAnims],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const state = pointerRef.current;
      if (!state || state.id !== event.pointerId || !draggable) return;

      const safeScale = Math.max(0.4, scale);
      const rawDx = (event.clientX - state.startX) / safeScale;
      const rawDy = (event.clientY - state.startY) / safeScale;

      if (!state.dragging) {
        // Honor touch pan-y: only capture drag on clear horizontal intent.
        if (Math.abs(rawDx) > 6 && Math.abs(rawDx) >= Math.abs(rawDy)) {
          state.dragging = true;
          setDraggingLocal(true);
          onDragStateChange(true);
          if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
            try {
              event.currentTarget.setPointerCapture(event.pointerId);
            } catch {
              // Ignore if capture is unavailable.
            }
          }
        } else if (state.pointerType === 'touch' && Math.abs(rawDy) > 10) {
          pointerRef.current = null;
          return;
        } else {
          return;
        }
      }

      const now = performance.now();
      const dt = Math.max(8, now - state.lastTime);
      state.vx = ((event.clientX - state.lastX) / dt) * 1000;
      state.lastX = event.clientX;
      state.lastTime = now;

      const boundedX = elasticLimit(rawDx, width * 0.72);
      const boundedY = elasticLimit(rawDy * 0.55, height * 0.36);

      x.set(boundedX);
      y.set(boundedY);
      rotate.set(clamp(boundedX * 0.08, -14, 14));
      rotateY.set(clamp(boundedX * -0.05, -10, 10));
    },
    [draggable, height, onDragStateChange, rotate, rotateY, scale, width, x, y],
  );

  const finishGesture = useCallback(
    (cancelled: boolean, target: HTMLDivElement, pointerId: number) => {
      const state = pointerRef.current;
      if (!state || state.id !== pointerId) return;
      if (target.hasPointerCapture(pointerId)) {
        try {
          target.releasePointerCapture(pointerId);
        } catch {
          // Ignore already released capture.
        }
      }
      pointerRef.current = null;
      setDraggingLocal(false);
      onDragStateChange(false);

      if (cancelled) {
        springBack();
        return;
      }

      if (!state.dragging) {
        onSwipeOut(1);
        return;
      }

      const curX = x.get();
      const shouldFling =
        Math.abs(curX) > width * 0.28 || Math.abs(state.vx) > 420;

      if (shouldFling) {
        const dir: 1 | -1 =
          Math.abs(state.vx) > 220
            ? state.vx >= 0
              ? 1
              : -1
            : curX >= 0
              ? 1
              : -1;
        onSwipeOut(dir);
      } else {
        springBack();
      }
    },
    [onDragStateChange, onSwipeOut, springBack, width, x],
  );

  const zIndex = isFlying ? visibleCount + 4 : visibleCount - clampedDepth;
  const cardShadow =
    clampedDepth === 0
      ? '0 18px 34px -14px rgba(0, 0, 0, 0.34), 0 6px 14px -6px rgba(0, 0, 0, 0.16), 0 1px 2px rgba(0, 0, 0, 0.08)'
      : clampedDepth === 1
        ? '0 12px 24px -12px rgba(0, 0, 0, 0.24), 0 3px 8px -4px rgba(0, 0, 0, 0.12)'
        : '0 8px 18px -12px rgba(0, 0, 0, 0.18), 0 2px 6px -3px rgba(0, 0, 0, 0.1)';

  return (
    <motion.div
      onPointerDown={isFront ? handlePointerDown : undefined}
      onPointerMove={isFront ? handlePointerMove : undefined}
      onPointerUp={
        isFront
          ? (e) => finishGesture(false, e.currentTarget, e.pointerId)
          : undefined
      }
      onPointerCancel={
        isFront
          ? (e) => finishGesture(true, e.currentTarget, e.pointerId)
          : undefined
      }
      onLostPointerCapture={
        isFront
          ? (e) => {
              if (pointerRef.current?.id === e.pointerId) {
                finishGesture(true, e.currentTarget, e.pointerId);
              }
            }
          : undefined
      }
      className={`absolute overflow-hidden rounded-[15px] ring-1 ring-black/10 dark:ring-white/15 ${
        frameColor ? '' : 'bg-white dark:bg-neutral-900'
      } ${
        isFront
          ? draggable
            ? draggingLocal
              ? 'cursor-grabbing'
              : 'cursor-grab'
            : 'cursor-pointer'
          : ''
      }`}
      style={{
        left: `${left}px`,
        top: `${top}px`,
        width: `${width}px`,
        height: `${height}px`,
        padding: `${framePadding}px`,
        ...(frameColor ? { backgroundColor: frameColor } : {}),
        zIndex,
        boxShadow: cardShadow,
        x,
        y,
        rotate,
        rotateY,
        scale: cardScale,
        opacity,
        transformPerspective: 1100,
        transformOrigin: '50% 65%',
        pointerEvents: isFront ? 'auto' : 'none',
        touchAction: 'pan-y',
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      <div className="relative h-full w-full overflow-hidden rounded-[10px] bg-neutral-200 dark:bg-neutral-800">
        {/* oxlint-disable-next-line nextjs/no-img-element */}
        <img
          src={item.src}
          alt={item.alt}
          draggable={false}
          className="pointer-events-none h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[10px]"
          style={{ boxShadow: 'inset 0 0 0 1px rgba(0, 0, 0, 0.08)' }}
        />

        {item.label ? (
          <motion.span
            initial={false}
            animate={{
              opacity: isFront ? 1 : 0,
              y: isFront ? 0 : 4,
            }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
            }
            className="pointer-events-none absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/48 px-2.5 py-0.5 text-[10.5px] font-medium tracking-[0.02em] text-white backdrop-blur-md"
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-white/85"
            />
            {item.label}
          </motion.span>
        ) : null}
      </div>
    </motion.div>
  );
}

export function CardSwap({
  items,
  activeIndex,
  defaultIndex = 0,
  onIndexChange,
  width = 186,
  height = 176,
  maxVisible = 4,
  autoplay = 0,
  tilt = 5.5,
  offsetX = 14,
  offsetY = -10,
  framePadding = 6,
  frameColor,
  draggable = true,
  className = '',
  ariaLabel = 'Interactive photo card deck',
}: CardSwapProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const deckId = useId();
  const isControlled = activeIndex !== undefined;
  const count = items.length;

  const [uncontrolledIndex, setUncontrolledIndex] = useState<number>(() =>
    count > 0 ? mod(defaultIndex, count) : 0,
  );
  const currentIndex =
    count > 0 ? mod(isControlled ? activeIndex : uncontrolledIndex, count) : 0;

  const [flying, setFlying] = useState<FlyingState | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isDocHidden, setIsDocHidden] = useState(false);
  const [scale, setScale] = useState(1);

  const outerRef = useRef<HTMLDivElement | null>(null);
  const flyTimerRef = useRef<number | null>(null);

  const safeWidth = clamp(Number.isFinite(width) ? width : 186, 120, 420);
  const safeHeight = clamp(Number.isFinite(height) ? height : 176, 120, 420);
  const visibleCount = Math.min(count, clamp(Math.round(maxVisible), 1, 6));
  const safeOffsetX = clamp(Number.isFinite(offsetX) ? offsetX : 14, -32, 32);
  const safeOffsetY = clamp(Number.isFinite(offsetY) ? offsetY : -10, -32, 32);
  const safeTilt = clamp(Number.isFinite(tilt) ? tilt : 5.5, -14, 14);
  const safeFrame = clamp(Number.isFinite(framePadding) ? framePadding : 6, 0, 16);

  const stackLayers = Math.max(0, visibleCount - 1);
  const extraRight = Math.max(0, safeOffsetX * stackLayers) + 8;
  const extraLeft = Math.max(0, -safeOffsetX * stackLayers) + 4;
  const extraTop = Math.max(0, -safeOffsetY * stackLayers) + 8;
  const extraBottom = Math.max(0, safeOffsetY * stackLayers) + 4;

  const naturalWidth = safeWidth + extraLeft + extraRight;
  const naturalHeight = safeHeight + extraTop + extraBottom;

  useEffect(() => {
    const el = outerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const availableW = entries[0]?.contentRect.width ?? 0;
      if (availableW > 0) {
        setScale(Math.min(1, availableW / naturalWidth));
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [naturalWidth]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVis = () => setIsDocHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    return () => {
      if (flyTimerRef.current !== null) {
        window.clearTimeout(flyTimerRef.current);
      }
    };
  }, []);

  const commitIndex = useCallback(
    (next: number) => {
      if (count === 0) return;
      const wrapped = mod(next, count);
      if (!isControlled) {
        setUncontrolledIndex(wrapped);
      }
      onIndexChange?.(wrapped);
    },
    [count, isControlled, onIndexChange],
  );

  const swapNext = useCallback(
    (direction: 1 | -1 = 1) => {
      if (count <= 1) return;
      if (flyTimerRef.current !== null) {
        window.clearTimeout(flyTimerRef.current);
        flyTimerRef.current = null;
      }

      const exitingIndex = currentIndex;
      if (!prefersReducedMotion) {
        setFlying({ itemIndex: exitingIndex, direction });
        flyTimerRef.current = window.setTimeout(() => {
          setFlying(null);
          flyTimerRef.current = null;
        }, 210);
      }
      commitIndex(currentIndex + 1);
    },
    [commitIndex, count, currentIndex, prefersReducedMotion],
  );

  const swapPrev = useCallback(() => {
    if (count <= 1) return;
    if (flyTimerRef.current !== null) {
      window.clearTimeout(flyTimerRef.current);
      flyTimerRef.current = null;
      setFlying(null);
    }
    commitIndex(currentIndex - 1);
  }, [commitIndex, count, currentIndex]);

  useEffect(() => {
    const seconds = Number.isFinite(autoplay) ? autoplay : 0;
    if (
      seconds <= 0 ||
      count <= 1 ||
      isHovered ||
      isFocused ||
      isDragging ||
      isDocHidden ||
      prefersReducedMotion
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      swapNext(1);
    }, Math.max(1200, seconds * 1000));
    return () => window.clearInterval(timer);
  }, [
    autoplay,
    count,
    isDocHidden,
    isDragging,
    isFocused,
    isHovered,
    prefersReducedMotion,
    swapNext,
  ]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (count <= 1) return;
      if (event.key === 'ArrowRight' || event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        swapNext(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        swapPrev();
      }
    },
    [count, swapNext, swapPrev],
  );

  if (count === 0) return null;

  return (
    <div
      ref={outerRef}
      className={`flex w-full items-center justify-center ${className}`}
    >
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <section
        aria-roledescription="carousel"
        aria-label={ariaLabel}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onPointerEnter={() => setIsHovered(true)}
        onPointerLeave={() => setIsHovered(false)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        className="relative select-none rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-4 focus-visible:ring-offset-white dark:focus-visible:ring-white dark:focus-visible:ring-offset-black"
        style={{
          width: `${Math.round(naturalWidth * scale)}px`,
          height: `${Math.round(naturalHeight * scale)}px`,
        }}
      >
        <div
          className="relative origin-top-left"
          style={{
            width: `${naturalWidth}px`,
            height: `${naturalHeight}px`,
            transform: `scale(${scale})`,
            isolation: 'isolate',
          }}
        >
          {items.map((item, itemIndex) => {
            const depth = mod(itemIndex - currentIndex, count);
            const isFlying = flying?.itemIndex === itemIndex;
            const isFront = depth === 0 && !isFlying;
            if (depth >= visibleCount && !isFlying) return null;

            const clampedDepth = Math.min(depth, visibleCount - 1);

            return (
              <DeckCard
                key={item.id ?? `${deckId}-card-${itemIndex}`}
                item={item}
                isFront={isFront}
                isFlying={isFlying}
                flyDirection={flying?.direction ?? 1}
                clampedDepth={clampedDepth}
                visibleCount={visibleCount}
                targetX={clampedDepth * safeOffsetX}
                targetY={clampedDepth * safeOffsetY}
                targetRotate={clampedDepth * safeTilt}
                targetRotateY={-clampedDepth * 3.5}
                targetScale={1 - clampedDepth * 0.045}
                targetOpacity={Math.max(0.74, 1 - clampedDepth * 0.07)}
                left={extraLeft}
                top={extraTop}
                width={safeWidth}
                height={safeHeight}
                framePadding={safeFrame}
                frameColor={frameColor}
                scale={scale}
                draggable={draggable}
                canInteract={count > 1}
                reducedMotion={prefersReducedMotion}
                onDragStateChange={setIsDragging}
                onSwipeOut={swapNext}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
}
