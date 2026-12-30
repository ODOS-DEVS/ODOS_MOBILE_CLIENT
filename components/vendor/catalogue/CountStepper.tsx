import { IconButton } from "@/components/ui";
import Fonts from "@/constants/Fonts";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from "react-native";

/** A stock count: a tap up or down, or typed straight in. */
export function CountStepper({
  name,
  text,
  onStep,
  onType,
  onBlur,
  wide = false,
  autoFocus,
  style,
}: {
  /** The product, for screen readers. */
  name: string;
  text: string;
  onStep: (next: number) => void;
  /** Digits only, and empty while the box is empty. */
  onType: (digits: string) => void;
  onBlur?: () => void;
  /** Fills its space, for a sheet. */
  wide?: boolean;
  autoFocus?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, isDark } = useTheme();
  const now = Number(text || 0);
  const ground = { backgroundColor: colors.background };
  return (
    <View style={[styles.box, { backgroundColor: colors.surfaceMuted }, style]}>
      <IconButton icon="minus" label={`One less ${name}`} disabled={now <= 0} onPress={() => onStep(Math.max(0, now - 1))} size={wide ? 44 : 34} style={ground} />
      <TextInput
        value={text}
        onChangeText={(typed) => onType(typed.replace(/\D/g, "").slice(0, 6))}
        onBlur={onBlur}
        autoFocus={autoFocus}
        keyboardType="number-pad"
        returnKeyType="done"
        selectTextOnFocus
        hitSlop={{ top: 5, bottom: 5 }}
        accessibilityLabel={`Stock for ${name}`}
        selectionColor={colors.accent}
        keyboardAppearance={isDark ? "dark" : "light"}
        style={[styles.count, wide ? styles.wide : null, { color: colors.foreground }]}
      />
      <IconButton icon="plus" label={`One more ${name}`} onPress={() => onStep(now + 1)} size={wide ? 44 : 34} style={ground} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: "row", alignItems: "center", borderRadius: radius.full, padding: 4 },
  count: { width: 44, height: 34, padding: 0, textAlign: "center", fontFamily: Fonts.bold, fontSize: 16, fontVariant: ["tabular-nums"] },
  wide: { flex: 1, width: undefined, height: 44, fontSize: 18 },
});
