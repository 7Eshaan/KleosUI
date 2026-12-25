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
    <div className="flex items-center justify-between gap-3 rounded-[12px] border border-[#171715]/[0.09] bg-[#f6f5f0] px-4 py-3">
      <pre className="min-w-0 flex-1 whitespace-pre-wrap [overflow-wrap:anywhere] font-mono text-[12.75px] text-[#171715]">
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
    <div className="overflow-hidden rounded-[14px] border border-[#171715]/[0.09] bg-[#f6f5f0]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#171715]/[0.07] bg-[#f2f1eb]/80 px-4 py-2.5">
        <div className="flex items-center gap-2 text-[12.5px] font-medium text-[#171715]">
          <Sparkles className="h-3.5 w-3.5 text-[#243df5]" aria-hidden="true" />
          <span>Agent installation prompt</span>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/llms.txt"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-7 items-center gap-1 rounded-[7px] px-2 font-mono text-[11.5px] text-[#5c5b56] transition-colors hover:bg-[#171715]/[0.06] hover:text-[#243df5]"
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

      <pre className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere] p-4 font-mono text-[12.25px] leading-[1.68] text-[#2a2926]">
        <code>{prompt}</code>
      </pre>
    </div>
  );
}
