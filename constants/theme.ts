import tokens from "@/constants/tokens.json";

/** The colours live in tokens.json. tailwind.config.js reads the same file. */
export type ThemeTokens = { [K in keyof typeof tokens.light]: string };

/** Mixes two hex colours. `amount` is how much of `top` shows. */
function mix(top: string, base: string, amount: number) {
  const channel = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16);
  return `#${[1, 3, 5]
    .map((at) => Math.round(channel(top, at) * amount + channel(base, at) * (1 - amount)))
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("")}`;
}

/** For content that sits on a photo, which is the same in both themes. */
const onPhotos = {
  onImage: "#ffffff",
  onImageMuted: "rgba(255,255,255,0.78)",
  /** Darkens a photo so words on it can be read. */
  scrim: "rgba(23,20,31,0.56)",
  /** A surface that stays dark whatever the theme is. */
  alwaysDark: tokens.light.foreground,
};

function createTheme(t: ThemeTokens, isDark: boolean) {
  return {
    ...t,
    ...onPhotos,
    shadow: isDark ? "#000000" : t.foreground,
    backdrop: isDark ? "rgba(0,0,0,0.62)" : "rgba(23,20,31,0.45)",

    // Older names, still used by many screens. New work uses the names in tokens.json.
    screen: t.background,
    card: t.surface,
    cardBorder: t.line,
    cardElevated: t.surfaceMuted,
    surfaceSubtle: t.surfaceMuted,
    text: t.foreground,
    textBody: t.foreground,
    textSecondary: t.muted,
    textMuted: t.muted,
    placeholder: t.muted,
    iconMuted: t.muted,
    header: t.background,
    headerBorder: t.line,
    border: t.line,
    borderStrong: t.line,
    segmentBg: t.surfaceMuted,
    segmentActive: t.surface,
    pill: t.surfaceMuted,
    pillText: t.foreground,
    inputBg: t.surface,
    inputBorder: t.line,
    tabBar: t.surface,
    tabBarBorder: t.line,
    tabFocused: t.surfaceMuted,
    bottomBar: t.surface,
    bottomBarBorder: t.line,
    overlayControl: t.surface,
    imagePlaceholder: t.surfaceMuted,
    editAvatarBorder: t.surface,
    skeleton: t.surfaceMuted,
    skeletonHighlight: "rgba(255,255,255,0)",

    // Ink buttons, chosen chips and links: ink on paper, paper on ink.
    primary: t.foreground,
    onPrimary: t.background,
    link: t.foreground,
    inverseSurface: t.foreground,
    onInverseSurface: t.background,
    inverseText: onPhotos.onImage,
    mutedOnInverse: mix(t.background, t.foreground, 0.68),

    // A dark panel that holds light words in both themes, such as a balance.
    panel: isDark ? t.surfaceMuted : t.foreground,
    onPanel: isDark ? t.foreground : t.background,
    onPanelMuted: isDark ? t.muted : mix(t.background, t.foreground, 0.68),
    panelRaised: "rgba(255,255,255,0.1)",

    dangerText: t.danger,
    successText: t.success,
    successBorder: mix(t.success, t.successSoft, 0.28),
    warningText: t.warning,
    warningBorder: mix(t.warning, t.warningSoft, 0.28),
    // Information is ink on the quiet surface.
    infoSoft: t.surfaceMuted,
    infoBorder: t.line,
    infoText: t.foreground,
    ratingSoft: t.warningSoft,
    ratingBorder: mix(t.warning, t.warningSoft, 0.28),
    ratingText: t.warning,
  };
}

export type ThemeColors = ReturnType<typeof createTheme>;

export const lightTheme: ThemeColors = createTheme(tokens.light, false);
export const darkTheme: ThemeColors = createTheme(tokens.dark, true);

/** Corners: small controls, buttons and fields, cards and photos, large panels, sheets, pills. */
export const radius = { sm: 10, md: 16, lg: 22, xl: 28, sheet: 32, full: 999 } as const;

/** Steps of 4, for gaps and padding. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, section: 32 } as const;

/** The smallest comfortable touch target. */
export const TOUCH = 48;

export const THEME_STORAGE_KEY = "odos_dark_mode";
export const THEME_PREFERENCE_KEY = "odos_theme_preference";

/**
 * Market cloth: flat, bright fills for things that have a colour of their own, such as a
 * category, a guide or an offer. The same in both themes, each with an ink that reads on it.
 */
export const cloth = {
  dot: { fill: "#ff6a2b", ink: "#17141f", soft: "#ffb491" },
  maize: { fill: "#ffd24d", ink: "#17141f", soft: "#ffe9a6" },
  leaf: { fill: "#0c6b4a", ink: "#ffffff", soft: "#3f9c7a" },
  indigo: { fill: "#3a32c4", ink: "#ffffff", soft: "#6f69e6" },
  rose: { fill: "#ffb8c9", ink: "#17141f", soft: "#ffd9e2" },
  sky: { fill: "#b9dcff", ink: "#17141f", soft: "#dceeff" },
  night: { fill: "#17141f", ink: "#ffffff", soft: "#3a3547" },
} as const;

export type ClothName = keyof typeof cloth;
const WHEEL: ClothName[] = ["maize", "rose", "sky", "dot", "leaf", "indigo"];

/** The same name always gets the same cloth. With `index`, neighbours never match. */
export function clothFor(name: string, index?: number) {
  if (index !== undefined) return cloth[WHEEL[index % WHEEL.length]];
  let hash = 0;
  for (const letter of name) hash = (hash * 31 + letter.charCodeAt(0)) | 0;
  return cloth[WHEEL[Math.abs(hash) % WHEEL.length]];
}
