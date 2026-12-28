import * as React from "react";
import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} aria-hidden />;
}

export function Spinner({ size = "xs" }: { size?: "xs" | "sm" | "md" }) {
  return (
    <span
      className={cn("loading text-muted", size)}
      role="status"
      aria-label="Loading"
    />
  );
}

/** Fills a panel while it loads, or says why it could not. */
export function PanelMessage({ error }: { error?: string | null }) {
  return (
    <div className="grid place-items-center py-24 text-sm text-muted">
      {error ?? <Spinner size="md" />}
    </div>
  );
}
