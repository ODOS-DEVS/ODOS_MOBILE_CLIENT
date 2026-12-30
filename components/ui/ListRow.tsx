import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { haptic } from "@/components/ui/haptics";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Press } from "@/components/ui/Press";
import { Txt } from "@/components/ui/Txt";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { Platform, StyleSheet, Switch, View, type StyleProp, type ViewStyle } from "react-native";

export type ListRowProps = {
  title: string;
  description?: string;
  icon?: IconName;
  /** Replaces the icon: a photo, a logo, an avatar. */
  leading?: React.ReactNode;
  /** The current state, readable without opening the row. */
  value?: string;
  badge?: { label: string; tone?: BadgeTone };
  /** Replaces the chevron. */
  trailing?: React.ReactNode;
  onPress?: () => void;
  /** For deleting and signing out. */
  destructive?: boolean;
  disabled?: boolean;
  /** Hairline under the row. Leave it off on the last one. */
  divider?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/** One line of a menu, a settings page or a list of things. */
export function ListRow({
  title,
  description,
  icon,
  leading,
  value,
  badge,
  trailing,
  onPress,
  destructive = false,
  disabled = false,
  divider = false,
  accessibilityLabel,
  style,
}: ListRowProps) {
  const { colors } = useTheme();
  const body = (
    <>
      {leading ?? (icon ? <Icon name={icon} size={20} filled={false} color={destructive ? colors.danger : colors.muted} /> : null)}
      <View style={styles.words}>
        <Txt weight="medium" color={destructive ? "danger" : "foreground"} numberOfLines={2}>
          {title}
        </Txt>
        {description ? (
          <Txt variant="small" color="muted" numberOfLines={3}>
            {description}
          </Txt>
        ) : null}
      </View>
      {value ? (
        <Txt variant="small" color="muted" numberOfLines={1} style={styles.value}>
          {value}
        </Txt>
      ) : null}
      {badge ? <Badge {...badge} style={styles.badge} /> : null}
      {trailing ?? (onPress ? <Icon name="chevron-right" size={18} color={colors.muted} /> : null)}
    </>
  );
  const look = [styles.row, divider ? { borderBottomWidth: 1, borderBottomColor: colors.line } : null, style];

  if (!onPress) return <View style={look}>{body}</View>;
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      sink={0.99}
      accessibilityLabel={accessibilityLabel ?? [title, value, badge?.label, description].filter(Boolean).join(", ")}
      accessibilityState={{ disabled }}
      style={look}
    >
      {body}
    </Press>
  );
}

export function Toggle({ value, onChange, disabled, label }: { value: boolean; onChange: (next: boolean) => void; disabled?: boolean; label: string }) {
  const { colors } = useTheme();
  return (
    <Press
      sink={1}
      disabled={disabled}
      // The switch is thin, so the space around it counts as well.
      hitSlop={12}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }}
      onPress={() => {
        haptic.tap();
        onChange(!value);
      }}
    >
      <View pointerEvents="none" aria-hidden>
        <Switch
          value={value}
          trackColor={{ false: colors.line, true: colors.accent }}
          thumbColor="#ffffff"
          // Browsers only: they turn the thumb green when it is on.
          {...(Platform.OS === "web" ? { activeThumbColor: "#ffffff" } : null)}
          ios_backgroundColor={colors.line}
        />
      </View>
    </Press>
  );
}

/** A setting that is on or off. */
export function ToggleRow({
  value,
  onChange,
  disabled,
  ...row
}: Omit<ListRowProps, "value" | "badge" | "trailing" | "onPress"> & { value: boolean; onChange: (next: boolean) => void }) {
  return <ListRow {...row} trailing={<Toggle value={value} disabled={disabled} label={row.title} onChange={onChange} />} />;
}

/** Holds rows that belong together. `soft` is a quiet fill in place of the outline. */
export function RowGroup({ children, soft = false, style }: { children: React.ReactNode; soft?: boolean; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.group, soft ? { backgroundColor: colors.surfaceMuted, borderWidth: 0 } : { backgroundColor: colors.surface, borderColor: colors.line }, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 56, paddingHorizontal: 16, paddingVertical: 10 },
  words: { flex: 1, minWidth: 0, gap: 1 },
  value: { flexShrink: 1, maxWidth: "40%" },
  badge: { alignSelf: "center" },
  group: { borderWidth: 1, borderRadius: radius.lg, overflow: "hidden" },
});
