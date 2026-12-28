import * as React from "react";
import { cn } from "@/lib/utils";

type Size = "xs" | "sm" | "md" | "lg";

export function Input({
  className,
  size = "md",
  ...props
}: Omit<React.ComponentProps<"input">, "size"> & { size?: Size }) {
  return <input className={cn("input", size, className)} {...props} />;
}

export function Textarea({
  className,
  size = "md",
  ...props
}: React.ComponentProps<"textarea"> & { size?: Size }) {
  return <textarea className={cn("input", size, className)} {...props} />;
}

/** An input with a search icon in front. */
export function SearchInput({
  className,
  icon,
  ...props
}: React.ComponentProps<typeof Input> & { icon: React.ReactNode }) {
  return (
    <span className={cn("relative block", className)}>
      <span className="pointer-events-none absolute inset-y-0 left-3 z-1 grid place-items-center text-muted [&>svg]:size-4">
        {icon}
      </span>
      <Input type="search" className="pl-9!" {...props} />
    </span>
  );
}
