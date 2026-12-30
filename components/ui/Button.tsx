import { haptic } from "@/components/ui/haptics";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Press } from "@/components/ui/Press";
import { Txt } from "@/components/ui/Txt";
import type { ThemeTokens } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

export type ButtonVariant = "primary" | "accent" | "outline" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export type ButtonProps = {
  label: string;
  onPress?: () => void;
  /**
   * `accent` is the step that moves a purchase or a form forward, once per screen.
   * `primary` is any other main action, `outline` its alternative, `ghost` a quiet one.
   */
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  /** Takes the full width. */
  full?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

const LOOK: Record<ButtonVariant, { fill?: keyof ThemeTokens; ink: keyof ThemeTokens; line?: keyof ThemeTokens }> = {
  primary: { fill: "foreground", ink: "background" },
  accent: { fill: "accent", ink: "accentForeground" },
  outline: { fill: "surfaceMuted", ink: "foreground" },
  ghost: { ink: "foreground" },
  danger: { fill: "dangerSoft", ink: "danger" },
};

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  icon,
  loading = false,
  disabled = false,
  full = false,
  accessibilityLabel,
  accessibilityHint,
  style,
}: ButtonProps) {
  const { colors } = useTheme();
  const look = LOOK[variant];
  const ink = colors[look.ink];

  return (
    <Press
      onPress={() => {
        haptic.press();
        onPress?.();
      }}
      disabled={disabled || loading}
      sink={full ? 0.975 : 0.95}
      hitSlop={size === "sm" ? 4 : undefined}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={[
        styles.base,
        styles[size],
        {
          backgroundColor: look.fill ? colors[look.fill] : "transparent",
          borderColor: look.line ? colors[look.line] : "transparent",
        },
        full ? styles.full : null,
        style,
      ]}
    >
      {/* The label keeps its place while loading, so the button does not change width. */}
      <View style={[styles.face, loading ? styles.hidden : null]}>
        {icon ? <Icon name={icon} size={size === "sm" ? 16 : 18} color={ink} /> : null}
        <Txt
          variant="label"
          weight="bold"
          color={look.ink}
          align="center"
          maxFontSizeMultiplier={1.5}
          style={[styles.label, size === "lg" ? styles.large : null]}
        >
          {label}
        </Txt>
      </View>
      {loading ? (
        <View style={styles.spinner}>
          <ActivityIndicator size="small" color={ink} />
        </View>
      ) : null}
    </Press>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: "center", justifyContent: "center", borderRadius: 12, borderCurve: "continuous", borderWidth: 0 },
  sm: { minHeight: 36, paddingHorizontal: 14, paddingVertical: 5, borderRadius: 10 },
  md: { minHeight: 46, paddingHorizontal: 20, paddingVertical: 8 },
  lg: { minHeight: 52, paddingHorizontal: 24, paddingVertical: 10, borderRadius: 14 },
  full: { alignSelf: "stretch" },
  face: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, maxWidth: "100%" },
  label: { flexShrink: 1 },
  large: { fontSize: 15.5, letterSpacing: -0.3 },
  hidden: { opacity: 0 },
  spinner: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
});
