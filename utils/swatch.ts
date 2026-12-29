/** Product colour names and the colour each is shown as, from the website's libs/color.ts. */
const NAMED: Record<string, string> = {
  black: "#0a0a0a",
  white: "#f8f8f6",
  natural: "#e8dcc8",
  charcoal: "#36373a",
  tan: "#c9986b",
  brown: "#6b4423",
  beige: "#e3d5b8",
  cream: "#f2ead9",
  ivory: "#f4f0e6",
  gold: "#c9a227",
  silver: "#c7c9cc",
  gray: "#8a8d91",
  grey: "#8a8d91",
  navy: "#1c2951",
  blue: "#2563eb",
  "sky blue": "#7dd3fc",
  teal: "#0d9488",
  green: "#16a34a",
  olive: "#5f6b3a",
  red: "#dc2626",
  maroon: "#7f1d2e",
  rust: "#a3462a",
  terracotta: "#c1673f",
  orange: "#ea580c",
  yellow: "#eab308",
  pink: "#ec4899",
  purple: "#9333ea",
  indigo: "#3730a3",
  lavender: "#c4b5fd",
};

/** Null for a name nobody has a colour for ("Ankara mix"): the name is shown instead of a guess. */
export const swatchColor = (name: string): string | null => NAMED[name.trim().toLowerCase()] ?? null;

/** Whether a tick on this swatch needs to be dark. */
export function isPale(hex: string): boolean {
  const value = parseInt(hex.slice(1), 16);
  return 0.299 * (value >> 16) + 0.587 * ((value >> 8) & 255) + 0.114 * (value & 255) > 160;
}
