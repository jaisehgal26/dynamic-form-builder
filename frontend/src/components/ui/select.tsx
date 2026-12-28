import * as React from "react";
import { cn } from "@/lib/utils";

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
}

interface SelectProps<T extends string>
  extends Omit<React.ComponentProps<"select">, "size" | "value" | "onChange"> {
  value: T | "";
  onValueChange: (value: T) => void;
  options: readonly SelectOption<T>[];
  /** Shown while nothing is chosen. */
  placeholder?: string;
  size?: "xs" | "sm" | "md" | "lg";
}

export function Select<T extends string>({
  value,
  onValueChange,
  options,
  placeholder,
  size = "md",
  className,
  ...props
}: SelectProps<T>) {
  return (
    <select
      className={cn("select", size, className)}
      value={value}
      onChange={(e) => onValueChange(e.target.value as T)}
      {...props}
    >
      {placeholder && (
        <option value="" disabled hidden>
          {placeholder}
        </option>
      )}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
