import Fonts from "@/constants/Fonts";
import type { ThemeColors, ThemeTokens } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { Text, type TextProps, type TextStyle } from "react-native";

/** The app's text sizes. */
export const type = {
  /** Splash, onboarding and one-line moments such as "Order placed". */
  hero: { fontFamily: Fonts.extrabold, fontSize: 30, lineHeight: 36, letterSpacing: -1 },
  /** The one number a page is about, such as a balance. */
  display: { fontFamily: Fonts.extrabold, fontSize: 30, lineHeight: 36, letterSpacing: -1 },
  /** A page's own name. */
  title: { fontFamily: Fonts.extrabold, fontSize: 22, lineHeight: 28, letterSpacing: -0.6 },
  /** A section of a page. */
  heading: { fontFamily: Fonts.bold, fontSize: 17, lineHeight: 23, letterSpacing: -0.35 },
  /** Sheets, cards and screen headers. */
  subheading: { fontFamily: Fonts.bold, fontSize: 15.5, lineHeight: 21, letterSpacing: -0.2 },
  body: { fontFamily: Fonts.regular, fontSize: 14.5, lineHeight: 22 },
  label: { fontFamily: Fonts.semibold, fontSize: 13.5, lineHeight: 19, letterSpacing: -0.1 },
  small: { fontFamily: Fonts.medium, fontSize: 12.5, lineHeight: 18 },
  caption: { fontFamily: Fonts.medium, fontSize: 11.5, lineHeight: 15 },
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
