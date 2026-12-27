"use client";

import { ArrowUpRight, Sparkles } from "lucide-react";
import { useSyncExternalStore } from "react";
import { buildAgentPrompt } from "@/lib/catalog";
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

export function DocsCliQuickstart() {
  const origin = useResolvedOrigin();
  const cmd = `npx shadcn@latest add ${origin}/r/liquid-toggle.json`;

  return (
    <div className="flex items-center justify-between gap-3 rounded-[12px] border border-ink/[0.09] bg-surface px-4 py-3">
      <pre className="min-w-0 flex-1 whitespace-pre-wrap [overflow-wrap:anywhere] font-mono text-[12.75px] text-ink">
        <code>{cmd}</code>
      </pre>
      <CopyButton
        text={cmd}
        label="Copy"
        copiedLabel="Copied"
        className="shrink-0"
      />
    </div>
  );
}

export function DocsAgentPromptCard() {
  const origin = useResolvedOrigin();
  const prompt = buildAgentPrompt({ origin });

  return (
    <div className="overflow-hidden rounded-[14px] border border-ink/[0.09] bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/[0.07] bg-panel/80 px-4 py-2.5">
        <div className="flex items-center gap-2 text-[12.5px] font-medium text-ink">
          <Sparkles className="h-3.5 w-3.5 text-cobalt" aria-hidden="true" />
          <span>Agent installation prompt</span>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/llms.txt"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-7 items-center gap-1 rounded-[7px] px-2 font-mono text-[11.5px] text-ink-muted transition-colors hover:bg-ink/[0.06] hover:text-cobalt"
          >
            <span>/llms.txt</span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </a>
          <CopyButton
            text={prompt}
            label="Copy prompt"
            copiedLabel="Prompt copied"
            variant="cobalt"
          />
        </div>
      </div>

      <pre className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere] p-4 font-mono text-[12.25px] leading-[1.68] text-ink/90">
        <code>{prompt}</code>
      </pre>
    </div>
  );
}
