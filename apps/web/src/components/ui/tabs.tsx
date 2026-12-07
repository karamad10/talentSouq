import type { Route } from "next";
import Link from "next/link";
import { cn } from "@/lib/cn";

export type TabItem = { label: string; href: Route; count?: number; current: boolean };

export function Tabs({ items, ariaLabel, className }: { items: TabItem[]; ariaLabel: string; className?: string }) {
  return (
    // Refresh: underlined text tabs on a hairline, as in the app.
    <nav aria-label={ariaLabel} className={cn("flex flex-wrap items-center gap-6 border-b border-ts-line-soft", className)}>
      {items.map((item) => (
        <Link
          key={item.label}
          href={item.href}
          aria-current={item.current ? "page" : undefined}
          className={cn(
            "-mb-px inline-flex h-11 items-center gap-2 border-b-2 text-[15px] transition-colors",
            item.current ? "border-ts-primary font-semibold text-ts-ink" : "border-transparent text-ts-muted hover:text-ts-ink"
          )}
        >
          {item.label}
          {typeof item.count === "number" ? (
            <span
              className={cn(
                "inline-flex h-5.5 min-w-5.5 items-center justify-center rounded-full px-1.5 text-xs font-bold",
                item.current ? "bg-ts-primary text-ts-on-primary" : "bg-ts-slate-tint text-ts-muted"
              )}
            >
              {item.count}
            </span>
          ) : null}
        </Link>
      ))}
    </nav>
  );
}
