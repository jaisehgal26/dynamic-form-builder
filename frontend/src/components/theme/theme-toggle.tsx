"use client";

import * as React from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { Dropdown, MenuItem } from "@/components/ui/dropdown";
import { useTheme, type Theme } from "./theme-provider";
import { cn } from "@/lib/utils";

const OPTIONS: { value: Theme; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

/** All three choices side by side. */
export function ThemeTabs({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const name = React.useId();
  return (
    <div
      className={cn("tabs sm", className)}
      role="radiogroup"
      aria-label="Theme"
    >
      {OPTIONS.map(({ value, label, icon: Icon }) => (
        <label key={value} className="tab">
          <input
            type="radio"
            name={name}
            checked={theme === value}
            onChange={() => setTheme(value)}
          />
          <Icon className="size-3.5" aria-hidden />
          {label}
        </label>
      ))}
    </div>
  );
}

/** One button with the choices in a menu. */
export function ThemeMenu() {
  const { theme, setTheme } = useTheme();
  return (
    <Dropdown
      label="Change theme"
      place="bottom-end"
      className="min-w-36!"
      buttonClassName={buttonClass({ variant: "ghost", icon: true })}
      button={
        /* CSS picks the icon, so it is right before React has loaded. */
        <>
          <Sun className="in-data-[mode=dark]:hidden" />
          <Moon className="hidden in-data-[mode=dark]:block" />
        </>
      }
    >
      {OPTIONS.map(({ value, label, icon }) => (
        <MenuItem
          key={value}
          icon={icon}
          current={theme === value}
          onClick={() => setTheme(value)}
        >
          {label}
        </MenuItem>
      ))}
    </Dropdown>
  );
}
