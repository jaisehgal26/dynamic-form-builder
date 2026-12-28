"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface TabsProps<T extends string> {
  value: T;
  onValueChange: (value: T) => void;
  tabs: readonly { value: T; label: React.ReactNode; disabled?: boolean }[];
  label: string;
  /** An underline instead of a pill. */
  line?: boolean;
  size?: "xs" | "sm" | "md";
  className?: string;
}

/** The row of tabs. Show the panel for `value` yourself. */
export function Tabs<T extends string>({
  value,
  onValueChange,
  tabs,
  label,
  line,
  size = "md",
  className,
}: TabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn("tabs", line && "line", size, className)}
    >
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          role="tab"
          className="tab"
          aria-selected={t.value === value}
          tabIndex={t.value === value ? 0 : -1}
          disabled={t.disabled}
          onClick={() => onValueChange(t.value)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
