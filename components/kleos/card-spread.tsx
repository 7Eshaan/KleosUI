"use client";
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";

export interface CardSpreadProps {
  cards: readonly { src: string; alt: string }[];
  arc?: number;
  radius?: number;
  lift?: number;
  push?: number;
  corner?: number;
  frame?: string;
  onSelect?: (index: number) => void;
  className?: string;
}

export function CardSpread({
  cards,
  arc = 88,
  radius = 440,
  lift = 26,
  push = 4,
  corner = 14,
  frame = "#19191b",
  onSelect,
  className,
}: CardSpreadProps) {
  const [active, setActive] = useState<number | null>(null);
  const reduce = useReducedMotion();
  const middle = (cards.length - 1) / 2;
  const edge = Math.min(75, Math.abs(arc) / 2);
  const span = 2 * radius * Math.sin((edge * Math.PI) / 180) + 340;
  const drop = radius * (1 - Math.cos((edge * Math.PI) / 180));
  const height = drop + 350 + lift;
  return (
    <div
      className={className}
      style={{ width: "100%", maxWidth: span, containerType: "inline-size" }}
    >
      <div
        role="group"
        aria-label="Photo cards"
        style={{ position: "relative", aspectRatio: span + "/" + height }}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") setActive(null);
        }}
      >
        {cards.map(({ src, alt }, i) => {
          const distance = active === null ? 0 : i - active;
          const angle =
            ((i - middle) * edge) / (middle || 1) +
            Math.sign(distance) *
              push *
              Math.max(0, (4 - Math.abs(distance)) / 3);
          const raised = i === active;
          const units = (n: number) => (n * 100) / span + "cqw";
          return (
            <motion.button
              key={i}
              type="button"
              aria-label={alt}
              onKeyDown={(e) => {
                if (e.key === "Escape") setActive(null);
              }}
              aria-pressed={raised}
              initial={reduce ? false : { rotate: 0, opacity: 0 }}
              whileInView={{
                rotate: angle,
                opacity: 1,
                scale: raised ? 1.04 : 1,
                y: units(raised ? -lift : 0),
              }}
              viewport={{ once: true }}
              transition={
                reduce
                  ? { duration: 0 }
                  : {
                      type: "spring",
                      stiffness: 185,
                      damping: 24,
                      opacity: { duration: 0.25, delay: i * 0.05 },
                    }
              }
              onPointerEnter={(e) => {
                if (e.pointerType !== "touch") setActive(i);
              }}
              onBlur={() => setActive(null)}
              onFocus={() => setActive(i)}
              onClick={() => {
                setActive(i);
                onSelect?.(i);
              }}
              style={{
                position: "absolute",
                left: "50%",
                top: units(45 + lift),
                marginLeft: units(-84),
                width: units(168),
                height: units(252),
                borderRadius: units(corner),
                boxSizing: "border-box",
                padding: units(4),
                border: 0,
                background: frame,
                transformOrigin: "50% " + units(radius + 126),
                zIndex: raised
                  ? cards.length + 1
                  : Math.ceil(cards.length - Math.abs(i - middle)),
                boxShadow: "0 1cqw 2.2cqw #0004",
                cursor: "pointer",
                outlineOffset: 3,
              }}
            >
              <img
                draggable={false}
                src={src}
                alt=""
                style={{
                  width: "100%",
                  height: "100%",
                  display: "block",
                  borderRadius: units(Math.max(0, corner - 4)),
                  objectFit: "cover",
                }}
              />
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
