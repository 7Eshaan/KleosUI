import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-[1240px] flex-col items-start justify-center px-[clamp(20px,6vw,72px)] py-20">
      <p className="font-mono text-[12px] uppercase tracking-[0.1em] text-ink-muted">
        404 — Not Found
      </p>
      <h1 className="mt-3 text-[clamp(42px,7vw,72px)] font-[680] leading-[0.98] tracking-[-0.055em] text-ink">
        Page out of frame.
      </h1>
      <p className="mt-4 max-w-[44ch] text-[16px] leading-[1.6] text-ink-muted">
        The component or route you requested isn&apos;t in the catalog. Browse
        all components or jump into the documentation.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Link
          href="/"
          className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-primary px-5 text-[14px] font-medium text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to catalog</span>
        </Link>
        <Link
          href="/docs"
          className="inline-flex h-11 items-center rounded-[10px] border border-ink/[0.16] px-5 text-[14px] font-medium text-ink transition-colors hover:border-ink/[0.38] hover:bg-ink/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
        >
          Read docs
        </Link>
      </div>
    </section>
  );
}
