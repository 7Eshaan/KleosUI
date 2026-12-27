"use client";

import { AlertCircle, ArrowUpRight, Check, Copy, Loader2 } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  CATALOG,
  COMPONENT_FAMILIES,
  type CatalogEntry,
  type ComponentFamilyFilter,
  type ComponentSlug,
} from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { LiveComponentDemo } from "./component-demos";

type CopyState = "idle" | "loading" | "copied" | "error";

async function copyFetchedSource(
  slug: ComponentSlug,
  cache: Map<ComponentSlug, string>,
): Promise<boolean> {
  const loadText = async (): Promise<string> => {
    const cached = cache.get(slug);
    if (cached !== undefined) return cached;
    const res = await fetch(`/source/${slug}.tsx`, { cache: "no-cache" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    cache.set(slug, text);
    return text;
  };

  // Safari preserves user activation when ClipboardItem receives a Promise synchronously.
  if (
    typeof ClipboardItem !== "undefined" &&
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.write === "function"
  ) {
    try {
      const item = new ClipboardItem({
        "text/plain": loadText().then(
          (text) => new Blob([text], { type: "text/plain" }),
        ),
      });
      await navigator.clipboard.write([item]);
      return true;
    } catch {
      // Fall through to writeText / textarea fallback
    }
  }

  try {
    const text = await loadText();
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function GalleryCard({
  entry,
  copyState,
  onCopySource,
}: {
  entry: CatalogEntry;
  copyState: CopyState;
  onCopySource: (slug: ComponentSlug) => void;
}) {
  return (
    <article className="group flex flex-col">
      {/* Live interactive preview stage */}
      <div
        style={{
          backgroundColor: `var(--stage-${entry.family.toLowerCase()}, ${entry.stageBg})`,
        }}
        className="relative flex h-[260px] w-full items-center justify-center overflow-hidden rounded-[18px] border border-ink/[0.065] p-5 transition-colors duration-200 group-hover:border-ink/[0.13] dark:border-ink/[0.08] dark:group-hover:border-ink/[0.16]"
      >
        <div className="flex h-full w-full items-center justify-center">
          <LiveComponentDemo slug={entry.slug} compact />
        </div>
      </div>

      {/* Clean unboxed caption row — sibling interactive elements (no nested buttons/links) */}
      <div className="mt-3 flex items-center justify-between gap-3 px-0.5">
        <Link
          href={`/components/${entry.slug}`}
          className="truncate rounded-sm text-[14.5px] font-medium tracking-[-0.015em] text-ink transition-colors hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
        >
          {entry.name}
        </Link>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onCopySource(entry.slug)}
            disabled={copyState === "loading"}
            aria-label={
              copyState === "copied"
                ? `Copied ${entry.name} source`
                : copyState === "error"
                  ? `Failed to copy ${entry.name} source`
                  : `Copy ${entry.name} source`
            }
            title={
              copyState === "copied"
                ? "Copied source"
                : copyState === "error"
                  ? "Copy failed — open component page"
                  : "Copy TSX source"
            }
            className={cn(
              "inline-flex h-7 w-7 items-center justify-center rounded-[7px] text-ink-muted transition-colors hover:bg-ink/[0.06] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt",
              copyState === "copied" &&
                "bg-cobalt/[0.09] text-cobalt dark:bg-cobalt/[0.16]",
              copyState === "error" &&
                "bg-[#b42318]/[0.08] text-[#b42318] dark:bg-[#f97066]/[0.14] dark:text-[#fda29b]",
            )}
          >
            {copyState === "loading" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : copyState === "copied" ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : copyState === "error" ? (
              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          <Link
            href={`/components/${entry.slug}`}
            aria-label={`Open ${entry.name} documentation`}
            title={`Open ${entry.name}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] text-ink-muted transition-colors hover:bg-ink/[0.06] hover:text-cobalt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
          >
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function ComponentGallery() {
  const [selectedFamily, setSelectedFamily] =
    useState<ComponentFamilyFilter>("All");
  const [copyStates, setCopyStates] = useState<
    Partial<Record<ComponentSlug, CopyState>>
  >({});
  const [liveStatus, setLiveStatus] = useState("");

  const sourceCacheRef = useRef<Map<ComponentSlug, string>>(new Map());
  const timersRef = useRef<Map<ComponentSlug, ReturnType<typeof setTimeout>>>(
    new Map(),
  );
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    const timers = timersRef.current;
    return () => {
      mountedRef.current = false;
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const visibleEntries =
    selectedFamily === "All"
      ? CATALOG
      : CATALOG.filter((item) => item.family === selectedFamily);

  async function handleCopySource(slug: ComponentSlug) {
    const existingTimer = timersRef.current.get(slug);
    if (existingTimer) clearTimeout(existingTimer);

    const hasCached = sourceCacheRef.current.has(slug);
    if (!hasCached) {
      setCopyStates((prev) => ({ ...prev, [slug]: "loading" }));
    }

    const ok = await copyFetchedSource(slug, sourceCacheRef.current);
    if (!mountedRef.current) return;

    setCopyStates((prev) => ({ ...prev, [slug]: ok ? "copied" : "error" }));
    setLiveStatus(
      ok
        ? `Copied ${slug}.tsx source to clipboard.`
        : `Could not copy ${slug}.tsx source.`,
    );

    const timer = setTimeout(() => {
      if (!mountedRef.current) return;
      setCopyStates((prev) => ({ ...prev, [slug]: "idle" }));
      timersRef.current.delete(slug);
    }, ok ? 2000 : 2600);
    timersRef.current.set(slug, timer);
  }

  return (
    <section
      id="components"
      aria-labelledby="components-heading"
      className="mx-auto max-w-[1240px] scroll-mt-[84px] px-[clamp(20px,6vw,72px)]"
    >
      <output className="sr-only" aria-live="polite">
        {liveStatus}
      </output>

      {/* Fine hairline catalog divider */}
      <div className="border-t border-ink/[0.09] pt-8 sm:pt-10">
        {/* Gallery header & family filters */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-baseline">
            <h2
              id="components-heading"
              className="text-[28px] font-semibold leading-none tracking-[-0.035em] text-ink sm:text-[32px]"
            >
              Components
            </h2>
            <sup className="ml-1.5 font-mono text-[12px] font-normal text-ink-muted">
              {visibleEntries.length}
            </sup>
          </div>

          <fieldset
            aria-label="Filter components by family"
            className="m-0 flex flex-wrap items-center gap-0.5 border-0 p-0 sm:gap-1"
          >
            {COMPONENT_FAMILIES.map((family) => {
              const active = selectedFamily === family;
              return (
                <button
                  key={family}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedFamily(family)}
                  className={cn(
                    "relative shrink-0 rounded-full px-2.5 py-1.5 text-[12.5px] font-medium tracking-[-0.01em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2 focus-visible:ring-offset-paper sm:px-3.5 sm:text-[13px]",
                    active
                      ? "text-paper"
                      : "text-ink-muted hover:text-ink",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="kleos-family-pill"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 34,
                      }}
                      className="absolute inset-0 rounded-full bg-ink"
                    />
                  )}
                  <span className="relative z-10">{family}</span>
                </button>
              );
            })}
          </fieldset>
        </div>

        {/* 3-column editorial gallery grid */}
        <div className="mt-7 grid grid-cols-1 gap-x-[20px] gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {visibleEntries.map((entry) => (
            <GalleryCard
              key={entry.slug}
              entry={entry}
              copyState={copyStates[entry.slug] ?? "idle"}
              onCopySource={handleCopySource}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
