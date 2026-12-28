import * as React from "react";
import { cn } from "@/lib/utils";

interface FieldProps {
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/** A label with its control, and a hint or an error under it. */
export function Field({ label, hint, error, className, children }: FieldProps) {
  return (
    <label className={cn("field", className)}>
      <span>{label}</span>
      {children}
      {error ? (
        <small className="text-danger-text!" role="alert">
          {error}
        </small>
      ) : (
        hint && <small>{hint}</small>
      )}
    </label>
  );
}
