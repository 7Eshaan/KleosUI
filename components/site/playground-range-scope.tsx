"use client";

import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";

const RANGE_SELECTOR = 'input[type="range"]:not([data-kleos-range="custom"])';

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

function isTrackedRangeInput(node: unknown): node is HTMLInputElement {
  return (
    node instanceof HTMLInputElement &&
    node.type === "range" &&
    node.getAttribute("data-kleos-range") !== "custom"
  );
}

function syncRangeElement(input: HTMLInputElement): void {
  const min = input.min !== "" ? Number(input.min) : 0;
  const max = input.max !== "" ? Number(input.max) : 100;
  const safeMin = Number.isFinite(min) ? min : 0;
  const safeMax = Number.isFinite(max) ? max : 100;
  const span = safeMax - safeMin;

  const rawValue =
    input.value !== "" ? Number(input.value) : safeMin + span / 2;
  const safeValue = Number.isFinite(rawValue) ? rawValue : safeMin;

  const ratio =
    span > 0 ? Math.min(1, Math.max(0, (safeValue - safeMin) / span)) : 0;

  const pct = `${(ratio * 100).toFixed(2)}%`;
  const stop =
    ratio <= 0
      ? "0%"
      : ratio >= 1
        ? "100%"
        : `calc(${ratio.toFixed(6)} * (100% - var(--kleos-range-thumb)) + var(--kleos-range-thumb) / 2)`;

  if (input.style.getPropertyValue("--kleos-range-progress") !== pct) {
    input.style.setProperty("--kleos-range-progress", pct);
  }
  if (input.style.getPropertyValue("--kleos-range-stop") !== stop) {
    input.style.setProperty("--kleos-range-stop", stop);
  }
}

/**
 * Chains onto an input's existing `value` descriptor (preserving React's
 * internal `_valueTracker` when present) so programmatic `.value = ...`
 * updates sync the track progress in O(1) without polling or broad observers.
 */
function attachValueHook(input: HTMLInputElement): () => void {
  const ownDesc = Object.getOwnPropertyDescriptor(input, "value");
  const protoDesc = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  );
  const baseDesc = ownDesc ?? protoDesc;

  if (
    !baseDesc ||
    typeof baseDesc.get !== "function" ||
    typeof baseDesc.set !== "function" ||
    (ownDesc && !ownDesc.configurable)
  ) {
    return () => {};
  }

  const baseGet = baseDesc.get;
  const baseSet = baseDesc.set;

  Object.defineProperty(input, "value", {
    configurable: true,
    enumerable: baseDesc.enumerable ?? true,
    get() {
      return baseGet.call(this);
    },
    set(nextValue: string) {
      baseSet.call(this, nextValue);
      syncRangeElement(input);
    },
  });

  return () => {
    if (ownDesc) {
      Object.defineProperty(input, "value", ownDesc);
    } else {
      delete (input as unknown as Record<string, unknown>).value;
    }
  };
}

/**
 * Scopes custom cross-browser range input styling and keeps filled-track
 * progress synchronized across user drags, keyboard input, playground resets,
 * and programmatic React state updates without observing style animations.
 */
export function PlaygroundRangeScope({ children }: { children: ReactNode }) {
  const scopeRef = useRef<HTMLDivElement | null>(null);

  useIsomorphicLayoutEffect(() => {
    const root = scopeRef.current;
    if (!root) return;

    const cleanups = new Map<HTMLInputElement, () => void>();

    const register = (input: HTMLInputElement) => {
      if (!cleanups.has(input)) {
        cleanups.set(input, attachValueHook(input));
      }
      syncRangeElement(input);
    };

    const unregister = (input: HTMLInputElement) => {
      const cleanup = cleanups.get(input);
      if (cleanup) {
        cleanup();
        cleanups.delete(input);
      }
    };

    const registerSubtree = (node: Node) => {
      if (isTrackedRangeInput(node)) {
        register(node);
        return;
      }
      if (node instanceof Element) {
        for (const input of node.querySelectorAll<HTMLInputElement>(
          RANGE_SELECTOR,
        )) {
          register(input);
        }
      }
    };

    const unregisterSubtree = (node: Node) => {
      if (cleanups.size === 0) return;
      if (node instanceof HTMLInputElement) {
        unregister(node);
        return;
      }
      if (node instanceof Element) {
        for (const input of node.querySelectorAll<HTMLInputElement>("input")) {
          unregister(input);
        }
      }
    };

    const handleDirectInput = (event: Event) => {
      if (isTrackedRangeInput(event.target)) {
        register(event.target);
      }
    };

    // Initial synchronous scan & sync before paint.
    for (const input of root.querySelectorAll<HTMLInputElement>(
      RANGE_SELECTOR,
    )) {
      register(input);
    }

    root.addEventListener("input", handleDirectInput, true);
    root.addEventListener("change", handleDirectInput, true);

    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === "childList") {
          for (const node of record.removedNodes) {
            unregisterSubtree(node);
          }
          for (const node of record.addedNodes) {
            registerSubtree(node);
          }
        } else if (record.type === "attributes") {
          if (isTrackedRangeInput(record.target)) {
            register(record.target);
          } else if (record.target instanceof HTMLInputElement) {
            unregister(record.target);
          }
        }
      }
    });

    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["value", "min", "max", "step", "type"],
    });

    return () => {
      observer.disconnect();
      root.removeEventListener("input", handleDirectInput, true);
      root.removeEventListener("change", handleDirectInput, true);
      for (const cleanup of cleanups.values()) {
        cleanup();
      }
      cleanups.clear();
    };
  }, []);

  return (
    <div ref={scopeRef} data-kleos-playground-scope="" className="contents">
      {children}
    </div>
  );
}
