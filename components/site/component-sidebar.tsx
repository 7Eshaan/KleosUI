import Link from "next/link";
import {
  CATALOG,
  type ComponentFamily,
  type ComponentSlug,
} from "@/lib/catalog";
import { cn } from "@/lib/cn";

const FAMILIES_ORDER: ComponentFamily[] = [
  "Media",
  "Controls",
  "Text",
  "Feedback",
];

export function ComponentSidebar({ activeSlug }: { activeSlug: ComponentSlug }) {
  return (
    <aside
      aria-label="Component index"
      className="hidden lg:block lg:w-[224px] lg:shrink-0"
    >
      <div className="sticky top-[100px] max-h-[calc(100dvh-124px)] overflow-y-auto pr-4 kleos-scroll">
        <div className="space-y-6">
          {FAMILIES_ORDER.map((family) => {
            const items = CATALOG.filter((item) => item.family === family);
            return (
              <div key={family}>
                <h2 className="mb-2 px-2 font-mono text-[10.5px] uppercase tracking-[0.09em] text-[#63625d]">
                  {family}
                </h2>
                <ul className="space-y-0.5">
                  {items.map((item) => {
                    const isActive = item.slug === activeSlug;
                    return (
                      <li key={item.slug}>
                        <Link
                          href={`/components/${item.slug}`}
                          aria-current={isActive ? "page" : undefined}
                          className={cn(
                            "flex items-center justify-between rounded-[8px] px-2.5 py-1.5 text-[13.5px] tracking-[-0.01em] transition-colors",
                            isActive
                              ? "bg-[#243df5]/[0.08] font-medium text-[#243df5]"
                              : "text-[#575651] hover:bg-[#171715]/[0.04] hover:text-[#171715]",
                          )}
                        >
                          <span className="truncate">{item.name}</span>
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#243df5]"
                            />
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}

          <div className="border-t border-[#171715]/[0.08] pt-5">
            <h2 className="mb-2 px-2 font-mono text-[10.5px] uppercase tracking-[0.09em] text-[#63625d]">
              Resources
            </h2>
            <ul className="space-y-0.5 text-[13px]">
              <li>
                <Link
                  href="/docs"
                  className="block rounded-[8px] px-2.5 py-1.5 text-[#575651] transition-colors hover:bg-[#171715]/[0.04] hover:text-[#171715]"
                >
                  Documentation
                </Link>
              </li>
              <li>
                <a
                  href="/llms.txt"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-[8px] px-2.5 py-1.5 font-mono text-[12px] text-[#575651] transition-colors hover:bg-[#171715]/[0.04] hover:text-[#243df5]"
                >
                  /llms.txt ↗
                </a>
              </li>
              <li>
                <a
                  href="/registry.json"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-[8px] px-2.5 py-1.5 font-mono text-[12px] text-[#575651] transition-colors hover:bg-[#171715]/[0.04] hover:text-[#243df5]"
                >
                  /registry.json ↗
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </aside>
  );
}
