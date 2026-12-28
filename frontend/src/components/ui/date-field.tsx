"use client";

import * as React from "react";
import { CalendarDays } from "lucide-react";
import { Input } from "./input";
import { cn } from "@/lib/utils";

interface DateInputProps
  extends Omit<React.ComponentProps<typeof Input>, "type" | "value" | "onChange"> {
  /** YYYY-MM-DD, or empty. */
  value: string;
  onValueChange: (value: string) => void;
}

/** A date to type, or to pick from the kit's calendar. */
export function DateInput({
  value,
  onValueChange,
  id,
  className,
  size = "md",
  ...props
}: DateInputProps) {
  const ownId = React.useId();
  const inputId = id ?? ownId;
  const panelId = `${inputId}-calendar`;
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <span className={cn("join w-full", className)}>
        <Input
          {...props}
          id={inputId}
          type="date"
          size={size}
          value={value}
          onChange={(e) => onValueChange(e.target.value)}
        />
        <button
          type="button"
          className={cn("btn icon", size)}
          popoverTarget={panelId}
          aria-label="Open calendar"
        >
          <CalendarDays />
        </button>
      </span>
      <div
        id={panelId}
        popover="auto"
        className="dropdown end rounded-card shadow-[0_0_0_1px_var(--ui-edge),0_16px_40px_-12px_#0005]"
        onToggle={(e) => setOpen(e.newState === "open")}
      >
        {/* The kit draws the month, writes the date into the input and closes the panel. */}
        {open && (
          <div
            className="calendar"
            data-calendar=""
            data-value={value || undefined}
            data-for={inputId}
          />
        )}
      </div>
    </>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

/** A date and a time in the reader's own time zone, kept as a timestamp. */
export function DateTimeInput({
  value,
  onValueChange,
  label,
}: {
  value: number;
  onValueChange: (value: number) => void;
  label: string;
}) {
  const d = new Date(value);
  const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;

  const update = (nextDate: string, nextTime: string) => {
    const next = new Date(`${nextDate}T${nextTime}`).getTime();
    if (!Number.isNaN(next)) onValueChange(next);
  };

  return (
    <div className="flex flex-wrap gap-2">
      <DateInput
        value={date}
        onValueChange={(v) => update(v, time)}
        aria-label={`${label}, date`}
        className="min-w-44 flex-1"
      />
      <Input
        type="time"
        value={time}
        onChange={(e) => update(date, e.target.value)}
        aria-label={`${label}, time`}
        className="w-32!"
      />
    </div>
  );
}
