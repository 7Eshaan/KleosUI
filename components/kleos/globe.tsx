"use client";
import { useRef, useEffect, useId, type CSSProperties } from "react";
import createGlobe, { type Arc } from "cobe";

export interface GlobeProps {
  markers?: readonly { lat: number; lng: number; label?: string }[];
  routes?: readonly (readonly [number, number])[];
  color?: string;
  dots?: string;
  sphere?: string;
  density?: number;
  tilt?: number;
  rotation?: number;
  arcHeight?: number;
  labels?: boolean;
  pulse?: boolean;
  paused?: boolean;
  className?: string;
}
const empty: never[] = [];
function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
export function Globe({
  markers = empty,
  routes = empty,
  color = "#22d3ee",
  dots = "#b7edf5",
  sphere = "#081721",
  density = 24000,
  tilt = 18,
  rotation = 6,
  arcHeight = 0.25,
  labels = true,
  pulse = true,
  paused = false,
  className,
}: GlobeProps) {
  const host = useRef<HTMLDivElement>(null);
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const view = useRef({ phi: -0.76, theta: 0 });
  useEffect(() => {
    const node = host.current!;
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%";
    node.appendChild(canvas);
    const dpr = Math.min(devicePixelRatio, 2);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const initial = () => Math.max(1, Math.round(node.clientWidth * dpr));
    const state = view.current;
    const accent = rgb(color);
    const pins = markers.map(({ lat, lng }, i) => ({
      location: [lat, lng] as [number, number],
      size: 0.023,
      id: id + i,
    }));
    const arcs: Arc[] = routes.flatMap(([a, b]) =>
      pins[a] && pins[b]
        ? [
            {
              from: pins[a].location,
              to: pins[b].location,
              color: [accent[0] * 0.35, accent[1] * 0.46, accent[2] * 0.5] as [
                number,
                number,
                number,
              ],
            },
          ]
        : [],
    );
    const globe = createGlobe(canvas, {
      width: initial(),
      height: initial(),
      devicePixelRatio: dpr,
      phi: state.phi,
      theta: (tilt * Math.PI) / 180,
      scale: 0.94,
      dark: 1,
      diffuse: 1.15,
      mapSamples: density,
      mapBrightness: 2.5,
      shading: 0.18,
      baseColor: rgb(sphere),
      mapColor: rgb(dots),
      mapFade: 0.22,
      glowColor: accent,
      markerColor: accent,
      markers: pins,
      arcs,
      arcHeight,
      arcWidth: 0.58,
      arcColor: accent,
    });
    let frame = 0,
      previous = 0,
      clock = 0,
      visible = false,
      velocity = 0;
    let drag: { x: number; y: number; time: number } | null = null;
    function render(now: number) {
      const dt = Math.min(0.05, (now - previous) / 1000);
      previous = now;
      if (!paused && !reduced.matches) {
        clock += dt;
        if (!drag) {
          state.phi += ((rotation * Math.PI) / 180 + velocity) * dt;
          velocity *= Math.exp(-4 * dt);
        }
      }
      const degrees =
        ((Math.round((state.phi * 180) / Math.PI) % 360) + 360) % 360;
      if (node.getAttribute("aria-valuenow") !== String(degrees))
        node.setAttribute("aria-valuenow", String(degrees));
      const trails: Arc[] = pulse
        ? arcs.map((a, i) => {
            const t = (clock * 0.31 + i * 0.37) % 1;
            return {
              from: a.from,
              to: a.to,
              color: accent,
              progress: [Math.max(0, t - 0.072), t],
            };
          })
        : [];
      globe.update({
        phi: state.phi,
        theta: Math.max(
          -1.35,
          Math.min(1.35, (tilt * Math.PI) / 180 + state.theta),
        ),
        arcs: arcs.concat(trails),
      });
      if (visible && !paused && !reduced.matches)
        frame = requestAnimationFrame(render);
    }
    function refresh() {
      cancelAnimationFrame(frame);
      render(performance.now());
    }
    const intersection = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      refresh();
    });
    const resize = new ResizeObserver(() => {
      globe.update({ width: initial(), height: initial() });
      refresh();
    });
    intersection.observe(node);
    resize.observe(node);
    function down(e: PointerEvent) {
      if (!e.isPrimary) return;
      node.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY, time: e.timeStamp };
      velocity = 0;
    }
    function move(e: PointerEvent) {
      if (!drag || !e.isPrimary) return;
      const dx = ((e.clientX - drag.x) * 4) / node.clientWidth;
      state.phi += dx;
      state.theta = Math.max(
        -1.4,
        Math.min(
          1.4,
          state.theta + ((e.clientY - drag.y) * 3) / node.clientWidth,
        ),
      );
      velocity = Math.min(
        5,
        Math.max(-5, (dx * 1000) / Math.max(12, e.timeStamp - drag.time)),
      );
      drag = { x: e.clientX, y: e.clientY, time: e.timeStamp };
      refresh();
    }
    function up() {
      drag = null;
    }
    function key(e: KeyboardEvent) {
      if (!["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"].includes(e.key))
        return;
      e.preventDefault();
      state.phi +=
        e.key === "ArrowRight" ? 0.22 : e.key === "ArrowLeft" ? -0.22 : 0;
      state.theta +=
        e.key === "ArrowDown" ? 0.15 : e.key === "ArrowUp" ? -0.15 : 0;
      refresh();
    }
    node.addEventListener("pointerdown", down);
    node.addEventListener("pointermove", move);
    node.addEventListener("lostpointercapture", up);
    node.addEventListener("keydown", key);
    reduced.addEventListener("change", refresh);
    return () => {
      intersection.disconnect();
      resize.disconnect();
      cancelAnimationFrame(frame);
      reduced.removeEventListener("change", refresh);
      node.removeEventListener("pointerdown", down);
      node.removeEventListener("pointermove", move);
      node.removeEventListener("lostpointercapture", up);
      node.removeEventListener("keydown", key);
      globe.destroy();
      node.replaceChildren();
    };
  }, [
    id,
    markers,
    routes,
    tilt,
    density,
    rotation,
    arcHeight,
    pulse,
    color,
    sphere,
    dots,
    paused,
  ]);
  return (
    <div
      className={className}
      style={{
        width: "100%",
        position: "relative",
        aspectRatio: "1",
        isolation: "isolate",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: "12.5%",
          borderRadius: "50%",
          boxShadow: "0 0 6px " + color + ", 0 0 38px " + color + "aa",
          background: sphere,
        }}
      />
      <div
        ref={host}
        role="slider"
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={316}
        tabIndex={0}
        aria-label={
          "Drag or use arrow keys to rotate the globe. " +
          markers
            .map((p) => p.label)
            .filter(Boolean)
            .join(", ")
        }
        style={{
          position: "absolute",
          inset: 0,
          outlineOffset: -6,
          touchAction: "pan-y",
          cursor: "grab",
        }}
      />
      {labels &&
        markers.map(
          (m, i) =>
            m.label && (
              <span
                key={i}
                aria-hidden="true"
                style={
                  {
                    position: "absolute",
                    positionAnchor: "--cobe-" + id + i,
                    left: "anchor(center)",
                    bottom: "anchor(top)",
                    opacity: "var(--cobe-visible-" + id + i + ", 0)",
                    transform: "translate(-50%,-9px)",
                    transition: "opacity .2s",
                    fontWeight: 600,
                    whiteSpace: "nowrap",
                    fontSize: "clamp(10px, 1vw, 12px)",
                    background: color,
                    color: "#021217",
                    padding: "2px 8px",
                    borderRadius: 24,
                    pointerEvents: "none",
                  } as CSSProperties
                }
              >
                {m.label}
              </span>
            ),
        )}
    </div>
  );
}
