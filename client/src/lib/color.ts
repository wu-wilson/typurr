/** An sRGB color as three 0 to 255 channels. */
type Rgb = [number, number, number];

/**
 * Reads a `#RRGGBB` color.
 * @param hex - The color
 * @returns Its channels
 */
function parse(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/**
 * Writes channels as `#RRGGBB`.
 * @param rgb - The channels, rounded to whole numbers
 * @returns The color
 */
function format(rgb: Rgb): string {
  return `#${rgb.map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

/**
 * Lays one color over another at a strength, as `color-mix` does in sRGB.
 * @param top - The color laid over
 * @param under - The color under it
 * @param amount - How much of `top` shows, 0 to 1
 * @returns The mix
 */
export function mix(top: string, under: string, amount: number): string {
  const a = parse(top);
  const b = parse(under);
  const blend = (index: number): number => a[index] * amount + b[index] * (1 - amount);
  return format([blend(0), blend(1), blend(2)]);
}

/**
 * A color's relative luminance, as WCAG defines it.
 * @param hex - The color
 * @returns 0 for black to 1 for white
 */
export function luminance(hex: string): number {
  const [r, g, b] = parse(hex).map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * The WCAG contrast ratio between two colors.
 * @param a - One color
 * @param b - The other
 * @returns 1 to 21
 */
export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}
