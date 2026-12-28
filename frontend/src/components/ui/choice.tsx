import * as React from "react";
import { cn } from "@/lib/utils";

interface ChoiceProps extends Omit<React.ComponentProps<"input">, "size"> {
  type: "radio" | "checkbox";
  children: React.ReactNode;
}

/** One answer to choose, as a full-width row. */
export function Choice({ type, children, className, ...props }: ChoiceProps) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-3 rounded-field px-3.5 py-3 text-sm ring-1 ring-line transition-colors ring-inset hover:bg-hover has-checked:bg-primary/6 has-checked:ring-primary-text/60",
        className,
      )}
    >
      <input type={type} className={type} {...props} />
      <span className="min-w-0 wrap-anywhere">{children}</span>
    </label>
  );
}
