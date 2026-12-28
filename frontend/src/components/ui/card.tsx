import * as React from "react";
import { cn } from "@/lib/utils";

interface CardProps extends Omit<React.ComponentProps<"section">, "title"> {
  title?: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  /** Sits to the right of the title. */
  action?: React.ReactNode;
}

export function Card({
  title,
  description,
  icon,
  action,
  className,
  children,
  ...props
}: CardProps) {
  return (
    <section className={cn("card", className)} {...props}>
      {title && (
        <div className="flex items-start gap-3">
          {icon && <span className="avatar square primary">{icon}</span>}
          <div className="min-w-0 flex-1">
            <h3 className="card-title">{title}</h3>
            {description && (
              <p className="mt-0.5 text-sm text-muted">{description}</p>
            )}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
