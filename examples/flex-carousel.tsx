"use client";
import { useState } from "react";
import {
  FlexCarousel,
  BEND_PRESETS,
  type FlexCarouselProps,
} from "@/components/kleos/flex-carousel";
import { usePlaygroundCode } from "@/lib/playground";
import { Stage, docs, example, Settings } from "./playground-kit";
const slug = "flex-carousel";
const defaults = {
  items: [
    { src: "/images/studies/9.webp", title: "Iridescence" },
    { src: "/images/studies/10.webp", title: "Still" },
    { src: "/images/studies/2.webp", title: "Vermilion" },
    { src: "/images/studies/12.webp", title: "Bloom" },
    { src: "/images/studies/3.webp", title: "Orbit" },
    { src: "/images/studies/8.webp", title: "Ember" },
    { src: "/images/studies/6.webp", title: "Alloy" },
    { src: "/images/studies/1.webp", title: "Cobalt" },
    { src: "/images/studies/14.webp", title: "Drift" },
    { src: "/images/studies/15.webp", title: "Paper" },
  ],
  height: 430,
  preset: "liquid",
  intro: "rise",
  fit: "natural",
  cardHeight: 0.5,
  gap: 12,
  radius: 0,
  ...BEND_PRESETS.liquid,
  squeeze: 0.2,
  captions: true,
  autoplay: false,
  interval: 4,
  captureWheel: true,
  focusOnClick: true,
} satisfies FlexCarouselProps;

export const meta = docs(
  "Bend a continuous strip of photographs around the active frame.",
  example(slug, defaults),
  [
    [
      "items",
      "FlexCarouselItem[]",
      "Ordered images with src and optional alt, title and subtitle.",
    ],
    [
      "preset",
      "'liquid' | 'ribbon' | 'vortex' | 'arch'",
      "Lens profile before individual overrides.",
      "liquid",
    ],
    [
      "intro",
      "'rise' | 'bloom' | 'spin' | 'deal' | 'none'",
      "Entrance animation.",
      "rise",
    ],
    [
      "fit",
      "'natural' | 'portrait' | 'square' | 'landscape'",
      "Image proportions.",
      "natural",
    ],
    ["radius", "number", "Card corner radius in pixels.", "0"],
    ["lensWidth", "number", "Horizontal lens scale.", "0.74"],
    ["lensHeight", "number", "Vertical lens scale.", "1.18"],
    ["tilt", "number", "Lens angle in degrees.", "62"],
    ["roundness", "number", "Rounding of the lens.", "1"],
    ["curl", "'twist' | 'rise' | 'fall'", "Edge direction.", "twist"],
    ["liquid", "number", "Ripple strength.", "0"],
    ["followCursor", "boolean", "Move the lens with the cursor.", "false"],
    [
      "onChange",
      "(index:number,item:FlexCarouselItem)=>void",
      "Called when a photo is centered.",
    ],
    [
      "onSelect",
      "(index:number,item:FlexCarouselItem)=>void",
      "Called on click or keyboard selection.",
    ],
    ["style", "CSSProperties", "Inline styles for the carousel."],
    ["defaultIndex", "number", "Initially centered photo.", "0"],
    ["onIndexChange", "(index:number) => void", "Reports the centered frame."],
    ["height", "number", "Stage height (320–580px).", "430"],
    ["cardHeight", "number", "Card height (0.3–0.62).", "0.5"],
    ["gap", "number", "Gap (0–42px).", "12"],
    ["bend", "number", "Bend (0–0.65).", "0.34"],
    ["reach", "number", "Reach (0.1–0.8).", "0.38"],
    ["dispersion", "number", "Dispersion (0–1).", "0.45"],
    ["squeeze", "number", "Squeeze (0–0.6).", "0.2"],
    ["captions", "boolean", "Captions.", "true"],
    ["autoplay", "boolean", "Autoplay.", "false"],
    ["interval", "number", "Interval (1–12s).", "4"],
    ["captureWheel", "boolean", "Capture wheel.", "true"],
    ["focusOnClick", "boolean", "Focus on click.", "true"],
  ],
  ["ogl"],
);
export default function Demo({ compact = false }: { compact?: boolean }) {
  const [props, set] = useState<FlexCarouselProps>(defaults);
  usePlaygroundCode(compact ? null : example(slug, props));
  return (
    <Stage
      compact={compact}
      hint="Drag horizontally, click a frame or use the arrow keys."
      width={920}
      compactWidth={560}
      controls={
        <>
          <label>
            Preset
            <select
              value={props.preset}
              onChange={(e) => {
                const preset = e.target.value as keyof typeof BEND_PRESETS;
                set({ ...props, preset, ...BEND_PRESETS[preset] });
              }}
            >
              {Object.keys(BEND_PRESETS).map((key) => (
                <option key={key} value={key}>
                  {key[0].toUpperCase() + key.slice(1)}
                </option>
              ))}
            </select>
          </label>
          <Settings
            values={props}
            change={set}
            fields={{
              intro: ["Intro", ["rise", "bloom", "spin", "deal", "none"]],
              fit: ["Fit", ["natural", "portrait", "square", "landscape"]],
              height: ["Stage height", 320, 580, 10, "px"],
              cardHeight: ["Card height", 0.3, 0.62, 0.01],
              gap: ["Gap", 0, 42, 1, "px"],
              radius: ["Radius", 0, 48, 1, "px"],
              lensWidth: ["Lens width", 0.2, 1.5, 0.01],
              lensHeight: ["Lens height", 0.2, 1.8, 0.01],
              tilt: ["Tilt", -90, 90, 1, "°"],
              roundness: ["Roundness", 0, 1, 0.01],
              curl: ["Curl", ["twist", "rise", "fall"]],
              liquid: ["Liquid", 0, 1, 0.01],
              followCursor: ["Follow cursor"],
              bend: ["Bend", 0, 0.65, 0.01],
              reach: ["Reach", 0.1, 0.8, 0.01],
              dispersion: ["Dispersion", 0, 1, 0.01],
              squeeze: ["Squeeze", 0, 0.6, 0.01],
              captions: ["Captions"],
              autoplay: ["Autoplay"],
              interval: ["Interval", 1, 12, 1, "s"],
              captureWheel: ["Capture wheel"],
              focusOnClick: ["Focus on click"],
            }}
          />
        </>
      }
    >
      <FlexCarousel
        key={props.intro}
        {...props}
        captureWheel={!compact && props.captureWheel}
        height={compact ? 235 : props.height}
      />
    </Stage>
  );
}
