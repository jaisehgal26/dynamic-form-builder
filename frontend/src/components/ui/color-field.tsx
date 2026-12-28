"use client";

import * as React from "react";
import { Input } from "./input";

interface ColorFieldProps {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  /** Ready-made colors: name and hex. */
  colors: readonly (readonly [string, string])[];
}

/** Color dots to choose from, and the hex code for any other color. */
export function ColorField({
  label,
  value,
  onValueChange,
  colors,
}: ColorFieldProps) {
  const name = React.useId();
  const known = colors.some(([, hex]) => hex === value.toLowerCase());
  const dots = known ? colors : [...colors, ["Your own color", value] as const];

  return (
    <div className="grid content-start gap-2">
      <fieldset className="shades sm">
        <legend className="mb-2 text-sm font-medium">{label}</legend>
        {dots.map(([title, hex]) => (
          <label
            key={title}
            title={title}
            style={{ "--shade": hex } as React.CSSProperties}
          >
            <input
              type="radio"
              name={name}
              aria-label={title}
              checked={hex.toLowerCase() === value.toLowerCase()}
              onChange={() => onValueChange(hex)}
            />
          </label>
        ))}
      </fieldset>
      <Input
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        aria-label={`${label}, hex code`}
        spellCheck={false}
        className="max-w-36 font-mono"
      />
    </div>
  );
}
