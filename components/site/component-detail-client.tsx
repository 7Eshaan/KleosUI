"use client";

import * as Tabs from "@radix-ui/react-tabs";
import {
  ArrowUpRight,
  ChevronDown,
  FileCode2,
  Package,
  Sparkles,
  Terminal,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import {
  buildAgentPrompt,
  CATALOG,
  CATALOG_BY_SLUG,
  type ComponentFamily,
  type ComponentSlug,
} from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { usePlayground } from "@/lib/playground";
import { CopyButton } from "./copy-button";
import { PlaygroundStage } from "./playground-stage";

export { PlaygroundStage };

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
        className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[0.08em] text-[var(--ink-muted,#5c5b56)]"
      >
        Jump to component
      </label>
      <div className="relative">
        <select
          id="mobile-component-select"
          value={activeSlug}
          onChange={(e) => router.push(`/components/${e.target.value}`)}
          className="h-10 w-full appearance-none rounded-[10px] border border-[var(--hairline,rgba(23,23,21,0.12))] bg-[var(--surface,#f6f5f0)] pl-3.5 pr-9 text-[14px] font-medium text-[var(--ink,#171715)] focus:border-[var(--cobalt,#243df5)] focus:outline-none focus:ring-2 focus:ring-[var(--cobalt,#243df5)]/25"
        >
          {CATALOG.map((item) => (
            <option key={item.slug} value={item.slug}>
              {item.name} — {item.family}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted,#5c5b56)]"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

export function ReplayablePreviewStage({
  slug,
  stageBg,
  family,
  name,
}: {
  slug: ComponentSlug;
  stageBg: string;
  family?: ComponentFamily;
  name?: string;
}) {
  const entry = CATALOG_BY_SLUG[slug];
  return (
    <PlaygroundStage
      slug={slug}
      name={name ?? entry.name}
      family={family ?? entry.family}
      stageBg={stageBg}
    />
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
  const playground = usePlayground();
  const prompt = buildAgentPrompt({
    origin,
    slug,
    name,
    usageCode: playground?.code,
  });

  return (
    <div className="flex flex-wrap items-center gap-2">
      <CopyButton
        text={prompt}
        label="Copy AI prompt"
        copiedLabel="Prompt copied"
        ariaLabel={`Copy AI prompt for ${name}`}
        variant="outline"
        size="sm"
        className="h-8 border-[var(--hairline,rgba(23,23,21,0.14))] bg-[var(--paper,#fbfaf7)] dark:bg-[var(--surface,#161920)] px-3 text-[var(--ink,#171715)] hover:border-[#171715]/[0.32] hover:bg-[var(--surface,#f6f5f0)] dark:hover:border-white/25 dark:hover:bg-[var(--panel,#1b1f28)]"
      />

      <a
        href={`/source/${slug}.tsx`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--hairline,rgba(23,23,21,0.12))] bg-[var(--paper,#fbfaf7)] dark:bg-[var(--surface,#161920)] px-3 font-mono text-[11.5px] text-[var(--ink-muted,#5c5b56)] transition-colors hover:border-[#171715]/[0.28] hover:text-[var(--cobalt,#243df5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt,#243df5)] dark:hover:border-white/25"
      >
        <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Raw TSX</span>
        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
      </a>

      <a
        href={`/r/${slug}.json`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--hairline,rgba(23,23,21,0.12))] bg-[var(--paper,#fbfaf7)] dark:bg-[var(--surface,#161920)] px-3 font-mono text-[11.5px] text-[var(--ink-muted,#5c5b56)] transition-colors hover:border-[#171715]/[0.28] hover:text-[var(--cobalt,#243df5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt,#243df5)] dark:hover:border-white/25"
      >
        <Package className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Registry JSON</span>
        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
      </a>

      <a
        href="/llms.txt"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--hairline,rgba(23,23,21,0.12))] bg-[var(--paper,#fbfaf7)] dark:bg-[var(--surface,#161920)] px-3 font-mono text-[11.5px] text-[var(--ink-muted,#5c5b56)] transition-colors hover:border-[#171715]/[0.28] hover:text-[var(--cobalt,#243df5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt,#243df5)] dark:hover:border-white/25"
      >
        <Sparkles
          className="h-3.5 w-3.5 text-[var(--cobalt,#243df5)]"
          aria-hidden="true"
        />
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
          className="inline-flex items-center rounded-[10px] border border-[var(--hairline,rgba(23,23,21,0.09))] bg-[var(--surface,#f4f3ee)] p-1"
        >
          <Tabs.Trigger
            value="cli"
            className="inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-[13px] font-medium text-[var(--ink-muted,#5c5b56)] transition-colors data-[state=active]:bg-[var(--paper,#fbfaf7)] dark:data-[state=active]:bg-[var(--panel,#1b1f28)] data-[state=active]:text-[var(--ink,#171715)] data-[state=active]:shadow-[0_1px_2px_rgba(23,23,21,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt,#243df5)] dark:data-[state=active]:shadow-none"
          >
            <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>CLI</span>
          </Tabs.Trigger>
          <Tabs.Trigger
            value="manual"
            className="inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-[13px] font-medium text-[var(--ink-muted,#5c5b56)] transition-colors data-[state=active]:bg-[var(--paper,#fbfaf7)] dark:data-[state=active]:bg-[var(--panel,#1b1f28)] data-[state=active]:text-[var(--ink,#171715)] data-[state=active]:shadow-[0_1px_2px_rgba(23,23,21,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt,#243df5)] dark:data-[state=active]:shadow-none"
          >
            <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Manual</span>
          </Tabs.Trigger>
        </Tabs.List>

        {/* Package manager selector */}
        <fieldset
          aria-label="Package manager"
          className="inline-flex items-center gap-0.5 rounded-[9px] border border-[var(--hairline,rgba(23,23,21,0.08))] bg-[var(--paper,#fbfaf7)] dark:bg-[var(--surface,#161920)] p-0.5"
        >
          {PM_LIST.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={pm === item}
              onClick={() => setPm(item)}
              className={cn(
                "rounded-[7px] px-2.5 py-1 font-mono text-[11.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cobalt,#243df5)]",
                pm === item
                  ? "bg-[var(--ink,#171715)] text-[var(--paper,#fbfaf7)]"
                  : "text-[var(--ink-muted,#5c5b56)] hover:text-[var(--ink,#171715)]",
              )}
            >
              {item}
            </button>
          ))}
        </fieldset>
      </div>

      <Tabs.Content value="cli" className="mt-3.5 focus:outline-none">
        <div className="flex items-center justify-between gap-3 rounded-[12px] border border-[var(--hairline,rgba(23,23,21,0.09))] bg-[var(--surface,#f6f5f0)] px-4 py-3">
          <pre className="kleos-scroll overflow-x-auto font-mono text-[12.75px] text-[var(--ink,#171715)]">
            <code>{cliCommand}</code>
          </pre>
          <CopyButton
            text={cliCommand}
            label="Copy"
            copiedLabel="Copied"
            className="dark:bg-white/[0.08] dark:text-[var(--ink)] dark:hover:bg-white/[0.14]"
          />
        </div>
        <p className="mt-2.5 text-[13px] text-[var(--ink-muted,#5c5b56)]">
          Adds{" "}
          <code className="rounded bg-[#171715]/[0.05] px-1.5 py-0.5 font-mono text-[12px] text-[var(--ink,#171715)] dark:bg-white/[0.08]">
            components/kleos/{slug}.tsx
          </code>{" "}
          and installs required dependencies directly from the shadcn-compatible
          registry item.
        </p>
      </Tabs.Content>

      <Tabs.Content value="manual" className="mt-3.5 space-y-4 focus:outline-none">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[13px] font-medium text-[var(--ink,#171715)]">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--ink,#171715)] font-mono text-[10.5px] text-[var(--paper,#fbfaf7)]">
              1
            </span>
            <span>Install dependencies</span>
          </div>

          {depCommand ? (
            <div className="flex items-center justify-between gap-3 rounded-[12px] border border-[var(--hairline,rgba(23,23,21,0.09))] bg-[var(--surface,#f6f5f0)] px-4 py-3">
              <pre className="kleos-scroll overflow-x-auto font-mono text-[12.75px] text-[var(--ink,#171715)]">
                <code>{depCommand}</code>
              </pre>
              <CopyButton
                text={depCommand}
                label="Copy"
                copiedLabel="Copied"
                className="dark:bg-white/[0.08] dark:text-[var(--ink)] dark:hover:bg-white/[0.14]"
              />
            </div>
          ) : (
            <div className="rounded-[12px] border border-[var(--hairline,rgba(23,23,21,0.08))] bg-[var(--surface,#f6f5f0)] px-4 py-3 text-[13px] text-[var(--ink-muted,#5c5b56)]">
              No external packages required beyond React and Tailwind CSS.
            </div>
          )}
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--ink,#171715)]">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--ink,#171715)] font-mono text-[10.5px] text-[var(--paper,#fbfaf7)]">
                2
              </span>
              <span>
                Copy{" "}
                <code className="font-mono text-[12.5px] text-[var(--cobalt,#243df5)]">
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
                className="border-[var(--hairline,rgba(23,23,21,0.14))] bg-[var(--paper,#fbfaf7)] dark:bg-[var(--surface,#161920)] text-[var(--ink,#171715)] hover:bg-[var(--surface,#f6f5f0)] dark:hover:border-white/25 dark:hover:bg-[var(--panel,#1b1f28)]"
              />
            )}
          </div>
          <p className="text-[13px] text-[var(--ink-muted,#5c5b56)]">
            Paste the standalone component source from the{" "}
            <a
              href="#source"
              className="font-medium text-[var(--ink,#171715)] underline decoration-current/30 underline-offset-4 transition-colors hover:text-[var(--cobalt,#243df5)] hover:decoration-[var(--cobalt,#243df5)]"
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
