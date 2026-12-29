"use client";
import { useRef, useState, useEffect } from "react";
import { Trash2, Check, Send, Archive } from "lucide-react";
export interface HoldButtonProps {
  action?: "Delete" | "Send" | "Archive";
  label?: string;
  doneLabel?: string;
  onConfirm?: () => void;
  fill?: string;
  background?: string;
  ink?: string;
  onFill?: string;
  size?: "Small" | "Medium" | "Large";
  radius?: number;
  direction?: "Right" | "Left" | "Up" | "Down";
  holdTime?: number;
  release?: number;
  pressScale?: number;
  wave?: boolean;
  waveSize?: number;
  glow?: boolean;
  resetAfter?: number;
  disabled?: boolean;
  className?: string;
}
export function HoldButton({
  action = "Delete",
  label,
  doneLabel,
  onConfirm,
  fill = "#dc3745",
  background = "#27272a",
  ink = "#fafafa",
  onFill = "#ffffff",
  size = "Medium",
  radius = 14,
  direction = "Right",
  holdTime = 2000,
  release = 200,
  pressScale = 0.97,
  wave = true,
  waveSize = 6,
  glow = true,
  resetAfter = 1200,
  disabled = false,
  className,
}: HoldButtonProps) {
  const frame = useRef(0),
    timer = useRef(0),
    start = useRef(0),
    layer = useRef<HTMLSpanElement>(null);
  const [phase, set] = useState<"idle" | "holding" | "done">("idle");
  const Icon = { Delete: Trash2, Send, Archive }[action],
    text = label ?? "Hold to " + action.toLowerCase();
  function cancel() {
    cancelAnimationFrame(frame.current);
    start.current = 0;
    set((p) => (p === "holding" ? "idle" : p));
  }
  useEffect(() => {
    window.addEventListener("blur", cancel);
    return () => {
      window.removeEventListener("blur", cancel);
      cancelAnimationFrame(frame.current);
      clearTimeout(timer.current);
    };
  }, []);
  useEffect(() => {
    if (disabled) cancel();
  }, [disabled]);
  function begin() {
    if (disabled || phase !== "idle" || start.current) return;
    if (layer.current) layer.current.style.clipPath = "inset(100%)";
    set("holding");
    start.current = performance.now();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function tick(now: number) {
      if (!start.current) return;
      const p = Math.min(
        1,
        Math.max(0, (now - start.current) / Math.max(1, holdTime)),
      );
      const points = Array.from({ length: 21 }, (_, i) => {
        const v =
          p * 100 +
          (wave && !reduce
            ? Math.sin(i * 0.34 + now * 0.009) *
              waveSize *
              Math.sin(Math.PI * p)
            : 0);
        return direction === "Right"
          ? v + "% " + i * 5 + "%"
          : direction === "Left"
            ? 100 - v + "% " + i * 5 + "%"
            : i * 5 + "% " + (direction === "Up" ? 100 - v : v) + "%";
      });
      const ends = {
        Right: "0 100%,0 0",
        Left: "100% 100%,100% 0",
        Up: "100% 100%,0 100%",
        Down: "100% 0,0 0",
      };
      if (layer.current)
        layer.current.style.clipPath =
          "polygon(" + points.join(",") + "," + ends[direction] + ")";
      if (p < 1) frame.current = requestAnimationFrame(tick);
      else {
        start.current = 0;
        set("done");
        if (resetAfter > 0)
          timer.current = window.setTimeout(() => set("idle"), resetAfter);
        onConfirm?.();
      }
    }
    frame.current = requestAnimationFrame(tick);
  }
  const inner = (
    <>
      <Icon size={17} />
      {text}
    </>
  );
  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={
        phase === "done"
          ? (doneLabel ?? "Confirmed")
          : text + " for " + holdTime / 1000 + " seconds"
      }
      className={
        "relative inline-flex touch-none cursor-pointer items-center justify-center gap-2 overflow-hidden px-6 font-medium select-none motion-reduce:transition-none motion-safe:transition-transform disabled:opacity-40 " +
        (className ?? "")
      }
      style={{
        fontSize: { Small: 13, Medium: 14, Large: 16 }[size],
        height: { Small: 38, Medium: 46, Large: 56 }[size],
        borderRadius: radius,
        background,
        color: ink,
        scale: phase === "holding" ? pressScale : 1,
        boxShadow:
          glow && phase !== "idle" ? "0 5px 24px " + fill + "44" : undefined,
      }}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (e.button === 0 && e.isPrimary) {
          e.currentTarget.setPointerCapture(e.pointerId);
          begin();
        }
      }}
      onPointerMove={(e) => {
        if (!start.current) return;
        const b = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < b.left ||
          e.clientX > b.right ||
          e.clientY < b.top ||
          e.clientY > b.bottom
        )
          cancel();
      }}
      onPointerUp={cancel}
      onLostPointerCapture={cancel}
      onPointerCancel={cancel}
      onBlur={cancel}
      onKeyDown={(e) => {
        if ([" ", "Enter"].includes(e.key)) {
          e.preventDefault();
          if (!e.repeat) begin();
        }
        if (e.key === "Escape") cancel();
      }}
      onKeyUp={(e) => {
        if ([" ", "Enter"].includes(e.key)) cancel();
      }}
    >
      {inner}
      <span
        ref={layer}
        aria-hidden
        className="absolute inset-0 flex items-center justify-center gap-2 motion-reduce:transition-none motion-safe:transition-opacity"
        style={{
          background: fill,
          color: onFill,
          opacity: phase === "idle" ? 0 : 1,
          transitionDuration: (phase === "idle" ? release : 0) + "ms",
          clipPath: phase === "done" ? "inset(0)" : undefined,
        }}
      >
        {phase === "done" ? (
          <>
            <Check size={17} />
            {doneLabel ??
              { Delete: "Deleted", Send: "Sent", Archive: "Archived" }[action]}
          </>
        ) : (
          inner
        )}
      </span>
    </button>
  );
}
