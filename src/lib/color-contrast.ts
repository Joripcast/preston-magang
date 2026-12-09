import { HEX_COLOR_REGEX } from "./validators/tasks";

export function isValidHex(hex: string): boolean {
  return HEX_COLOR_REGEX.test(hex);
}

function srgbToLinear(channel8Bit: number): number {
  const s = channel8Bit / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function getRelativeLuminance(hex: string): number {
  if (!isValidHex(hex)) return 0.5;
  const clean = hex.slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);

  return (
    0.2126 * srgbToLinear(r) +
    0.7152 * srgbToLinear(g) +
    0.0722 * srgbToLinear(b)
  );
}

/**
 * Returns WCAG-accessible foreground color (#0F172A or #F8FAFC)
 * for any valid #RRGGBB background hex color.
 */
export function getContrastTextColor(hex: string): "#0F172A" | "#F8FAFC" {
  const lum = getRelativeLuminance(hex);
  const contrastWithDark = (lum + 0.05) / (0.014 + 0.05); // #0F172A lum ~ 0.014
  const contrastWithLight = (0.96 + 0.05) / (lum + 0.05); // #F8FAFC lum ~ 0.96
  return contrastWithDark >= contrastWithLight ? "#0F172A" : "#F8FAFC";
}
