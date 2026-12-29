/** Whether light or dark words can be read on a colour someone else chose, such as a campaign's. */
function channelLuminance(value: number) {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function parseHex(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, "");
  const full = clean.length === 3 ? clean.replace(/./g, (c) => c + c) : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

/** 0 is black and 1 is white. Null when the colour cannot be read. */
export function relativeLuminance(color: string): number | null {
  const rgb = parseHex(color);
  if (!rgb) return null;
  const [r, g, b] = rgb.map(channelLuminance);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function inkFor(background: string | null | undefined): "light" | "dark" {
  const luminance = background ? relativeLuminance(background) : null;
  if (luminance === null) return "dark";
  // Below the midpoint, because white on a mid tone reads worse than black on it.
  return luminance < 0.45 ? "light" : "dark";
}
