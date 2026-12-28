"use client";

import * as React from "react";

interface AutoGrowTextareaProps
  extends Omit<React.ComponentProps<"textarea">, "value" | "onChange"> {
  value: string;
  onChange: (value: string) => void;
  /** Lets Enter start a new line. */
  multiline?: boolean;
}

/** A textarea that is always as tall as its text. */
export function AutoGrowTextarea({
  value,
  onChange,
  multiline,
  ...props
}: AutoGrowTextareaProps) {
  const ref = React.useRef<HTMLTextAreaElement>(null);

  React.useLayoutEffect(() => {
    const el = ref.current;
    // Browsers that size it themselves do so before any script runs, so nothing moves.
    if (!el || CSS.supports("field-sizing", "content")) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      value={value}
      rows={1}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !multiline) e.preventDefault();
      }}
      {...props}
      style={{ fieldSizing: "content" } as React.CSSProperties}
    />
  );
}
