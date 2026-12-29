"use client";

import { useRef, useState, useLayoutEffect } from "react";
import { motion, useReducedMotion } from "motion/react";

export interface PhotoFolderProps {
  title: string;
  photos: readonly { src: string; alt: string }[];
  color?: string;
  defaultOpen?: boolean;
  onSelect?: (index: number) => void;
  className?: string;
}

export function PhotoFolder({
  title,
  photos,
  color = "#f5be59",
  defaultOpen = false,
  onSelect,
  className,
}: PhotoFolderProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [hover, setHover] = useState(-1);
  const [preview, setPreview] = useState<number | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const reduce = useReducedMotion();
  const showing = preview !== null && photos[preview];
  const restore = useRef<HTMLButtonElement | null>(null);
  useLayoutEffect(() => {
    if (preview === null && restore.current) {
      restore.current.focus({ preventScroll: true });
      restore.current = null;
    }
  }, [preview]);
  const spring = reduce
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 310, damping: 25 };
  function select(i: number) {
    setPreview(i);
    onSelect?.(i);
  }
  function close() {
    if (preview !== null) {
      restore.current = refs.current[preview];
      setPreview(null);
    } else {
      setOpen(false);
      trigger.current?.focus();
    }
  }
  return (
    <div
      className={className}
      style={{ width: "100%", maxWidth: 430, containerType: "inline-size" }}
    >
      <div
        role="toolbar"
        tabIndex={-1}
        aria-label={title}
        className="relative select-none"
        style={{ height: "82cqw", perspective: "180cqw" }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            close();
            return;
          }
          if (
            !open ||
            !photos.length ||
            !["ArrowLeft", "ArrowRight"].includes(e.key)
          )
            return;
          e.preventDefault();
          const i =
            preview ??
            refs.current.findIndex((el) => el === document.activeElement);
          const next =
            (Math.max(i, 0) +
              (e.key === "ArrowLeft" ? -1 : 1) +
              photos.length) %
            photos.length;
          if (showing) select(next);
          else refs.current[next]?.focus();
        }}
      >
        <div
          className="absolute bottom-[7%] left-1/2 h-[43%] w-[57%] -translate-x-1/2 shadow-xl"
          style={{
            background: color,
            borderRadius: "3cqw",
            filter: "brightness(.84)",
          }}
        >
          <div
            className="absolute -top-[11%] left-0 h-[25%] w-[42%]"
            style={{
              background: color,
              borderRadius: "3cqw 3cqw 0 0",
              transform: "skew(24deg)",
              transformOrigin: "0 100%",
            }}
          />
        </div>
        <motion.button
          ref={trigger}
          type="button"
          aria-expanded={open}
          aria-label={title + ", " + photos.length + " photos"}
          disabled={!!showing}
          onClick={() => {
            setOpen(!open);
            setHover(-1);
          }}
          className="absolute bottom-[7%] left-1/2 z-20 flex h-[37%] w-[57%] -translate-x-1/2 cursor-pointer flex-col justify-between text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-500"
          style={{
            background: `linear-gradient(#fff3,transparent 24%,#7730000d),repeating-linear-gradient(94deg,#fff1 0 .15cqw,transparent .15cqw .4cqw),${color}`,
            padding: "4cqw",
            borderRadius: "3cqw",
            boxShadow:
              "inset 0 1px 1px #fffc,0 -1cqw 2cqw #45270033,0 .4cqw .4cqw #3a210033",
            transformOrigin: "bottom",
            color: "#211c17",
          }}
          animate={{ rotateX: open ? -33 : -7 }}
          transition={spring}
        >
          <span
            className="flex w-full justify-between font-mono font-semibold"
            style={{ fontSize: "3cqw" }}
          >
            <svg
              width="5cqw"
              height="4cqw"
              viewBox="0 0 24 18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden
            >
              <rect x="1" y="1" width="22" height="16" rx="3" />
              <circle cx="16" cy="6" r="1.5" />
              <path d="M1 14l7-7 6 6 3-3 6 5" />
            </svg>
            <span>{String(photos.length).padStart(2, "0")}</span>
          </span>
          <span
            className="w-full truncate font-semibold tracking-tight"
            style={{ fontSize: "5.4cqw" }}
          >
            {title}
          </span>
        </motion.button>
        {photos.map((photo, i) => {
          const f = photos.length === 1 ? 0 : i / (photos.length - 1) - 0.5;
          return (
            <motion.button
              type="button"
              key={photo.src + i}
              ref={(el) => {
                refs.current[i] = el;
              }}
              disabled={!open || !!showing}
              aria-label={"View " + photo.alt}
              className="absolute bottom-[15%] left-1/2 h-[54%] w-[32%] -translate-x-1/2 rounded-[1.4cqw] bg-white p-[1.2cqw] shadow-lg enabled:cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
              initial={false}
              animate={{
                rotate: f * (open ? 35 : 20),
                x: `${f * (open ? 174 : 44)}%`,
                y: `${open ? -38 + Math.abs(f) * 20 - (hover === i ? 10 : 0) : 0}%`,
              }}
              transition={{ ...spring, delay: reduce ? 0 : 0.032 * i }}
              style={{ zIndex: hover === i ? 15 : i + 1 }}
              onClick={() => select(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(-1)}
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover(-1)}
            >
              <img
                src={photo.src}
                alt=""
                draggable={false}
                className="size-full rounded-[.65cqw] object-cover"
              />
            </motion.button>
          );
        })}
        {showing && (
          <motion.button
            type="button"
            ref={(el) => {
              el?.focus({ preventScroll: true });
            }}
            onClick={close}
            initial={reduce ? false : { scale: 0.7, rotate: -9, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={spring}
            className="absolute inset-0 z-30 mx-auto flex w-[68%] cursor-zoom-out flex-col rounded-[2cqw] bg-white p-[2cqw] text-black shadow-xl"
            aria-label={"Close " + showing.alt}
          >
            <img
              src={showing.src}
              alt={showing.alt}
              className="min-h-0 w-full flex-1 rounded-[1cqw] object-cover"
            />
            <span className="w-full truncate py-[2cqw] text-center text-[3.5cqw]">
              {showing.alt}
            </span>
          </motion.button>
        )}
      </div>
    </div>
  );
}
