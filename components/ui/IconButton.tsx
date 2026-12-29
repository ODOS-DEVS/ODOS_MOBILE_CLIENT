import { CountBadge } from "@/components/ui/CountBadge";
import { haptic } from "@/components/ui/haptics";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Press } from "@/components/ui/Press";
import { TOUCH } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

export type IconButtonProps = {
  icon: IconName;
  /** Said by screen readers. Include the state: "Remove from wishlist". */
  label: string;
  onPress?: () => void;
  /** `plain` in headers, `soft` on a surface, `outline` beside buttons, `overlay` on photos. */
  variant?: "plain" | "soft" | "outline" | "overlay" | "accent";
  /** The circle you see. The touch area is never under 48. */
  size?: number;
  iconSize?: number;
  /** Fills the icon and turns it accent, for saved or liked. */
  selected?: boolean;
  count?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({
  icon,
  label,
  onPress,
  variant = "plain",
  size = 44,
  iconSize = 20,
  selected,
  count = 0,
  disabled,
  style,
}: IconButtonProps) {
  const { colors } = useTheme();
  const fill = {
    plain: "transparent",
    soft: colors.surfaceMuted,
    outline: colors.surface,
    overlay: colors.surface,
    accent: colors.accent,
  }[variant];
  const ink = selected ? colors.accent : variant === "accent" ? colors.accentForeground : colors.foreground;

  return (
    <Press
      onPress={() => {
        haptic.tap();
        onPress?.();
      }}
      disabled={disabled}
      sink={0.92}
      hitSlop={Math.max(0, Math.ceil((TOUCH - size) / 2))}
      accessibilityLabel={count > 0 ? `${label}, ${count}` : label}
      accessibilityState={{ disabled, selected }}
      style={[
        styles.base,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: fill },
        variant === "outline" ? { borderWidth: 1, borderColor: colors.line } : null,
        variant === "overlay" ? styles.lifted : null,
        style,
      ]}
    >
      <View>
        <Icon name={icon} size={iconSize} color={ink} filled={selected ? true : undefined} />
        <CountBadge count={count} style={styles.count} />
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: "center", justifyContent: "center" },
  lifted: { boxShadow: "0 1px 4px rgba(22,20,15,0.16)" },
  count: { position: "absolute", top: -7, left: 11 },
});
