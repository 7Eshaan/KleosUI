"use client";

import * as Tooltip from "@radix-ui/react-tooltip";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <Tooltip.Provider delayDuration={240} skipDelayDuration={120}>
        {children}
      </Tooltip.Provider>
    </MotionConfig>
  );
}
