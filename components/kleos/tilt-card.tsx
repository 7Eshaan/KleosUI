'use client';

import React, {
  useCallback,
  useEffect,
  useRef,
  useSyncExternalStore,
} from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';

export interface TiltCardProps {
  /** Base card content rendered on the primary tilted plane. */
  children: React.ReactNode;
  /** Optional independent layer elevated along the Z axis above the card surface. */
  depthLayer?: React.ReactNode;
  /** Maximum tilt rotation angle in degrees along each axis. */
  maxTilt?: number;
  /** Perspective distance in pixels. */
  perspective?: number;
  /** Enables the sweeping diagonal specular glare ribbon. */
  glare?: boolean;
  /** Peak opacity of the glare ribbon (0 to 1). */
  glareOpacity?: number;
  /** Specular color of the glare ribbon. */
  glareColor?: string;
  /** Enables the directional illuminated border rim tracking the pointer. */
  edgeLight?: boolean;
  /** Highlight color for the illuminated rim edge. */
  edgeColor?: string;
  /** Elevation height in pixels for the independent depthLayer. */
  depth?: number;
  /** Subtle scale lift while hovered or tilted. */
  scale?: number;
  /** Enables dynamic directional drop shadow opposite the tilt. */
  shadow?: boolean;
  /** Shadow tint color. */
  shadowColor?: string;
  /** Border radius in pixels shared by the card frame, glare, and illuminated edge. */
  radius?: number;
  /** Spring stiffness controlling responsiveness. */
  stiffness?: number;
  /** Spring damping controlling settle smoothness. */
  damping?: number;
  /** Enables focusable keyboard arrow-key tilting and Escape reset. */
  keyboardTilt?: boolean;
  /** Disables pointer and keyboard tilting. */
  disabled?: boolean;
  /** Accessible label for keyboard-interactive tilt regions. */
  ariaLabel?: string;
  /** Additional classes applied to the outer perspective wrapper. */
  className?: string;
  /** Additional inline styles applied to the outer perspective wrapper. */
  style?: React.CSSProperties;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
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

export function TiltCard({
  children,
  depthLayer,
  maxTilt = 14,
  perspective = 1000,
  glare = true,
  glareOpacity = 0.36,
  glareColor = 'rgba(255, 255, 255, 0.92)',
  edgeLight = true,
  edgeColor = 'rgba(186, 214, 255, 0.78)',
  depth = 28,
  scale = 1.025,
  shadow = true,
  shadowColor = 'rgba(15, 23, 42, 0.34)',
  radius = 20,
  stiffness = 240,
  damping = 22,
  keyboardTilt = true,
  disabled = false,
  ariaLabel = 'Interactive 3D tilt card. Use arrow keys to tilt and Escape to reset.',
  className,
  style,
}: TiltCardProps) {
  const reducedMotion = useHydratedReducedMotion();
  const interactive = !disabled && !reducedMotion;

  const safeMaxTilt = clamp(Number.isFinite(maxTilt) ? maxTilt : 14, 0, 32);
  const safePerspective = clamp(
    Number.isFinite(perspective) ? perspective : 1000,
    400,
    2400,
  );
  const safeGlareOpacity = clamp(
    Number.isFinite(glareOpacity) ? glareOpacity : 0.36,
    0,
    1,
  );
  const safeDepth = clamp(Number.isFinite(depth) ? depth : 28, 0, 64);
  const safeScale = clamp(Number.isFinite(scale) ? scale : 1.025, 1, 1.12);
  const safeRadius = clamp(Number.isFinite(radius) ? radius : 20, 0, 48);
  const safeStiffness = clamp(
    Number.isFinite(stiffness) ? stiffness : 240,
    60,
    600,
  );
  const safeDamping = clamp(Number.isFinite(damping) ? damping : 22, 8, 60);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const keyTiltRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const targetX = useMotionValue(0);
  const targetY = useMotionValue(0);
  const targetEngage = useMotionValue(0);

  const springConfig = {
    stiffness: safeStiffness,
    damping: safeDamping,
    mass: 0.72,
  };

  const springX = useSpring(targetX, springConfig);
  const springY = useSpring(targetY, springConfig);
  const springEngage = useSpring(targetEngage, {
    stiffness: safeStiffness * 0.85,
    damping: safeDamping * 1.15,
    mass: 0.75,
  });

  const resetTilt = useCallback(() => {
    keyTiltRef.current = { x: 0, y: 0 };
    targetX.set(0);
    targetY.set(0);
    targetEngage.set(0);
  }, [targetEngage, targetX, targetY]);

  useEffect(() => {
    if (!interactive) {
      keyTiltRef.current = { x: 0, y: 0 };
      targetX.jump(0);
      targetY.jump(0);
      targetEngage.jump(0);
      springX.jump(0);
      springY.jump(0);
      springEngage.jump(0);
    }
  }, [interactive, springEngage, springX, springY, targetEngage, targetX, targetY]);

  const rotateX = useTransform(springY, (v) => -v * safeMaxTilt);
  const rotateY = useTransform(springX, (v) => v * safeMaxTilt);
  const cardScale = useTransform(
    springEngage,
    (v) => 1 + (safeScale - 1) * v,
  );

  // Specular ribbon sweeps diagonally opposite the tilt with subtle angle shift
  const glareAngle = useTransform(
    [springX, springY],
    ([x, y]: number[]) => 118 + x * 28 - y * 18,
  );
  const glarePosX = useTransform(springX, (v) => 50 + v * 46);
  const glarePosY = useTransform(springY, (v) => 50 + v * 46);
  const glareBandPos = useTransform(
    [springX, springY],
    ([x, y]: number[]) => 50 + x * 34 + y * 24,
  );
  const glareBandLead = useTransform(glareBandPos, (p) => p - 24);
  const glareBandCoreStart = useTransform(glareBandPos, (p) => p - 3);
  const glareBandCoreEnd = useTransform(glareBandPos, (p) => p + 3);
  const glareBandTrail = useTransform(glareBandPos, (p) => p + 24);

  const glareRibbonBackground = useMotionTemplate`linear-gradient(${glareAngle}deg, transparent ${glareBandLead}%, ${glareColor} ${glareBandCoreStart}%, rgba(255, 255, 255, 0.98) ${glareBandPos}%, ${glareColor} ${glareBandCoreEnd}%, transparent ${glareBandTrail}%)`;
  const glarePoolBackground = useMotionTemplate`radial-gradient(circle 190px at ${glarePosX}% ${glarePosY}%, ${glareColor}, transparent 72%)`;
  const glareAlpha = useTransform(
    springEngage,
    (v) => v * safeGlareOpacity,
  );
  const glarePoolAlpha = useTransform(
    springEngage,
    (v) => v * safeGlareOpacity * 0.55,
  );

  // Illuminated directional rim light
  const edgePosX = useTransform(springX, (v) => 50 + v * 52);
  const edgePosY = useTransform(springY, (v) => 50 + v * 52);
  const edgeBackground = useMotionTemplate`radial-gradient(240px circle at ${edgePosX}% ${edgePosY}%, rgba(255, 255, 255, 0.96) 0%, ${edgeColor} 38%, rgba(255, 255, 255, 0.14) 72%, transparent 100%)`;
  const edgeAlpha = useTransform(springEngage, (v) => 0.22 + v * 0.78);

  // Dynamic directional elevation shadow
  const shadowOffsetX = useTransform(springX, (v) => -v * 18);
  const shadowOffsetY = useTransform(
    [springY, springEngage],
    ([y, e]: number[]) => 12 + e * 10 - y * 14,
  );
  const shadowBlur = useTransform(springEngage, (e) => 28 + e * 18);
  const shadowSpread = useTransform(springEngage, (e) => -10 - e * 4);
  const dynamicShadow = useMotionTemplate`${shadowOffsetX}px ${shadowOffsetY}px ${shadowBlur}px ${shadowSpread}px ${shadowColor}, 0px 4px 12px -4px rgba(15, 23, 42, 0.16)`;

  // Independent raised depth layer parallax (starts at 0px at rest for crisp text)
  const depthX = useTransform(springX, (v) => v * (safeDepth * 0.26));
  const depthY = useTransform(springY, (v) => v * (safeDepth * 0.26));
  const depthZ = useTransform(springEngage, (e) => safeDepth * e);

  const updateFromPointer = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive) return;
      // Do not intercept touch pointers so mobile vertical scrolling stays native.
      if (event.pointerType === 'touch') return;
      const node = wrapperRef.current;
      if (!node) return;

