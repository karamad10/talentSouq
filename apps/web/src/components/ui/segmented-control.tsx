"use client";

import { cn } from "@/lib/cn";

type SegmentedControlProps<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
};

export function SegmentedControl<T extends string>({ options, value, onChange, className }: SegmentedControlProps<T>) {
  return (
    // Refresh: underlined text tabs on a hairline instead of a filled track.
    <div className={cn("inline-grid grid-flow-col gap-6 border-b border-ts-line-soft", className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            "-mb-px min-h-10 border-b-2 px-1 text-[15px] transition-colors",
            option.value === value ? "border-ts-primary font-semibold text-ts-ink" : "border-transparent text-ts-muted hover:text-ts-ink"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
