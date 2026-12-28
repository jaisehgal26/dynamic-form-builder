import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: React.ReactNode;
  outlined?: boolean;
  /** Use h1 when this is the whole page. */
  heading?: "h1" | "h2";
  className?: string;
  /** A button or a link. */
  children?: React.ReactNode;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  outlined,
  heading: Heading = "h2",
  className,
  children,
}: EmptyStateProps) {
  return (
    <div className={cn("empty", outlined && "outlined", className)}>
      {Icon && <Icon aria-hidden />}
      <Heading className="empty-title">{title}</Heading>
      {description && <p className="text-sm">{description}</p>}
      {children}
    </div>
  );
}
