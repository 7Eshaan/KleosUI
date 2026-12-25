'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';

export interface LiquidToggleProps {
  /** Controlled checked state. */
  checked?: boolean;
  /** Initial checked state when uncontrolled. */
  defaultChecked?: boolean;
  /** Called when the switch toggles. */
  onChange?: (checked: boolean) => void;
  /** Disables interaction and softens chrome. */
  disabled?: boolean;
  /** Motion speed multiplier (0.4 to 2.0). */
  speed?: number;
  /** Liquid velocity elongation intensity (0 to 1). */
  stretch?: number;
  /** Perimeter bevel stroke width in pixels. */
  stroke?: number;
  /** Active track enamel color (hex or rgb). */
  color?: string;
  /** Inactive track enamel color. */
  offColor?: string;
  /** Track width in pixels. */
  width?: number;
  /** Track height in pixels. */
  height?: number;
  /** Accessible label for screen readers. */
  label?: string;
  /** Label shown when active (if showLabels is enabled). */
  onLabel?: string;
  /** Label shown when inactive (if showLabels is enabled). */
  offLabel?: string;
  /** Whether to render visible state labels beside the switch. */
  showLabels?: boolean;
  className?: string;
  id?: string;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function LiquidToggle({
  checked,
  defaultChecked = false,
  onChange,
  disabled = false,
  speed = 1,
  stretch = 0.68,
  stroke = 1.5,
  color = '#1D4FFF',
  offColor = '#C8D2E6',
  width = 100,
  height = 54,
  label = 'Toggle setting',
  onLabel = 'On',
  offLabel = 'Off',
  showLabels = false,
  className = '',
  id,
}: LiquidToggleProps) {
  const generatedId = useId();
  const switchId = id ?? generatedId;
  const prefersReducedMotion = Boolean(useReducedMotion());

  const isControlled = checked !== undefined;
  const [uncontrolledChecked, setUncontrolledChecked] = useState(defaultChecked);
  const isChecked = isControlled ? checked : uncontrolledChecked;

  const [isPressed, setIsPressed] = useState(false);

  const safeHeight = clamp(Number.isFinite(height) ? height : 54, 30, 120);
  const minCompatibleWidth = Math.round(safeHeight * 1.55);
  const safeWidth = clamp(
    Number.isFinite(width) ? width : 100,
    minCompatibleWidth,
    Math.max(220, minCompatibleWidth),
  );
  const safeSpeed = clamp(Number.isFinite(speed) ? speed : 1, 0.35, 2.2);
  const safeStretch = prefersReducedMotion
    ? 0
    : clamp(Number.isFinite(stretch) ? stretch : 0.68, 0, 1);
  const safeStroke = clamp(Number.isFinite(stroke) ? stroke : 1.5, 0, 4);

  const pad = Math.max(4, Math.round(safeHeight * 0.092));
  const thumbD = safeHeight - pad * 2;
  const innerW = safeWidth - pad * 2;
  const maxTravel = Math.max(1, innerW - thumbD);

  const target = useMotionValue(isChecked ? 1 : 0);

  const leadStiffness = 440 * safeSpeed;
  const leadDamping = 28 * Math.sqrt(safeSpeed);
  const trailRatio = 1 - safeStretch * 0.56;
  const trailStiffness =
    safeStretch === 0 ? leadStiffness : Math.max(95, leadStiffness * trailRatio);
  const trailDamping =
    safeStretch === 0
      ? leadDamping
      : Math.max(14, leadDamping * (0.88 + (1 - safeStretch) * 0.12));

  const lead = useSpring(target, {
    stiffness: leadStiffness,
    damping: leadDamping,
    mass: 0.72,
  });

  const trail = useSpring(target, {
    stiffness: trailStiffness,
    damping: trailDamping,
    mass: 0.72 + safeStretch * 0.2,
  });

  const pressTarget = useMotionValue(0);
  const pressSpring = useSpring(pressTarget, {
    stiffness: 520,
    damping: 32,
  });

  const setProgressImmediateOrSpring = useCallback(
    (val: number) => {
      target.set(val);
      if (prefersReducedMotion) {
        lead.jump(val);
        trail.jump(val);
      }
    },
    [lead, prefersReducedMotion, target, trail],
  );

  useEffect(() => {
    setProgressImmediateOrSpring(isChecked ? 1 : 0);
  }, [isChecked, setProgressImmediateOrSpring]);

  useEffect(() => {
    const nextPress = isPressed && !disabled && safeStretch > 0 ? 1 : 0;
    pressTarget.set(nextPress);
    if (prefersReducedMotion || safeStretch === 0) {
      pressSpring.jump(nextPress);
    }
  }, [disabled, isPressed, prefersReducedMotion, pressSpring, pressTarget, safeStretch]);

  // Reactive geometry bounds for live prop tuning.
  const thumbX = useTransform([lead, trail, pressSpring], (values: number[]) => {
    const l = clamp(values[0] ?? 0, 0, 1);
    if (safeStretch === 0) {
      return l * maxTravel;
    }
    const t = clamp(values[1] ?? 0, 0, 1);
    const p = clamp(values[2] ?? 0, 0, 1);
    const pressExpand = p * thumbD * 0.16 * safeStretch;

    const baseMin = Math.min(l, t) * maxTravel;
    const baseMax = Math.max(l, t) * maxTravel + thumbD;
    const mid = (l + t) * 0.5;

    const leftEdge = clamp(baseMin - pressExpand * mid, 0, maxTravel);
    const rightEdge = clamp(baseMax + pressExpand * (1 - mid), thumbD, innerW);
    const maxAllowedW = Math.min(innerW, thumbD + maxTravel * 0.72);

    if (mid > 0.5 && rightEdge - leftEdge > maxAllowedW) {
      return clamp(rightEdge - maxAllowedW, 0, maxTravel);
    }
    return leftEdge;
  });

  const thumbW = useTransform([lead, trail, pressSpring], (values: number[]) => {
    if (safeStretch === 0) {
      return thumbD;
    }
    const l = clamp(values[0] ?? 0, 0, 1);
    const t = clamp(values[1] ?? 0, 0, 1);
    const p = clamp(values[2] ?? 0, 0, 1);
    const pressExpand = p * thumbD * 0.16 * safeStretch;

    const baseMin = Math.min(l, t) * maxTravel;
    const baseMax = Math.max(l, t) * maxTravel + thumbD;
    const mid = (l + t) * 0.5;

    const leftEdge = clamp(baseMin - pressExpand * mid, 0, maxTravel);
    const rightEdge = clamp(baseMax + pressExpand * (1 - mid), thumbD, innerW);
    const maxAllowedW = Math.min(innerW, thumbD + maxTravel * 0.72);
    return clamp(rightEdge - leftEdge, thumbD, maxAllowedW);
  });

  const thumbScaleY = useTransform(thumbW, (w: number) => {
    if (safeStretch === 0 || prefersReducedMotion) return 1;
    const ratio = w / thumbD;
    return clamp(1 / Math.pow(ratio, 0.32), 0.87, 1.03);
  });

  const visualProgress = useTransform([lead, trail], (values: number[]) =>
    safeStretch === 0
      ? clamp(values[0] ?? 0, 0, 1)
      : clamp(((values[0] ?? 0) + (values[1] ?? 0)) * 0.5, 0, 1),
  );

  const trackBg = useTransform(visualProgress, [0, 1], [offColor, color]);
  const onGlyphOpacity = useTransform(visualProgress, [0.15, 0.75], [0, 0.78]);
  const onGlyphX = useTransform(visualProgress, [0, 1], [-4, 0]);
  const offGlyphOpacity = useTransform(visualProgress, [0.25, 0.85], [0.45, 0]);
  const offGlyphX = useTransform(visualProgress, [0, 1], [0, 4]);
  const pearlTintOpacity = useTransform(visualProgress, [0, 1], [0.06, 0.34]);

  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startProgress: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);

