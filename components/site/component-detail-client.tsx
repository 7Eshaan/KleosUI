"use client";

import * as Tabs from "@radix-ui/react-tabs";
import {
  ArrowUpRight,
  ChevronDown,
  FileCode2,
  Package,
  RotateCcw,
  Sparkles,
  Terminal,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  buildAgentPrompt,
  CATALOG,
  type ComponentSlug,
} from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { LiveComponentDemo } from "./component-demos";
import { CopyButton } from "./copy-button";

const DEFAULT_ORIGIN = "https://kleosui.vercel.app";
const subscribeNoop = () => () => {};

function useResolvedOrigin() {
  return useSyncExternalStore(
    subscribeNoop,
    () => window.location.origin || DEFAULT_ORIGIN,
    () => DEFAULT_ORIGIN,
  );
}

export function MobileComponentSwitcher({
  activeSlug,
}: {
  activeSlug: ComponentSlug;
}) {
  const router = useRouter();

  return (
    <div className="mb-6 lg:hidden">
      <label
        htmlFor="mobile-component-select"
        className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#63625d]"
      >
        Jump to component
      </label>
      <div className="relative">
        <select
          id="mobile-component-select"
          value={activeSlug}
          onChange={(e) => router.push(`/components/${e.target.value}`)}
          className="h-10 w-full appearance-none rounded-[10px] border border-[#171715]/[0.12] bg-[#f6f5f0] pl-3.5 pr-9 text-[14px] font-medium text-[#171715] focus:border-[#243df5] focus:outline-none"
        >
          {CATALOG.map((item) => (
            <option key={item.slug} value={item.slug}>
              {item.name} — {item.family}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#63625d]"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

export function ReplayablePreviewStage({
  slug,
  stageBg,
}: {
  slug: ComponentSlug;
  stageBg: string;
}) {
  const [replayKey, setReplayKey] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const spinTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
    };
  }, []);

  function handleReplay() {
    if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
    setReplayKey((k) => k + 1);
    setSpinning(true);
    spinTimerRef.current = setTimeout(() => {
      setSpinning(false);
      spinTimerRef.current = null;
    }, 380);
  }

  return (
    <div
      style={{ backgroundColor: stageBg }}
      className="relative flex min-h-[360px] w-full items-center justify-center overflow-hidden rounded-[20px] border border-[#171715]/[0.075] px-6 py-12 sm:min-h-[410px] sm:px-10"
    >
      <button
        type="button"
        onClick={handleReplay}
        aria-label="Replay component animation"
        className="absolute right-3.5 top-3.5 z-10 inline-flex h-8 items-center gap-1.5 rounded-[9px] border border-[#171715]/[0.1] bg-[#fbfaf7]/90 px-2.5 text-[12px] font-medium text-[#4a4944] backdrop-blur-sm transition-colors hover:border-[#171715]/[0.24] hover:text-[#171715] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#243df5]"
      >
        <RotateCcw
          className={cn(
            "h-3.5 w-3.5 transition-transform duration-300",
            spinning && "-rotate-180",
          )}
          aria-hidden="true"
        />
        <span>Replay</span>
      </button>

      <div
        key={replayKey}
        className="flex w-full items-center justify-center"
      >
        <LiveComponentDemo slug={slug} compact={false} />
      </div>
    </div>
  );
}

export function AgentActionStrip({
  slug,
  name,
}: {
  slug: ComponentSlug;
  name: string;
}) {
  const origin = useResolvedOrigin();
  const prompt = buildAgentPrompt({ origin, slug, name });

  return (
    <div className="flex flex-wrap items-center gap-2">
      <CopyButton
        text={prompt}
        label="Copy AI prompt"
        copiedLabel="Prompt copied"
        ariaLabel={`Copy AI prompt for ${name}`}
        variant="outline"
        size="sm"
        className="h-8 px-3"
      />

      <a
        href={`/source/${slug}.tsx`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[#171715]/[0.12] bg-[#fbfaf7] px-3 font-mono text-[11.5px] text-[#4e4d48] transition-colors hover:border-[#171715]/[0.28] hover:text-[#243df5]"
      >
        <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Raw TSX</span>
        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
      </a>

      <a
        href={`/r/${slug}.json`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[#171715]/[0.12] bg-[#fbfaf7] px-3 font-mono text-[11.5px] text-[#4e4d48] transition-colors hover:border-[#171715]/[0.28] hover:text-[#243df5]"
      >
        <Package className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Registry JSON</span>
        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
      </a>

      <a
        href="/llms.txt"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[#171715]/[0.12] bg-[#fbfaf7] px-3 font-mono text-[11.5px] text-[#4e4d48] transition-colors hover:border-[#171715]/[0.28] hover:text-[#243df5]"
      >
        <Sparkles className="h-3.5 w-3.5 text-[#243df5]" aria-hidden="true" />
        <span>llms.txt</span>
        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
      </a>
    </div>
  );
}

type PackageManager = "npm" | "pnpm" | "yarn" | "bun";

const PM_LIST: PackageManager[] = ["npm", "pnpm", "yarn", "bun"];

function formatInstallCommand(pm: PackageManager, deps: readonly string[]) {
  const pkgList = deps.join(" ");
  switch (pm) {
    case "npm":
      return `npm install ${pkgList}`;
    case "pnpm":
      return `pnpm add ${pkgList}`;
    case "yarn":
      return `yarn add ${pkgList}`;
    case "bun":
      return `bun add ${pkgList}`;
  }
}

function formatShadcnCommand(pm: PackageManager, registryUrl: string) {
  switch (pm) {
    case "npm":
      return `npx shadcn@latest add ${registryUrl}`;
    case "pnpm":
      return `pnpm dlx shadcn@latest add ${registryUrl}`;
    case "yarn":
      return `yarn dlx shadcn@latest add ${registryUrl}`;
    case "bun":
      return `bunx --bun shadcn@latest add ${registryUrl}`;
  }
}

export function InstallSection({
  slug,
  dependencies,
  sourceCode,
}: {
  slug: ComponentSlug;
  dependencies: readonly string[];
  sourceCode: string | null;
}) {
  const origin = useResolvedOrigin();
  const [pm, setPm] = useState<PackageManager>("npm");

  const registryUrl = `${origin}/r/${slug}.json`;
  const cliCommand = formatShadcnCommand(pm, registryUrl);
  const depCommand =
    dependencies.length > 0 ? formatInstallCommand(pm, dependencies) : null;

  return (
    <Tabs.Root defaultValue="cli" className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs.List
          aria-label="Installation method"
          className="inline-flex items-center rounded-[10px] border border-[#171715]/[0.09] bg-[#f4f3ee] p-1"
        >
          <Tabs.Trigger
            value="cli"
            className="inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-[13px] font-medium text-[#63625d] transition-colors data-[state=active]:bg-[#fbfaf7] data-[state=active]:text-[#171715] data-[state=active]:shadow-[0_1px_2px_rgba(23,23,21,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#243df5]"
          >
            <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>CLI</span>
          </Tabs.Trigger>
          <Tabs.Trigger
            value="manual"
            className="inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-[13px] font-medium text-[#63625d] transition-colors data-[state=active]:bg-[#fbfaf7] data-[state=active]:text-[#171715] data-[state=active]:shadow-[0_1px_2px_rgba(23,23,21,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#243df5]"
          >
            <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Manual</span>
          </Tabs.Trigger>
        </Tabs.List>

        {/* Package manager selector */}
        <fieldset
          aria-label="Package manager"
          className="inline-flex items-center gap-0.5 rounded-[9px] border border-[#171715]/[0.08] bg-[#fbfaf7] p-0.5"
        >
          {PM_LIST.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={pm === item}
              onClick={() => setPm(item)}
              className={cn(
                "rounded-[7px] px-2.5 py-1 font-mono text-[11.5px] transition-colors",
                pm === item
                  ? "bg-[#171715] text-[#fbfaf7]"
                  : "text-[#63625d] hover:text-[#171715]",
              )}
            >
              {item}
            </button>
          ))}
        </fieldset>
      </div>

      <Tabs.Content value="cli" className="mt-3.5 focus:outline-none">
        <div className="flex items-center justify-between gap-3 rounded-[12px] border border-[#171715]/[0.09] bg-[#f6f5f0] px-4 py-3">
          <pre className="kleos-scroll overflow-x-auto font-mono text-[12.75px] text-[#171715]">
            <code>{cliCommand}</code>
          </pre>
          <CopyButton text={cliCommand} label="Copy" copiedLabel="Copied" />
        </div>
        <p className="mt-2.5 text-[13px] text-[#63625d]">
          Adds{" "}
          <code className="rounded bg-[#171715]/[0.05] px-1.5 py-0.5 font-mono text-[12px] text-[#171715]">
            components/kleos/{slug}.tsx
          </code>{" "}
          and installs required dependencies directly from the shadcn-compatible
          registry item.
        </p>
      </Tabs.Content>

      <Tabs.Content value="manual" className="mt-3.5 space-y-4 focus:outline-none">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[13px] font-medium text-[#171715]">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#171715] font-mono text-[10.5px] text-[#fbfaf7]">
              1
            </span>
            <span>Install dependencies</span>
          </div>

          {depCommand ? (
            <div className="flex items-center justify-between gap-3 rounded-[12px] border border-[#171715]/[0.09] bg-[#f6f5f0] px-4 py-3">
              <pre className="kleos-scroll overflow-x-auto font-mono text-[12.75px] text-[#171715]">
                <code>{depCommand}</code>
              </pre>
              <CopyButton text={depCommand} label="Copy" copiedLabel="Copied" />
            </div>
          ) : (
            <div className="rounded-[12px] border border-[#171715]/[0.08] bg-[#f6f5f0] px-4 py-3 text-[13px] text-[#5c5b56]">
              No external packages required beyond React and Tailwind CSS.
            </div>
          )}
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[13px] font-medium text-[#171715]">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#171715] font-mono text-[10.5px] text-[#fbfaf7]">
                2
              </span>
              <span>
                Copy{" "}
                <code className="font-mono text-[12.5px] text-[#243df5]">
                  components/kleos/{slug}.tsx
                </code>
              </span>
            </div>
            {sourceCode && (
              <CopyButton
                text={sourceCode}
                label="Copy full source"
                copiedLabel="Source copied"
                variant="outline"
              />
            )}
          </div>
          <p className="text-[13px] text-[#63625d]">
            Paste the standalone component source from the{" "}
            <a
              href="#source"
              className="font-medium text-[#171715] underline decoration-[#171715]/30 underline-offset-4 transition-colors hover:text-[#243df5] hover:decoration-[#243df5]"
            >
              Source section below
            </a>{" "}
            into your project and adjust any styles or spring tokens as needed.
          </p>
        </div>
      </Tabs.Content>
    </Tabs.Root>
  );
}
