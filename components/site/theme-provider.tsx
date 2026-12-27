"use client";

import {
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useSyncExternalStore,
} from "react";
import { flushSync } from "react-dom";
import { THEME_STORAGE_KEY, type Theme } from "./theme-config";

export { THEME_STORAGE_KEY, type Theme };

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (updateCallback: () => void) => ViewTransitionLike;
};

const listeners = new Set<() => void>();
let currentTheme: Theme | null = null;
let memoryOverride: Theme | null = null;

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function isValidTheme(value: unknown): value is Theme {
  return value === "dark" || value === "light";
}

function readStoredTheme(): Theme | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isValidTheme(value) ? value : null;
  } catch {
    return null;
  }
}

function writeStoredTheme(theme: Theme): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    return true;
  } catch {
    return false;
  }
}

function getSystemTheme(): Theme {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "light";
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function resolveCurrentTheme(): Theme {
  const stored = readStoredTheme();
  if (stored) return stored;
  if (memoryOverride) return memoryOverride;
  return getSystemTheme();
}

function applyThemeAttribute(theme: Theme) {
  if (typeof document === "undefined") return;
  if (document.documentElement.getAttribute("data-theme") !== theme) {
    document.documentElement.setAttribute("data-theme", theme);
  }
}

function commitTheme(theme: Theme, synchronous = false) {
  currentTheme = theme;
  applyThemeAttribute(theme);
  if (synchronous) {
    try {
      flushSync(() => {
        notifyListeners();
      });
      return;
    } catch {
      // Fall through to standard notification if already inside a render/commit
    }
  }
  notifyListeners();
}

function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getThemeSnapshot(): Theme {
  if (currentTheme) return currentTheme;
  if (typeof document !== "undefined") {
    const attr = document.documentElement.getAttribute("data-theme");
    if (isValidTheme(attr)) {
      currentTheme = attr;
      return attr;
    }
  }
  const resolved = resolveCurrentTheme();
  currentTheme = resolved;
  return resolved;
}

function getServerThemeSnapshot(): Theme {
  return "light";
}

const subscribeNoop = () => () => {};

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return true;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function setExplicitTheme(
  next: Theme,
  triggerEl?: HTMLElement | null,
) {
  const wrote = writeStoredTheme(next);
  memoryOverride = wrote ? null : next;

  if (typeof document === "undefined") {
    commitTheme(next);
    return;
  }

  const doc = document as DocumentWithViewTransition;
  const canAnimateReveal =
    typeof doc.startViewTransition === "function" && !prefersReducedMotion();

  if (!canAnimateReveal || !doc.startViewTransition) {
    commitTheme(next);
    return;
  }

  const rect = triggerEl?.getBoundingClientRect();
  const originX = rect ? rect.left + rect.width / 2 : window.innerWidth - 36;
  const originY = rect ? rect.top + rect.height / 2 : 38;
  const endRadius = Math.hypot(
    Math.max(originX, window.innerWidth - originX),
    Math.max(originY, window.innerHeight - originY),
  );

  const root = document.documentElement;
  root.classList.add("theme-transitioning");

  try {
    const transition = doc.startViewTransition(() => {
      commitTheme(next, true);
    });

    transition.ready
      .then(() => {
        root.animate(
          {
            clipPath: [
              `circle(0px at ${originX}px ${originY}px)`,
              `circle(${endRadius}px at ${originX}px ${originY}px)`,
            ],
          },
          {
            duration: 480,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          },
        );
      })
      .catch(() => {
        // Ignore aborted or unsupported transition animations
      });

    transition.finished
      .catch(() => {
        // Ignore transition cancellation
      })
      .finally(() => {
        root.classList.remove("theme-transitioning");
      });
  } catch {
    root.classList.remove("theme-transitioning");
    commitTheme(next);
  }
}

export function useTheme() {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  );
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );

  const setTheme = useCallback(
    (next: Theme, triggerEl?: HTMLElement | null) => {
      setExplicitTheme(next, triggerEl);
    },
    [],
  );

  const toggleTheme = useCallback((triggerEl?: HTMLElement | null) => {
    const current = getThemeSnapshot();
    setExplicitTheme(current === "dark" ? "light" : "dark", triggerEl);
  }, []);

  return {
    theme,
    mounted,
    setTheme,
    toggleTheme,
  };
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Re-apply resolved theme before paint (also restores attribute after React Strict Mode dev remounts)
  useLayoutEffect(() => {
    const resolved = resolveCurrentTheme();
    const changed = currentTheme !== resolved;
    currentTheme = resolved;
    applyThemeAttribute(resolved);
    if (changed) {
      notifyListeners();
    }
  }, []);

  useEffect(() => {
    const mediaQuery =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-color-scheme: dark)")
        : null;

    function handleSystemChange(event: MediaQueryListEvent) {
      // Follow OS changes only while no explicit user override exists
      if (readStoredTheme() !== null || memoryOverride !== null) return;
      commitTheme(event.matches ? "dark" : "light");
    }

    function handleStorage(event: StorageEvent) {
      if (event.key !== null && event.key !== THEME_STORAGE_KEY) return;
      memoryOverride = null;
      const stored = readStoredTheme();
      const next = stored ?? getSystemTheme();
      commitTheme(next);
    }

    if (mediaQuery) {
      if (typeof mediaQuery.addEventListener === "function") {
        mediaQuery.addEventListener("change", handleSystemChange);
      } else if (typeof mediaQuery.addListener === "function") {
        mediaQuery.addListener(handleSystemChange);
      }
    }
    window.addEventListener("storage", handleStorage);

    return () => {
      if (mediaQuery) {
        if (typeof mediaQuery.removeEventListener === "function") {
          mediaQuery.removeEventListener("change", handleSystemChange);
        } else if (typeof mediaQuery.removeListener === "function") {
          mediaQuery.removeListener(handleSystemChange);
        }
      }
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  return children;
}
