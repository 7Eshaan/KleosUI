"use client";

import { ArrowDownRight, Terminal } from "lucide-react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useSyncExternalStore } from "react";

function FourPointStar({
  size,
  className,
}: {
  size: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 0.8C12.7 7.1 16.9 11.3 23.2 12C16.9 12.7 12.7 16.9 12 23.2C11.3 16.9 7.1 12.7 0.8 12C7.1 11.3 11.3 7.1 12 0.8Z"
        fill="currentColor"
      />
    </svg>
  );
}

const EASE_SWISS = [0.22, 1, 0.36, 1] as const;
const subscribeNoop = () => () => {};

export function HeroSection() {
  const prefersReducedMotion = useReducedMotion();
  const hydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  const stageRef = useRef<HTMLDivElement>(null);

  const allowAmbientMotion = hydrated && !prefersReducedMotion;

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const smoothX = useSpring(pointerX, {
    stiffness: 95,
    damping: 24,
    mass: 0.7,
  });
  const smoothY = useSpring(pointerY, {
    stiffness: 95,
    damping: 24,
    mass: 0.7,
  });

  const horseX = useTransform(smoothX, [-1, 1], [-5, 5]);
  const horseY = useTransform(smoothY, [-1, 1], [-4, 4]);

  const orbitX = useTransform(smoothX, [-1, 1], [8, -8]);
  const orbitY = useTransform(smoothY, [-1, 1], [6, -6]);

  const starX = useTransform(smoothX, [-1, 1], [-12, 12]);
  const starY = useTransform(smoothY, [-1, 1], [-9, 9]);

  function handlePointerMove(e: React.PointerEvent<HTMLElement>) {
    if (!allowAmbientMotion || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    pointerX.set(Math.max(-1, Math.min(1, nx)));
    pointerY.set(Math.max(-1, Math.min(1, ny)));
  }

  function handlePointerLeave() {
    pointerX.set(0);
    pointerY.set(0);
  }

  return (
    <section
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label="KleosUI introduction"
      className="relative mx-auto max-w-[1240px] px-[clamp(20px,6vw,72px)] pb-10 pt-8 sm:pb-12 sm:pt-10 md:flex md:min-h-[460px] md:items-center md:py-7 lg:min-h-[540px] lg:max-h-[576px] lg:py-8"
    >
      <div className="grid w-full grid-cols-1 items-center gap-8 md:grid-cols-[47fr_53fr] md:gap-5 lg:gap-6">
        {/* Left bold minimalist sans typography + actions */}
        <div className="relative z-10 flex flex-col items-start">
          <h1 className="font-sans font-semibold not-italic tracking-[-0.042em] leading-[1.02] text-[clamp(48px,13.5vw,72px)] md:text-[clamp(52px,6.4vw,76px)] lg:text-[clamp(72px,6.8vw,92px)]">
            <motion.span
              className="block text-ink"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE_SWISS }}
            >
              Interfaces
            </motion.span>
            <motion.span
              className="block text-ink"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.68, delay: 0.08, ease: EASE_SWISS }}
            >
              in{" "}
              <em
                className="relative inline-block font-medium tracking-[-0.065em]"
                style={{
                  fontFamily: '"Bodoni Moda", Georgia, serif',
                  fontVariationSettings: "normal",
                }}
              >
                motion.
                <motion.svg
                  aria-hidden="true"
                  viewBox="0 0 300 48"
                  fill="none"
                  className="pointer-events-none absolute -bottom-[0.29em] -left-[5%] w-[114%] overflow-visible"
                  style={{ x: allowAmbientMotion ? orbitX : 0 }}
                >
                  <motion.path
                    d="M5 39 C65 6 241 3 286 20 C312 30 239 36 193 30"
                    stroke="currentColor"
                    strokeWidth="1.15"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{
                      duration: prefersReducedMotion ? 0 : 1.15,
                      ease: EASE_SWISS,
                    }}
                  />
                  <motion.path
                    d="M0 44 Q57 14 152 11 Q46 20 0 44"
                    fill="currentColor"
                  />
                  <path
                    d="M245 4Q245 17 258 17Q245 17 245 30Q245 17 232 17Q245 17 245 4"
                    fill="currentColor"
                  />
                </motion.svg>
              </em>
            </motion.span>
          </h1>

          <motion.p
            className="mt-6 max-w-[39ch] text-[16.5px] leading-[1.52] tracking-[-0.01em] text-ink-muted md:text-[17px] lg:mt-8 lg:text-[18.5px]"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.58, delay: 0.16, ease: EASE_SWISS }}
          >
            Free, open-source React components with finely tuned motion.
            Preview, copy, and make them yours.
          </motion.p>

          <motion.div
            className="mt-6 flex flex-wrap min-[320px]:flex-nowrap items-center gap-2.5 max-[360px]:gap-2 sm:gap-3 lg:mt-8"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.24, ease: EASE_SWISS }}
          >
            <a
              href="#components"
              className="group inline-flex h-12 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[10px] bg-primary px-3.5 text-[13.5px] font-medium tracking-[-0.01em] text-primary-foreground transition-all duration-200 hover:bg-primary-hover active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper max-[360px]:px-2.5 max-[360px]:text-xs sm:gap-2 sm:px-5 sm:text-[14.5px]"
            >
              <span>Browse components</span>
              <ArrowDownRight
                className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5"
                aria-hidden="true"
              />
            </a>

            <Link
              href="/docs"
              className="group inline-flex h-12 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[10px] border border-ink/[0.16] bg-transparent px-3.5 text-[13.5px] font-medium tracking-[-0.01em] text-ink transition-all duration-200 hover:border-ink/[0.38] hover:bg-ink/[0.03] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper dark:border-ink/[0.18] dark:hover:border-ink/[0.4] dark:hover:bg-ink/[0.06] max-[360px]:px-2.5 max-[360px]:text-xs sm:gap-2 sm:px-5 sm:text-[14.5px]"
            >
              <Terminal
                className="h-4 w-4 shrink-0 text-ink-muted transition-colors group-hover:text-ink"
                aria-hidden="true"
              />
              <span>Quick start</span>
            </Link>
          </motion.div>
        </div>

        {/* Right sculptural monochrome Pegasus engraving + neutral constellation */}
        <div className="relative mx-auto w-full max-w-[540px] select-none md:mx-0 md:max-w-none">
          <div className="relative aspect-[3/2] w-full">
            {/* Sparse elliptical orbital lines behind the engraving */}
            <motion.svg
              viewBox="0 0 640 426"
              fill="none"
              aria-hidden="true"
              style={allowAmbientMotion ? { x: orbitX, y: orbitY } : undefined}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.85, delay: 0.16, ease: EASE_SWISS }}
              className="pointer-events-none absolute -inset-[5%] h-[110%] w-[110%] overflow-visible text-ink"
            >
              <ellipse
                cx="326"
                cy="218"
                rx="286"
                ry="128"
                transform="rotate(-17 326 218)"
                stroke="currentColor"
                strokeWidth="0.95"
                className="opacity-[0.14] dark:opacity-[0.18]"
              />
              <ellipse
                cx="312"
                cy="226"
                rx="252"
                ry="158"
                transform="rotate(9 312 226)"
                stroke="currentColor"
                strokeWidth="0.85"
                strokeDasharray="3 6"
                className="opacity-[0.09] dark:opacity-[0.12]"
              />
            </motion.svg>

            {/* Neutral black engraving on white (light) and luminous white engraving on true black (dark) */}
            <motion.div
              style={allowAmbientMotion ? { x: horseX, y: horseY } : undefined}
              initial={{ opacity: 0, scale: 0.975, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.78, delay: 0.06, ease: EASE_SWISS }}
              className="relative h-full w-full mix-blend-multiply dark:mix-blend-screen"
            >
              <Image
                src="/images/pegasus.png"
                alt="Monochrome engraving of a winged Pegasus in mid-flight"
                fill
                priority
                quality={95}
                sizes="(max-width: 768px) 92vw, 53vw"
                className="object-contain [filter:grayscale(1)_contrast(1.12)_brightness(1.02)] dark:[filter:grayscale(1)_brightness(1.02)_contrast(1.14)_invert(1)_brightness(0.95)]"
              />
            </motion.div>

            {/* 3 varied-size neutral 4-point twinkling star accents placed in negative space */}
            <motion.div
              aria-hidden="true"
              style={allowAmbientMotion ? { x: starX, y: starY } : undefined}
              className="pointer-events-none absolute inset-0"
            >
              {/* Star 1: upper-left negative space above head/mane */}
              <motion.span
                className="absolute left-[11%] top-[7%] text-ink dark:drop-shadow-[0_0_6px_rgba(255,255,255,0.3)]"
                animate={
                  allowAmbientMotion
                    ? {
                        opacity: [0.35, 0.92, 0.35],
                        scale: [0.88, 1.08, 0.88],
                      }
                    : { opacity: 0.78, scale: 1 }
                }
                transition={
                  allowAmbientMotion
                    ? { duration: 4.2, repeat: Infinity, ease: "easeInOut" }
                    : { duration: 0 }
                }
              >
                <FourPointStar size={14} />
              </motion.span>

              {/* Star 2: mid-right negative space below wingtips and above tail */}
              <motion.span
                className="absolute right-[7%] top-[40%] text-ink dark:drop-shadow-[0_0_6px_rgba(255,255,255,0.3)]"
                animate={
                  allowAmbientMotion
                    ? {
                        opacity: [0.3, 0.88, 0.3],
                        scale: [0.85, 1.12, 0.85],
                      }
                    : { opacity: 0.84, scale: 1 }
                }
                transition={
                  allowAmbientMotion
                    ? {
                        duration: 5.1,
                        delay: 1.4,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }
                    : { duration: 0 }
                }
              >
                <FourPointStar size={18} />
              </motion.span>

              {/* Star 3: lower-left negative space beneath forelegs */}
              <motion.span
                className="absolute bottom-[13%] left-[29%] text-ink dark:drop-shadow-[0_0_6px_rgba(255,255,255,0.3)]"
                animate={
                  allowAmbientMotion
                    ? {
                        opacity: [0.28, 0.82, 0.28],
                        scale: [0.86, 1.1, 0.86],
                      }
                    : { opacity: 0.72, scale: 1 }
                }
                transition={
                  allowAmbientMotion
                    ? {
                        duration: 3.7,
                        delay: 0.7,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }
                    : { duration: 0 }
                }
              >
                <FourPointStar size={10} />
              </motion.span>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
