import type { CSSProperties } from "react";

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/**
 * Makes a form creator's color the primary color of every UI Kit part inside
 * the element. Returns nothing while the color is still being typed.
 */
export function brandColor(color?: string): CSSProperties | undefined {
  if (!color || !HEX.test(color)) return undefined;
  return {
    "--ui-primary": color,
    "--ui-primary-deep": color,
    "--ui-primary-content": isLight(color) ? "#111111" : "#ffffff",
    // The same color, moved far enough from the background to be read as text.
    "--ui-primary-text": `light-dark(oklch(from ${color} min(l, 0.5) c h), oklch(from ${color} max(l, 0.78) c h))`,
  } as CSSProperties;
}

function isLight(hex: string): boolean {
  const full = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, "$&$&") : hex;
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(full.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4;
}
