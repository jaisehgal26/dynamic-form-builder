import * as React from "react";
import { cn } from "@/lib/utils";

// The kit has a star and a heart. This is the third shape a form can ask for.
const THUMB = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M2 10h4v11H2zM8 21V10l4.5-8a2.6 2.6 0 0 1 2.4 3.3L14 9h5.8a2 2 0 0 1 2 2.4l-1.6 8a2 2 0 0 1-2 1.6z'/%3E%3C/svg%3E")`;

interface RatingProps {
  label: string;
  value: number;
  onValueChange: (value: number) => void;
  max?: number;
  shape?: "star" | "heart" | "thumb";
}

export function Rating({
  label,
  value,
  onValueChange,
  max = 5,
  shape = "star",
}: RatingProps) {
  const name = React.useId();
  return (
    <fieldset
      className={cn("rating lg flex-wrap", shape === "heart" && "heart")}
      aria-label={label}
      style={
        {
          "--u-tone": "var(--ui-primary)",
          ...(shape === "thumb" && { "--u-shape": THUMB }),
        } as React.CSSProperties
      }
    >
      {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
        <input
          key={n}
          type="radio"
          name={name}
          aria-label={`Rate ${n}`}
          checked={n === value}
          onChange={() => onValueChange(n)}
        />
      ))}
    </fieldset>
  );
}
