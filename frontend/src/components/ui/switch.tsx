import * as React from "react";
import { cn } from "@/lib/utils";

interface SwitchProps
  extends Omit<React.ComponentProps<"input">, "size" | "onChange" | "type"> {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  size?: "sm" | "md";
}

export function Switch({
  onCheckedChange,
  size = "md",
  className,
  ...props
}: SwitchProps) {
  return (
    <input
      type="checkbox"
      role="switch"
      className={cn("toggle", size, className)}
      onChange={(e) => onCheckedChange(e.target.checked)}
      {...props}
    />
  );
}
