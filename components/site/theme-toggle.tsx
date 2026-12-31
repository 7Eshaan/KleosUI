"use client";

import {
  ThemeToggle as Toggle,
  type ThemeToggleProps,
} from "@/components/kleos/theme-toggle";
import { useTheme } from "./theme-provider";

export function ThemeToggle(
  props: Omit<ThemeToggleProps, "theme" | "onThemeChange">,
) {
  const { theme, setTheme } = useTheme();
  return <Toggle {...props} theme={theme} onThemeChange={setTheme} />;
}
