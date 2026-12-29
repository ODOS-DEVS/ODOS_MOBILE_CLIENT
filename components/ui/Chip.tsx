import { haptic } from "@/components/ui/haptics";
import { Icon, type IconName } from "@/components/ui/Icon";
import { duration, ease, useReducedMotion, useAnimatedValue } from "@/components/ui/motion";
import { Press } from "@/components/ui/Press";
import { Txt } from "@/components/ui/Txt";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React, { useEffect, useState } from "react";
import { Animated, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

/** One choice in a pill: a size, a filter, a payment method. */
export function Chip({
  label,
  selected = false,
  onPress,
  icon,
  count,
  onRemove,
  disabled,
  style,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  count?: number;
  /** Shows a cross instead of toggling: an applied filter that can be taken off. */
  onRemove?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const ink = selected ? "background" : "foreground";
  return (
    <Press
      onPress={() => {
        haptic.tap();
        (onRemove ?? onPress)?.();
      }}
      disabled={disabled}
      hitSlop={{ top: 4, bottom: 4 }}
      accessibilityLabel={onRemove ? `Remove ${label}` : count === undefined ? label : `${label}, ${count}`}
      accessibilityState={{ selected, disabled }}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? colors.foreground : colors.surface,
          borderColor: selected ? colors.foreground : colors.line,
        },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={16} color={colors[ink]} /> : null}
      <Txt variant="label" color={ink} numberOfLines={1} maxFontSizeMultiplier={1.5}>
        {label}
      </Txt>
      {count === undefined ? null : (
        <Txt variant="small" color={selected ? "background" : "muted"} tabular maxFontSizeMultiplier={1.5}>
          {count}
        </Txt>
      )}
      {onRemove ? <Icon name="x" size={14} color={colors[ink]} /> : null}
    </Press>
  );
}

/** Chips on one line that scrolls sideways, starting at the page margin. */
export function ChipRow({ children, inset = 20, style }: { children: React.ReactNode; inset?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={[styles.row, style]}
      contentContainerStyle={[styles.rowContent, { paddingHorizontal: inset }]}
    >
      {children}
    </ScrollView>
  );
}

export type SegmentOption<T extends string> = { value: T; label: string; count?: number };

/** Two to four views of the same thing, side by side. More than four is a `ChipRow`. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, isDark } = useTheme();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((option) => option.value === value));
  const at = useAnimatedValue(index);
  const step = width / options.length;

  useEffect(() => {
    if (reduced) {
      at.setValue(index);
      return;
    }
    Animated.timing(at, { toValue: index, duration: duration.change, easing: ease.snap, useNativeDriver: true }).start();
  }, [at, index, reduced]);

  return (
    <View style={[styles.segments, { backgroundColor: colors.surfaceMuted }, style]}>
      <View accessibilityRole="tablist" style={styles.track} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {step ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.thumb,
              {
                width: step,
                backgroundColor: isDark ? colors.line : colors.surface,
                transform: [{ translateX: Animated.multiply(at, step) }],
              },
            ]}
          />
        ) : null}
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Press
              key={option.value}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={option.count === undefined ? option.label : `${option.label}, ${option.count}`}
              onPress={() => {
                if (selected) return;
                haptic.tap();
                onChange(option.value);
              }}
              style={styles.segment}
            >
              <Txt
                variant="label"
                weight={selected ? "semibold" : "medium"}
                color={selected ? "foreground" : "muted"}
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}
              >
                {option.count ? `${option.label} ${option.count}` : option.label}
              </Txt>
            </Press>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 40,
    minWidth: 48,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
  },
  row: { flexGrow: 0, flexShrink: 0 },
  rowContent: { gap: 8, alignItems: "center", paddingVertical: 2 },
  segments: { borderRadius: radius.md + 3, padding: 3 },
  track: { flexDirection: "row" },
  thumb: { position: "absolute", top: 0, bottom: 0, left: 0, borderRadius: radius.md, boxShadow: "0 1px 3px rgba(22,20,15,0.12)" },
  segment: { flexGrow: 1, flexBasis: 0, minHeight: 42, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
});
