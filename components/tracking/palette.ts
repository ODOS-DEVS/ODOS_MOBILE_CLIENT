import type { ThemeColors } from "@/constants/theme";

/** Map colours the shared tokens don't have, the same as on the website's street map. */
const WATER = { light: "#bcd6df", dark: "#14262d" };
const EDGE = { light: "#dcd6c7", dark: "#12110e" };

export function mapPalette(colors: ThemeColors, isDark: boolean) {
  const theme = isDark ? "dark" : "light";
  return {
    land: colors.surfaceMuted,
    water: WATER[theme],
    road: isDark ? colors.line : colors.surface,
    roadEdge: EDGE[theme],
    route: colors.accent,
    routeEdge: isDark ? colors.background : colors.surface,
  };
}

export type MapPalette = ReturnType<typeof mapPalette>;
