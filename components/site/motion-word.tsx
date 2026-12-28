"use client";

import { useId } from "react";
import { Heatmap } from "@/components/kleos/heatmap";

// A continuous heat source behind the lettering. Varying the width of the
// ribbon gives the shader pockets of hot orange and cool, fine contour lines.
const source =
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="360" viewBox="0 0 320 120"><path fill="black" d="M-20 35Q40 -5 85 35T175 28T260 30T350 8V103Q280 73 219 102T108 88T-20 114Z"/></svg>',
  );

export function MotionWord() {
  const id = useId().replace(/:/g, "");
  return (
    <span className="relative inline-block whitespace-nowrap align-baseline">
      <span className="opacity-0">motion.</span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[1.2em]"
        style={{ maskImage: `url(#${id})` }}
      >
        <svg width="0" height="0" className="absolute">
          <defs>
            <mask
              id={id}
              maskUnits="objectBoundingBox"
              maskContentUnits="objectBoundingBox"
              x="0"
              y="0"
              width="1"
              height="1"
            >
              <g transform="scale(.003125 .008333333)" fill="white">
                <text
                  x="0"
                  y="87"
                  fontSize="100"
                  fontWeight="600"
                  letterSpacing="-4.2"
                  textLength="319"
                  lengthAdjust="spacingAndGlyphs"
                >
                  motion.
                </text>
                <path
                  d="M6 106 Q19 94 32 106 T58 106 T84 106 T110 106 T136 106 T162 106 T188 106 T214 106 T240 106 T266 106 T292 106"
                  fill="none"
                  stroke="white"
                  strokeWidth="5.8"
                  strokeLinecap="round"
                />
              </g>
            </mask>
          </defs>
        </svg>
        <span className="absolute inset-0 bg-current" />
        <span className="motion-heat absolute inset-0">
          <Heatmap
            image={source}
            speed={1.05}
            angle={0}
            scale={1}
            colors={[
              "#264ee3",
              "#397eff",
              "#77eaff",
              "#ffea84",
              "#ff8e21",
              "#ff4416",
              "#ed2944",
            ]}
            colorBack="#344de4"
            innerGlow={0.75}
            outerGlow={0.8}
            contour={0.35}
            noise={0.08}
          />
        </span>
      </span>
    </span>
  );
}
