"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

interface CopyButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  ariaLabel?: string;
  variant?: "subtle" | "outline" | "primary";
  size?: "sm" | "md";
  className?: string;
}

export async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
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

export function CopyButton({
  text,
  label = "Copy",
  copiedLabel = "Copied",
  ariaLabel,
  variant = "subtle",
  size = "sm",
  className,
}: CopyButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  async function handleCopy() {
    if (timerRef.current) clearTimeout(timerRef.current);
    const ok = await copyTextSafely(text);
    if (!mountedRef.current) return;
    setStatus(ok ? "copied" : "error");
    timerRef.current = setTimeout(() => {
      if (mountedRef.current) setStatus("idle");
    }, 2000);
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={
        status === "copied"
          ? copiedLabel
          : status === "error"
            ? "Copy failed"
            : (ariaLabel ?? label)
      }
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-[8px] font-medium tracking-[-0.01em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-paper",
        size === "sm" ? "h-7 px-2.5 text-[12px]" : "h-9 px-3.5 text-[13px]",
        variant === "subtle" &&
          "bg-ink/[0.06] text-ink-muted hover:bg-ink/[0.1] hover:text-ink",
        variant === "outline" &&
          "border border-ink/[0.14] bg-paper text-ink hover:border-ink/[0.32] hover:bg-surface",
        variant === "primary" &&
          "bg-primary text-primary-foreground hover:bg-primary-hover",
        status === "copied" &&
          variant !== "primary" &&
          "border-ink/25 bg-ink/[0.08] text-ink dark:bg-ink/[0.14]",
        status === "error" &&
          variant !== "primary" &&
          "bg-ink/[0.1] text-ink dark:bg-ink/[0.16]",
        className,
      )}
    >
      {status === "copied" ? (
        <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>
        {status === "copied"
          ? copiedLabel
          : status === "error"
            ? "Copy failed"
            : label}
      </span>
    </button>
  );
}
