import Fonts from "@/constants/Fonts";
import type { ThemeColors, ThemeTokens } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { Text, type TextProps, type TextStyle } from "react-native";

/** The website's text sizes. */
export const type = {
  /** The one number a page is about, such as a balance. */
  display: { fontFamily: Fonts.bold, fontSize: 36, lineHeight: 42, letterSpacing: -1 },
  /** A page's own name. */
  title: { fontFamily: Fonts.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.7 },
  /** A section of a page. */
  heading: { fontFamily: Fonts.semibold, fontSize: 20, lineHeight: 26, letterSpacing: -0.4 },
  /** Sheets, cards and screen headers. */
  subheading: { fontFamily: Fonts.semibold, fontSize: 16, lineHeight: 22, letterSpacing: -0.2 },
  body: { fontFamily: Fonts.regular, fontSize: 15, lineHeight: 23 },
  label: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 20 },
  small: { fontFamily: Fonts.regular, fontSize: 13, lineHeight: 19 },
  caption: { fontFamily: Fonts.regular, fontSize: 12, lineHeight: 16 },
} satisfies Record<string, TextStyle>;

export type TextVariant = keyof typeof type;
export type TextWeight = "regular" | "medium" | "semibold" | "bold";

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
  const heading = variant === "title" || variant === "heading";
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
