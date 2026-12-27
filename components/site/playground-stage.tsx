"use client";

import { Check, ChevronDown, Code2, Copy, RotateCcw } from "lucide-react";
import {
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ComponentFamily, ComponentSlug } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { usePlayground } from "@/lib/playground";
import { LiveComponentDemo } from "./component-demos";
import { copyTextSafely } from "./copy-button";

const TSX_TOKEN_RE =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`)|(<\/?)([A-Za-z][A-Za-z0-9.]*)|\b(import|export|from|default|function|return|const|let|var|type|interface|as|new|if|else|true|false|null|undefined)\b|\b(\d+(?:\.\d+)?)\b/g;

const MIN_VISIBLE_CODE_PX = 170;

function highlightTsx(code: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let keyIndex = 0;

  for (const match of code.matchAll(TSX_TOKEN_RE)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      nodes.push(code.slice(lastIndex, start));
    }

    const [full, comment, str, tagPrefix, tagName, keyword, num] = match;

    if (comment) {
      nodes.push(
        <span
          key={keyIndex++}
          className="italic text-[#63625d] dark:text-[#8c8b85]"
        >
          {comment}
        </span>,
      );
    } else if (str) {
      nodes.push(
        <span
          key={keyIndex++}
          className="text-[#1f684e] dark:text-[#6ee7b7]"
        >
          {str}
        </span>,
      );
    } else if (tagPrefix && tagName) {
      nodes.push(
        <span key={keyIndex++} className="text-[#63625d] dark:text-[#8c8b85]">
          {tagPrefix}
        </span>,
      );
      nodes.push(
        <span
          key={keyIndex++}
          className="text-[var(--cobalt,#243df5)]"
        >
          {tagName}
        </span>,
      );
    } else if (keyword) {
      nodes.push(
        <span
          key={keyIndex++}
          className="text-[var(--cobalt,#243df5)]"
        >
          {keyword}
        </span>,
      );
    } else if (num) {
      nodes.push(
        <span
          key={keyIndex++}
          className="text-[#9e3f19] dark:text-[#fbbf24]"
        >
          {num}
        </span>,
      );
    } else {
      nodes.push(full);
    }

    lastIndex = start + full.length;
  }

  if (lastIndex < code.length) {
    nodes.push(code.slice(lastIndex));
  }

  return nodes;
}

export interface PlaygroundStageProps {
  readonly slug: ComponentSlug;
  readonly name: string;
  readonly family: ComponentFamily;
  readonly stageBg: string;
}

export function PlaygroundStage({
  slug,
  name,
  family,
  stageBg,
}: PlaygroundStageProps) {
  const playground = usePlayground();
  const [localResetKey, setLocalResetKey] = useState(0);
  const [localCodeOpen, setLocalCodeOpen] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">(
    "idle",
  );
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  const spinTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);
  const usageSectionRef = useRef<HTMLDivElement | null>(null);
  const usageHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const usagePanelRef = useRef<HTMLDivElement | null>(null);
  const usageToggleRef = useRef<HTMLButtonElement | null>(null);
  const pendingToolbarOpenRef = useRef<{ isKeyboard: boolean } | null>(null);

  const code = playground?.code ?? "";
  const isCustomized = playground?.isCustomized ?? false;
  const codeOpen = playground?.codeOpen ?? localCodeOpen;
  const setCodeOpen = playground?.setCodeOpen ?? setLocalCodeOpen;
  const resetKey = playground?.resetKey ?? localResetKey;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Automatically expand the live usage code panel when deep-linking to #usage-heading or #usage.
  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash;
      if (hash === "#usage-heading" || hash === "#usage") {
        setCodeOpen(true);
      }
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, [setCodeOpen]);

  // When opening from the top toolbar, reveal #usage if the heading and initial code
  // would otherwise sit out of view, and move keyboard focus to the Usage disclosure button.
  useEffect(() => {
    if (!codeOpen) {
      pendingToolbarOpenRef.current = null;
      return;
    }

    const pendingOpen = pendingToolbarOpenRef.current;
    if (!pendingOpen) return;
    pendingToolbarOpenRef.current = null;

    if (pendingOpen.isKeyboard) {
      usageToggleRef.current?.focus({ preventScroll: true });
    }

    const usageSection = usageSectionRef.current;
    const usageHeading = usageHeadingRef.current;
    const usagePanel = usagePanelRef.current;
    if (!usageSection || !usageHeading || !usagePanel) return;

    const viewportHeight =
      window.innerHeight || document.documentElement.clientHeight;
    const scrollMarginTop = Math.max(
      0,
      Number.parseFloat(window.getComputedStyle(usageSection).scrollMarginTop) ||
        0,
    );
    const headingRect = usageHeading.getBoundingClientRect();
    const panelRect = usagePanel.getBoundingClientRect();
    const requiredBottom = Math.max(
      headingRect.bottom,
      panelRect.top + Math.min(panelRect.height, MIN_VISIBLE_CODE_PX),
    );
    const isAlreadyVisible =
      headingRect.top >= scrollMarginTop && requiredBottom <= viewportHeight;

    if (!isAlreadyVisible) {
      const prefersReducedMotion =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      usageSection.scrollIntoView({
        behavior: prefersReducedMotion ? "instant" : "smooth",
        block: "start",
      });
    }
  }, [codeOpen]);

  const trimmedCode = code.trimEnd();
  const hasCode = trimmedCode.trim().length > 0;
  const lineCount = hasCode ? trimmedCode.split("\n").length : 0;

  const highlightedNodes = useMemo(
    () => (codeOpen && hasCode ? highlightTsx(trimmedCode) : null),
    [codeOpen, hasCode, trimmedCode],
  );

  function handleReset() {
    if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
    if (playground) {
      playground.resetPlayground();
    } else {
      setLocalResetKey((k) => k + 1);
    }
    setSpinning(true);
    setLiveAnnouncement(`${name} playground reset to defaults.`);
    spinTimerRef.current = setTimeout(() => {
      if (mountedRef.current) setSpinning(false);
      spinTimerRef.current = null;
    }, 360);
  }

  function toggleCode() {
    if (playground) {
      playground.toggleCodeOpen();
    } else {
      setLocalCodeOpen((prev) => !prev);
    }
  }

  function handleToolbarToggleCode(event: ReactMouseEvent<HTMLButtonElement>) {
    pendingToolbarOpenRef.current = !codeOpen
      ? { isKeyboard: event.detail === 0 }
      : null;
    toggleCode();
  }

  function handleUsageToggleCode() {
    pendingToolbarOpenRef.current = null;
    toggleCode();
  }

  async function handleCopyCode() {
    if (!hasCode) return;
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    const ok = await copyTextSafely(trimmedCode);
    if (!mountedRef.current) return;
    setCopyStatus(ok ? "copied" : "error");
    setLiveAnnouncement(
      ok
        ? `Copied configured ${name} TSX usage code.`
        : `Failed to copy ${name} code.`,
    );
    copyTimerRef.current = setTimeout(() => {
      if (mountedRef.current) setCopyStatus("idle");
      copyTimerRef.current = null;
    }, 2000);
  }

  const stageBackground = `var(--stage-${family.toLowerCase()}, ${stageBg})`;

  return (
    <div className="overflow-hidden rounded-[20px] border border-[var(--hairline,rgba(23,23,21,0.09))] bg-[var(--paper,#fbfaf7)] dark:bg-[var(--surface,#161920)] shadow-[0_1px_2px_rgba(23,23,21,0.03)] dark:shadow-none">
      <output className="sr-only" aria-live="polite">
        {liveAnnouncement}
      </output>

      {/* Compact Playground toolbar adjacent to preview */}
      <div
        role="toolbar"
        aria-label={`${name} playground controls`}
        className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline,rgba(23,23,21,0.09))] bg-[var(--surface,#f6f5f0)] px-3 py-2.5 sm:px-4"
      >
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className={cn(
              "h-2 w-2 shrink-0 rounded-full transition-colors",
              isCustomized
                ? "bg-[var(--cobalt,#243df5)]"
                : "bg-[var(--cobalt,#243df5)]/65",
            )}
          />
          <span className="text-[13px] font-semibold tracking-[-0.015em] text-[var(--ink,#171715)]">
            Playground
          </span>
          {isCustomized && (
            <span className="rounded-full bg-[var(--cobalt,#243df5)]/10 px-2 py-0.5 font-mono text-[10.5px] font-medium text-[var(--cobalt,#243df5)] dark:bg-[var(--cobalt,#243df5)]/20">
              Configured
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleToolbarToggleCode}
            aria-expanded={codeOpen}
            aria-controls="playground-usage-panel"
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-[8px] border px-2.5 text-[12px] font-medium tracking-[-0.01em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt,#243df5)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--surface,#f6f5f0)]",
              codeOpen
                ? "border-[var(--cobalt,#243df5)]/30 bg-[var(--cobalt,#243df5)]/10 text-[var(--cobalt,#243df5)] dark:bg-[var(--cobalt,#243df5)]/18"
                : "border-[var(--hairline,rgba(23,23,21,0.1))] bg-[var(--paper,#fbfaf7)] dark:bg-[var(--panel,#1b1f28)] text-[var(--ink-muted,#5c5b56)] hover:border-[#171715]/[0.24] hover:text-[var(--ink,#171715)] dark:hover:border-white/25",
            )}
          >
            <Code2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{codeOpen ? "Hide code" : "Show code"}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset playground"
            className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--hairline,rgba(23,23,21,0.1))] bg-[var(--paper,#fbfaf7)] dark:bg-[var(--panel,#1b1f28)] px-2.5 text-[12px] font-medium tracking-[-0.01em] text-[var(--ink-muted,#5c5b56)] transition-colors hover:border-[#171715]/[0.24] hover:text-[var(--ink,#171715)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt,#243df5)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--surface,#f6f5f0)] dark:hover:border-white/25"
          >
            <RotateCcw
              className={cn(
                "h-3.5 w-3.5 shrink-0 transition-transform duration-300 motion-reduce:transition-none",
                spinning && "-rotate-180",
              )}
              aria-hidden="true"
            />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={handleCopyCode}
            disabled={!hasCode}
            aria-label="Copy code"
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-[12px] font-medium tracking-[-0.01em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt,#243df5)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--surface,#f6f5f0)] disabled:cursor-not-allowed disabled:opacity-50",
              copyStatus === "error"
                ? "bg-[#b42318] text-white"
                : "bg-[var(--primary,#243df5)] text-white hover:bg-[var(--primary-hover,#1b31d8)]",
            )}
          >
            {copyStatus === "copied" ? (
              <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span aria-hidden="true">
              {copyStatus === "copied"
                ? "Copied"
                : copyStatus === "error"
                  ? "Copy failed"
                  : "Copy code"}
            </span>
          </button>
        </div>
      </div>

      {/* Live interactive preview stage (never unmounts when inspecting code) */}
      <div
        style={{ backgroundColor: stageBackground }}
        className="relative flex min-h-[320px] w-full min-w-0 items-center justify-center px-2.5 py-7 sm:min-h-[400px] sm:px-8 sm:py-11"
      >
        <div
          key={resetKey}
          className="flex w-full min-w-0 items-center justify-center"
        >
          <LiveComponentDemo slug={slug} compact={false} />
        </div>
      </div>

      {/* Live configured Usage section immediately below preview (single source of truth) */}
      <div
        ref={usageSectionRef}
        id="usage"
        role="region"
        aria-labelledby="usage-heading"
        className="scroll-mt-[96px] border-t border-[var(--hairline,rgba(23,23,21,0.09))] bg-[var(--surface,#f6f5f0)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 sm:px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <h2
              ref={usageHeadingRef}
              id="usage-heading"
              className="scroll-mt-[96px] text-[13px] font-semibold tracking-[-0.015em] text-[var(--ink,#171715)]"
            >
              Usage
            </h2>
            <span className="hidden truncate font-mono text-[11.5px] text-[var(--ink-muted,#5c5b56)] sm:inline">
              example-{slug}.tsx
            </span>
            {hasCode && (
              <span className="shrink-0 font-mono text-[11px] text-[var(--ink-muted,#5c5b56)]">
                {lineCount} {lineCount === 1 ? "line" : "lines"}
              </span>
            )}
            <span
              className={cn(
                "hidden shrink-0 font-mono text-[10.5px] md:inline",
                isCustomized
                  ? "text-[var(--cobalt,#243df5)]"
                  : "text-[var(--ink-muted,#5c5b56)]",
              )}
            >
              {isCustomized ? "· synced with controls" : "· live TSX"}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {codeOpen && hasCode && (
              <button
                type="button"
                onClick={handleCopyCode}
                aria-label="Copy usage code"
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-[7px] px-2.5 text-[11.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt,#243df5)]",
                  copyStatus === "copied"
                    ? "bg-[var(--cobalt,#243df5)]/12 text-[var(--cobalt,#243df5)]"
                    : "bg-[#171715]/[0.05] text-[var(--ink-muted,#5c5b56)] hover:bg-[#171715]/[0.1] hover:text-[var(--ink,#171715)] dark:bg-white/[0.07] dark:hover:bg-white/[0.12]",
                )}
              >
                {copyStatus === "copied" ? (
                  <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                ) : (
                  <Copy className="h-3 w-3 shrink-0" aria-hidden="true" />
                )}
                <span aria-hidden="true">
                  {copyStatus === "copied" ? "Copied" : "Copy"}
                </span>
              </button>
            )}

            <button
              ref={usageToggleRef}
              type="button"
              onClick={handleUsageToggleCode}
              aria-expanded={codeOpen}
              aria-controls="playground-usage-panel"
              className="inline-flex h-7 items-center gap-1 rounded-[7px] px-2 text-[12px] font-medium text-[var(--ink-muted,#5c5b56)] transition-colors hover:bg-[#171715]/[0.06] hover:text-[var(--ink,#171715)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt,#243df5)] dark:hover:bg-white/[0.08]"
            >
              <span>{codeOpen ? "Collapse" : "Inspect TSX"}</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 transition-transform duration-200 motion-reduce:transition-none",
                  codeOpen && "rotate-180",
                )}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        <div
          ref={usagePanelRef}
          id="playground-usage-panel"
          hidden={!codeOpen}
          className="border-t border-[var(--hairline,rgba(23,23,21,0.08))] bg-[var(--paper,#fbfaf7)] dark:bg-[#12151b]"
        >
          {codeOpen &&
            (hasCode ? (
              <div
                // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Keep overflow live code block keyboard-scrollable (WCAG scrollable-region-focusable)
                tabIndex={0}
                aria-label={`${name} live configured TSX usage code`}
                className="kleos-scroll max-h-[420px] overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--cobalt,#243df5)]"
              >
                <pre className="m-0 px-4 py-4 font-mono text-[12.5px] leading-[1.68] text-[var(--ink,#171715)] sm:px-5">
                  <code className="block min-w-max">{highlightedNodes}</code>
                </pre>
              </div>
            ) : (
              <div className="px-4 py-4 text-[13px] text-[var(--ink-muted,#5c5b56)] sm:px-5">
                Interact with the controls above to generate configured TSX
                usage.
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
