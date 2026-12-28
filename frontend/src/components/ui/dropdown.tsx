"use client";

import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const PLACES = {
  bottom: "",
  "bottom-end": "end",
  top: "top",
  left: "mx-3! [position-area:left_span-bottom]!",
  right: "mx-3! [position-area:right_span-top]!",
};

interface DropdownProps {
  /** What the button shows. */
  button: React.ReactNode;
  buttonClassName: string;
  /** Names the button when it only shows an icon. */
  label?: string;
  place?: keyof typeof PLACES;
  className?: string;
  children: React.ReactNode;
}

/** A menu that opens from a button. Escape and outside clicks close it, and so does choosing a MenuItem. */
export function Dropdown({
  button,
  buttonClassName,
  label,
  place = "bottom",
  className,
  children,
}: DropdownProps) {
  const id = React.useId();
  return (
    <>
      <button
        type="button"
        className={buttonClassName}
        popoverTarget={id}
        aria-label={label}
      >
        {button}
      </button>
      <ul
        id={id}
        popover="auto"
        className={cn("dropdown menu", PLACES[place], className)}
        onClick={(e) => {
          if ((e.target as Element).closest("[data-menu-item]")) {
            e.currentTarget.hidePopover();
          }
        }}
      >
        {children}
      </ul>
    </>
  );
}

export function MenuItem({
  icon: Icon,
  current,
  danger,
  onClick,
  children,
}: {
  icon?: LucideIcon | React.ComponentType<{ className?: string }>;
  current?: boolean;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <li>
      <button
        type="button"
        data-menu-item
        className={danger ? "danger" : undefined}
        aria-current={current || undefined}
        onClick={onClick}
      >
        {Icon && <Icon />}
        {children}
      </button>
    </li>
  );
}

export function MenuDivider() {
  return (
    <li>
      <hr />
    </li>
  );
}
