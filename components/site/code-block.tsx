import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { CopyButton } from "./copy-button";

interface CodeBlockProps {
  code: string;
  highlightedHtml?: string;
  filename?: string;
  rawHref?: string;
  maxHeightClass?: string;
  className?: string;
}

export function CodeBlock({
  code,
  highlightedHtml,
  filename,
  rawHref,
  maxHeightClass,
  className,
}: CodeBlockProps) {
  const lineCount = code.trimEnd().split("\n").length;

  return (
    <div
      className={cn(
        "overflow-hidden rounded-[14px] border border-[#171715]/[0.09] bg-[#f6f5f0]",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b border-[#171715]/[0.07] bg-[#f2f1eb]/80 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          {filename && (
            <span className="truncate font-mono text-[12px] text-[#3a3935]">
              {filename}
            </span>
          )}
          <span className="shrink-0 font-mono text-[11px] text-[#63625d]">
            {lineCount} {lineCount === 1 ? "line" : "lines"}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {rawHref && (
            <a
              href={rawHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-7 items-center gap-1 rounded-[8px] px-2 font-mono text-[11.5px] text-[#5c5b56] transition-colors hover:bg-[#171715]/[0.06] hover:text-[#243df5]"
            >
              <span>Raw</span>
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </a>
          )}
          <CopyButton text={code} label="Copy" copiedLabel="Copied" />
        </div>
      </div>

      <div
        className={cn(
          "kleos-scroll overflow-auto",
          maxHeightClass ?? "max-h-[540px]",
        )}
      >
        {highlightedHtml ? (
          <div
            className="kleos-shiki"
            dangerouslySetInnerHTML={{ __html: highlightedHtml }}
          />
        ) : (
          <pre className="p-5 font-mono text-[12.75px] leading-[1.68] text-[#171715]">
            <code>{code}</code>
          </pre>
        )}
      </div>
    </div>
  );
}