  const commitValue = useCallback(
    (next: boolean) => {
      if (disabled) return;
      if (!isControlled) {
        setUncontrolledChecked(next);
      }
      if (next !== isChecked) {
        onChange?.(next);
      }
    },
    [disabled, isChecked, isControlled, onChange],
  );

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      if (disabled || event.button !== 0 || dragStateRef.current !== null) return;
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore if capture is unsupported or already lost.
      }
      setIsPressed(true);
      dragStateRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startProgress: isChecked ? 1 : 0,
        moved: false,
      };
    },
    [disabled, isChecked],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      const state = dragStateRef.current;
      if (!state || state.pointerId !== event.pointerId) return;
      const dx = event.clientX - state.startX;
      if (Math.abs(dx) > 5) {
        state.moved = true;
        const nextProgress = clamp(state.startProgress + dx / maxTravel, 0, 1);
        setProgressImmediateOrSpring(nextProgress);
      }
    },
    [maxTravel, setProgressImmediateOrSpring],
  );

  const finishPointerDrag = useCallback(
    (cancelled: boolean, currentTarget: HTMLButtonElement, pointerId: number) => {
      const state = dragStateRef.current;
      if (!state || state.pointerId !== pointerId) return;
      if (currentTarget.hasPointerCapture(pointerId)) {
        try {
          currentTarget.releasePointerCapture(pointerId);
        } catch {
          // Ignore already released capture.
        }
      }
      dragStateRef.current = null;
      setIsPressed(false);

      if (cancelled) {
        setProgressImmediateOrSpring(isChecked ? 1 : 0);
        return;
      }

      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);

      if (state.moved) {
        const nextChecked = target.get() >= 0.5;
        // Always anchor back to current prop in controlled mode so unaccepted changes rollback.
        setProgressImmediateOrSpring(
          isControlled ? (isChecked ? 1 : 0) : nextChecked ? 1 : 0,
        );
        commitValue(nextChecked);
      } else {
        commitValue(!isChecked);
      }
    },
    [commitValue, isChecked, isControlled, setProgressImmediateOrSpring, target],
  );

  const handlePointerUp = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      finishPointerDrag(false, event.currentTarget, event.pointerId);
    },
    [finishPointerDrag],
  );

  const handlePointerCancel = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      finishPointerDrag(true, event.currentTarget, event.pointerId);
    },
    [finishPointerDrag],
  );

  const handleLostPointerCapture = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      if (dragStateRef.current?.pointerId === event.pointerId) {
        finishPointerDrag(true, event.currentTarget, event.pointerId);
      }
    },
    [finishPointerDrag],
  );

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      if (disabled) return;
      if (suppressClickRef.current) {
        suppressClickRef.current = false;
        return;
      }
      // Accept keyboard (Enter/Space) and assistive-tech synthetic activations (detail === 0).
      if (event.detail === 0) {
        commitValue(!isChecked);
      }
    },
    [commitValue, disabled, isChecked],
  );

  const glyphLineHeight = Math.max(9, Math.round(safeHeight * 0.24));
  const glyphCircleSize = Math.max(9, Math.round(safeHeight * 0.24));

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      {showLabels ? (
        <span
          className={`text-xs font-medium tracking-[0.02em] transition-colors ${
            !isChecked ? 'text-neutral-900' : 'text-neutral-400'
          }`}
        >
          {offLabel}
        </span>
      ) : null}

      <button
        id={switchId}
        type="button"
        role="switch"
        aria-checked={isChecked}
        aria-label={label}
        aria-disabled={disabled}
        disabled={disabled}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onLostPointerCapture={handleLostPointerCapture}
        onClick={handleClick}
        className={`relative inline-flex shrink-0 items-center rounded-full p-0 outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-3 focus-visible:ring-offset-[#FAF9F6] ${
          disabled ? 'cursor-not-allowed opacity-55' : 'cursor-pointer'
        }`}
        style={{
          width: `${safeWidth}px`,
          height: `${safeHeight}px`,
          touchAction: 'pan-y',
          WebkitTapHighlightColor: 'transparent',
        }}
      >
        {/* Recessed Tactile Enamel Track */}
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
          style={{
            backgroundColor: trackBg,
            boxShadow: `
              inset 0 2.5px 6px rgba(8, 17, 52, 0.34),
              inset 0 1px 2px rgba(8, 17, 52, 0.26),
              inset 0 -1.5px 2px rgba(255, 255, 255, 0.28),
              0 1px 0 rgba(255, 255, 255, 0.85),
              0 8px 20px -8px rgba(29, 79, 255, 0.32)
            `,
          }}
        >
          <span
            className="absolute inset-0 rounded-full"
            style={{
              background:
                'linear-gradient(180deg, rgba(6, 15, 48, 0.18) 0%, rgba(255, 255, 255, 0.02) 48%, rgba(255, 255, 255, 0.22) 100%)',
            }}
          />

          {safeStroke > 0 ? (
            <span
              className="absolute inset-0 rounded-full"
              style={{
                boxShadow: `inset 0 0 0 ${safeStroke}px rgba(255, 255, 255, 0.28)`,
              }}
            />
          ) : null}

          <motion.span
            className="absolute top-1/2 -translate-y-1/2 rounded-full"
            style={{
              left: `${Math.round(safeWidth * 0.21)}px`,
              width: '2px',
              height: `${glyphLineHeight}px`,
              opacity: onGlyphOpacity,
              x: onGlyphX,
              backgroundColor: 'rgba(255, 255, 255, 0.92)',
              boxShadow: '0 1px 2px rgba(8, 22, 74, 0.35)',
            }}
          />

          <motion.span
            className="absolute top-1/2 -translate-y-1/2 rounded-full"
            style={{
              right: `${Math.round(safeWidth * 0.18)}px`,
              width: `${glyphCircleSize}px`,
              height: `${glyphCircleSize}px`,
              opacity: offGlyphOpacity,
              x: offGlyphX,
              border: '2px solid rgba(30, 41, 59, 0.42)',
              boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.5)',
            }}
          />
        </motion.span>

        {/* Glistening Pearl Raised Thumb */}
        <span
          aria-hidden="true"
          className="pointer-events-none relative block"
          style={{
            marginLeft: `${pad}px`,
            width: `${innerW}px`,
            height: `${thumbD}px`,
          }}
        >
          <motion.span
            className="absolute top-0 left-0 block rounded-full"
            style={{
              x: thumbX,
              width: thumbW,
              height: `${thumbD}px`,
              scaleY: thumbScaleY,
              transformOrigin: 'center center',
              background:
                'radial-gradient(125% 125% at 32% 18%, #FFFFFF 0%, #F7F9FD 52%, #E3E9F5 100%)',
              boxShadow: `
                0 3px 8px rgba(9, 20, 56, 0.28),
                0 1px 2px rgba(9, 20, 56, 0.22),
                inset 0 2px 3px rgba(255, 255, 255, 0.98),
                inset 0 -2px 4px rgba(148, 163, 184, 0.36)
              `,
            }}
          >
            <span
              className="absolute inset-x-[18%] top-[7%] h-[34%] rounded-full"
              style={{
                background:
                  'linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, rgba(255, 255, 255, 0) 100%)',
              }}
            />
            <motion.span
              className="absolute inset-x-[14%] bottom-[6%] h-[28%] rounded-full blur-[2px]"
              style={{
                opacity: pearlTintOpacity,
                backgroundColor: color,
              }}
            />
          </motion.span>
        </span>
      </button>

      {showLabels ? (
        <span
          className={`text-xs font-medium tracking-[0.02em] transition-colors ${
            isChecked ? 'text-neutral-900' : 'text-neutral-400'
          }`}
        >
          {onLabel}
        </span>
      ) : null}
    </div>
  );
}
