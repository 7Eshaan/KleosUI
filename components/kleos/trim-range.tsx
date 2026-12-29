"use client";
import "geist/css/sans.css";
import { useEffect, useRef, useState } from "react";
import { Play, Pause, Scissors } from "lucide-react";
type Clip = [number, number];
export interface TrimRangeProps {
  duration: number;
  src?: string;
  samples?: readonly number[];
  value?: Clip;
  defaultValue?: Clip;
  onChange?: (clip: Clip) => void;
  selection?: string;
  waveform?: string;
  height?: number;
  bars?: number;
  radius?: number;
  handle?: number;
  minimum?: number;
  precision?: number;
  movable?: boolean;
  timestamps?: boolean;
  ruler?: boolean;
  disabled?: boolean;
  className?: string;
}
function stamp(time: number) {
  const tenths = Math.round(time * 10);
  return (
    Math.floor(tenths / 600) +
    ":" +
    ((tenths % 600) / 10).toFixed(1).padStart(4, "0")
  );
}
export function TrimRange({
  duration,
  src,
  samples,
  value,
  defaultValue,
  onChange,
  selection = "#80bdff",
  waveform = "#666666",
  height = 78,
  bars = 128,
  radius = 2,
  handle = 14,
  minimum = 1,
  precision = 0.1,
  movable = true,
  timestamps = true,
  ruler = true,
  disabled = false,
  className,
}: TrimRangeProps) {
  const [local, set] = useState<Clip>(defaultValue ?? [0, duration]),
    [cue, mark] = useState<number | null>(null),
    audio = useRef<HTMLAudioElement>(null),
    drag = useRef<{ x: number; mode: number; a: number; b: number } | null>(
      null,
    );
  const min = Math.min(duration, minimum),
    raw = value ?? local,
    a = Math.min(duration - min, Math.max(0, raw[0])),
    b = Math.max(a + min, Math.min(duration, raw[1])),
    pct = (v: number) => (100 * v) / duration + "%";
  function stop() {
    audio.current?.pause();
    mark(null);
  }
  const playing = cue !== null;
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    function follow() {
      const el = audio.current;
      if (!el || disabled || el.currentTime >= b) {
        stop();
        return;
      }
      mark(el.currentTime);
      frame = requestAnimationFrame(follow);
    }
    frame = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(frame);
  }, [playing, disabled, b]);
  function update(mode: number, t: number, start = a, end = b) {
    stop();
    const round = (v: number) => +v.toFixed(6),
      n = round(Math.round(t / precision) * precision);
    const left = Math.max(
      0,
      Math.min(n, mode === 2 ? duration - (end - start) : end - min),
    );
    const next: Clip =
      mode === 1
        ? [start, round(Math.min(duration, Math.max(start + min, n)))]
        : [round(left), mode === 2 ? round(left + end - start) : end];
    if (!value) set(next);
    onChange?.(next);
  }
  return (
    <div
      className={
        "w-full max-w-[432px] rounded-2xl border border-current/10 bg-white p-4 text-[13px] font-medium text-[#171717] shadow-sm tabular-nums dark:bg-[#0a0a0a] dark:text-[#ededed] " +
        (className ?? "")
      }
      style={{ fontFamily: "Geist, sans-serif" }}
    >
      <div className="mb-4 flex items-center gap-2">
        {src && (
          <>
            {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- Hidden transport for waveform selection, no video player. */}
            <audio
              ref={audio}
              src={src}
              preload="none"
              onTimeUpdate={(e) => {
                if (e.currentTarget.paused) return;
                if (e.currentTarget.currentTime >= b) stop();
              }}
              onEnded={stop}
              onError={stop}
            />
            <button
              type="button"
              disabled={disabled}
              aria-label={cue === null ? "Play selection" : "Pause selection"}
              className="grid size-8 cursor-pointer place-items-center rounded-full border border-current/15 hover:bg-current/5"
              onClick={() => {
                const el = audio.current;
                if (!el) return;
                if (cue !== null) return stop();
                el.currentTime = a;
                mark(a);
                el.play().catch(stop);
              }}
            >
              {cue === null ? (
                <Play fill="currentColor" size={13} />
              ) : (
                <Pause size={13} />
              )}
            </button>
          </>
        )}
        {timestamps && (
          <>
            {stamp(a)} <span className="opacity-45">→</span> {stamp(b)}
          </>
        )}
        <span className="ml-auto flex items-center gap-1 rounded-md bg-blue-500/10 px-2 py-1 text-blue-700 dark:text-blue-300">
          <Scissors size={13} />
          {(b - a).toFixed(1)}s
        </span>
      </div>
      <div className="rounded-xl bg-[#f5f5f5] px-3 py-4 dark:bg-black">
        {ruler && (
          <div className="mb-3 flex justify-between text-[10px] text-neutral-500 dark:text-neutral-400">
            {Array.from({ length: 7 }, (_, i) => (
              <span key={i}>{+((duration * i) / 6).toFixed(1)}s</span>
            ))}
          </div>
        )}
        <div
          className="relative flex touch-none select-none items-center"
          style={{
            height,
            opacity: disabled ? 0.5 : 1,
            marginInline: handle / 2,
          }}
          onPointerDown={(e) => {
            if (disabled || e.button || !e.isPrimary) return;
            const box = e.currentTarget.getBoundingClientRect(),
              x = ((e.clientX - box.left) * duration) / box.width,
              edge = Math.min(Math.abs(x - a), Math.abs(x - b)),
              mode =
                movable &&
                x > a &&
                x < b &&
                (edge * box.width) / duration > handle / 2
                  ? 2
                  : Math.abs(x - a) < Math.abs(x - b)
                    ? 0
                    : 1;
            drag.current = { mode, x, a, b };
            e.currentTarget.setPointerCapture(e.pointerId);
            if (mode !== 2 && (edge * box.width) / duration > handle / 2) {
              update(mode, x);
              drag.current.x = mode === 0 ? a : b;
            }
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
            const box = e.currentTarget.getBoundingClientRect();
            update(
              d.mode,
              (d.mode === 1 ? d.b : d.a) +
                ((e.clientX - box.left) * duration) / box.width -
                d.x,
              d.a,
              d.b,
            );
          }}
          onLostPointerCapture={() => (drag.current = null)}
        >
          {Array.from({ length: bars }, (_, i) => {
            const t = (i + 0.5) / bars,
              amp =
                samples?.[Math.floor(t * samples.length)] ??
                (0.21 +
                  0.76 * Math.abs(Math.sin(i * 31.7) * Math.cos(i * 0.46))) *
                  (0.7 + 0.3 * Math.cos(30 * t));
            return (
              <span
                key={i}
                className="flex-1"
                style={{
                  height: Math.max(4, 100 * Math.min(1, Math.abs(amp))) + "%",
                  borderRadius: radius,
                  marginInline: "min(.65px," + 25 / bars + "%)",
                  background:
                    t * duration >= a && t * duration <= b
                      ? selection
                      : waveform,
                }}
              />
            );
          })}
          <div
            style={{
              left: pct(a),
              width: pct(b - a),
              background: selection,
              cursor: movable ? "grab" : "pointer",
            }}
            className="absolute inset-y-0 opacity-[.12]"
          />
          {[a, b].map((v, i) => (
            <div
              key={i}
              role="slider"
              aria-label={i ? "Trim end" : "Trim start"}
              aria-valuemin={i ? a + min : 0}
              aria-valuemax={i ? duration : b - min}
              aria-valuenow={v}
              aria-valuetext={stamp(v)}
              aria-disabled={disabled}
              tabIndex={disabled ? -1 : 0}
              onKeyDown={(e) => {
                if (disabled) return;
                const keys: Record<string, number> = {
                  ArrowLeft: v - precision,
                  ArrowRight: v + precision,
                  ArrowDown: v - precision,
                  ArrowUp: v + precision,
                  Home: 0,
                  End: duration,
                };
                if (Object.hasOwn(keys, e.key)) {
                  e.preventDefault();
                  update(i, keys[e.key]);
                }
              }}
              className="absolute -inset-y-1 grid -translate-x-1/2 cursor-ew-resize place-items-center rounded-md shadow-sm before:absolute before:-inset-x-2"
              style={{ left: pct(v), width: handle, background: selection }}
            >
              <span className="h-5 w-[2px] rounded-full bg-black/70" />
            </div>
          ))}
          {cue !== null && (
            <span
              className="absolute inset-y-0 w-px bg-current"
              style={{ left: pct(cue) }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