      const rect = node.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const nx = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      const ny = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);

      keyTiltRef.current = { x: nx, y: ny };
      targetX.set(nx);
      targetY.set(ny);
      targetEngage.set(1);
    },
    [interactive, targetEngage, targetX, targetY],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (!interactive || !keyboardTilt) return;

      const step = 0.45;
      let handled = false;
      let { x, y } = keyTiltRef.current;

      switch (event.key) {
        case 'ArrowLeft':
          x = clamp(x - step, -1, 1);
          handled = true;
          break;
        case 'ArrowRight':
          x = clamp(x + step, -1, 1);
          handled = true;
          break;
        case 'ArrowUp':
          y = clamp(y - step, -1, 1);
          handled = true;
          break;
        case 'ArrowDown':
          y = clamp(y + step, -1, 1);
          handled = true;
          break;
        case 'Escape':
        case '0':
          resetTilt();
          handled = true;
          return;
        default:
          return;
      }

      if (handled) {
        event.preventDefault();
        keyTiltRef.current = { x, y };
        targetX.set(x);
        targetY.set(y);
        targetEngage.set(x === 0 && y === 0 ? 0 : 1);
      }
    },
    [interactive, keyboardTilt, resetTilt, targetEngage, targetX, targetY],
  );

  const focusable = keyboardTilt && !disabled;

  const surface = (
    <motion.div
      className="relative h-full w-full will-change-transform"
      style={{
        borderRadius: `${safeRadius}px`,
        transformStyle: 'preserve-3d',
        rotateX: interactive ? rotateX : 0,
        rotateY: interactive ? rotateY : 0,
        scale: interactive ? cardScale : 1,
        boxShadow: shadow
          ? interactive
            ? dynamicShadow
            : `0 12px 28px -12px ${shadowColor}, 0 3px 10px -4px rgba(15, 23, 42, 0.14)`
          : undefined,
      }}
    >
      {/* Clipped base surface + glare + illuminated rim */}
      <div
        className="relative h-full w-full overflow-hidden"
        style={{
          borderRadius: `${safeRadius}px`,
          transform: 'translateZ(0px)',
        }}
      >
        {children}

        {/* Specular glare ribbon & radial sheen */}
        {glare && interactive ? (
          <>
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                borderRadius: `${safeRadius}px`,
                backgroundImage: glareRibbonBackground,
                opacity: glareAlpha,
                mixBlendMode: 'overlay',
              }}
            />
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                borderRadius: `${safeRadius}px`,
                backgroundImage: glarePoolBackground,
                opacity: glarePoolAlpha,
                mixBlendMode: 'soft-light',
              }}
            />
          </>
        ) : null}

        {/* Directional illuminated perimeter edge */}
        {edgeLight ? (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              borderRadius: `${safeRadius}px`,
              padding: '1.25px',
              backgroundImage: interactive
                ? edgeBackground
                : `linear-gradient(135deg, ${edgeColor}, transparent 55%)`,
              opacity: interactive ? edgeAlpha : 0.35,
              WebkitMask:
                'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
            }}
          />
        ) : null}
      </div>

      {/* Independent raised depth layer floating above the card surface */}
      {depthLayer ? (
        <motion.div
          className="pointer-events-none absolute inset-0"
          style={{
            borderRadius: `${safeRadius}px`,
            transformStyle: 'preserve-3d',
            x: interactive ? depthX : 0,
            y: interactive ? depthY : 0,
            z: interactive ? depthZ : 0,
          }}
        >
          {depthLayer}
        </motion.div>
      ) : null}
    </motion.div>
  );

  const wrapperStyle: React.CSSProperties = {
    perspective: `${safePerspective}px`,
    borderRadius: `${safeRadius}px`,
    touchAction: 'pan-y',
    ...style,
  };

  if (focusable) {
    return (
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
      <div
        ref={wrapperRef}
        role="region"
        aria-roledescription="3D tilt card"
        aria-label={ariaLabel}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        onPointerEnter={updateFromPointer}
        onPointerMove={updateFromPointer}
        onPointerLeave={resetTilt}
        onPointerCancel={resetTilt}
        onBlur={resetTilt}
        onKeyDown={handleKeyDown}
        className={cx(
          'relative select-none outline-none focus-visible:ring-2 focus-visible:ring-[#243df5] focus-visible:ring-offset-4 focus-visible:ring-offset-transparent',
          className,
        )}
        style={wrapperStyle}
      >
        {surface}
      </div>
    );
  }

  return (
    <div
      ref={wrapperRef}
      onPointerEnter={updateFromPointer}
      onPointerMove={updateFromPointer}
      onPointerLeave={resetTilt}
      onPointerCancel={resetTilt}
      className={cx(
        'relative select-none outline-none',
        disabled && 'cursor-not-allowed opacity-70',
        className,
      )}
      style={wrapperStyle}
    >
      {surface}
    </div>
  );
}
