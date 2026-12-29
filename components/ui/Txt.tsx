import Fonts from "@/constants/Fonts";
import type { ThemeColors, ThemeTokens } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { Text, type TextProps, type TextStyle } from "react-native";

/** The app's text sizes. */
export const type = {
  /** Splash, onboarding and one-line moments such as "Order placed". */
  hero: { fontFamily: Fonts.extrabold, fontSize: 40, lineHeight: 44, letterSpacing: -1.8 },
  /** The one number a page is about, such as a balance. */
  display: { fontFamily: Fonts.extrabold, fontSize: 38, lineHeight: 44, letterSpacing: -1.5 },
  /** A page's own name. */
  title: { fontFamily: Fonts.extrabold, fontSize: 30, lineHeight: 36, letterSpacing: -1.1 },
  /** A section of a page. */
  heading: { fontFamily: Fonts.bold, fontSize: 21, lineHeight: 27, letterSpacing: -0.6 },
  /** Sheets, cards and screen headers. */
  subheading: { fontFamily: Fonts.bold, fontSize: 16.5, lineHeight: 22, letterSpacing: -0.3 },
  body: { fontFamily: Fonts.regular, fontSize: 15, lineHeight: 23 },
  label: { fontFamily: Fonts.semibold, fontSize: 14, lineHeight: 20, letterSpacing: -0.1 },
  small: { fontFamily: Fonts.medium, fontSize: 13, lineHeight: 19 },
  caption: { fontFamily: Fonts.medium, fontSize: 12, lineHeight: 16 },
} satisfies Record<string, TextStyle>;

export type TextVariant = keyof typeof type;
export type TextWeight = "regular" | "medium" | "semibold" | "bold" | "extrabold";

/** Every token, and the inks for words over a photo or a dark panel. */
export type TextColor = keyof ThemeTokens | Extract<keyof ThemeColors, "onImage" | "onImageMuted" | "onPanel" | "onPanelMuted">;

export type TxtProps = TextProps & {
  variant?: TextVariant;
  weight?: TextWeight;
  /** A token name, such as "muted" or "danger". */
  color?: TextColor;
  align?: TextStyle["textAlign"];
  /** Digits of one width, for anything that counts or lines up. */
  tabular?: boolean;
};

export function Txt({ variant = "body", weight, color = "foreground", align, tabular, style, ...rest }: TxtProps) {
  const { colors } = useTheme();
  const heading = variant === "hero" || variant === "title" || variant === "heading";
  return (
    <Text
      accessibilityRole={heading ? "header" : undefined}
      {...rest}
      style={[
        type[variant],
        { color: colors[color] },
        weight ? { fontFamily: Fonts[weight] } : null,
        align ? { textAlign: align } : null,
        tabular ? { fontVariant: ["tabular-nums"] } : null,
        style,
      ]}
    />
  );
}
