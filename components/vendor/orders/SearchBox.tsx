import { Icon, IconButton } from "@/components/ui";
import Fonts from "@/constants/Fonts";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from "react-native";

/** A search line for a list, with a cross once something is typed. */
export function SearchBox({
  value,
  onChange,
  placeholder,
  label,
  autoFocus,
  style,
}: {
  value: string;
  onChange: (text: string) => void;
  placeholder: string;
  label: string;
  autoFocus?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, isDark } = useTheme();
  return (
    <View style={[styles.box, { backgroundColor: colors.surfaceMuted }, style]}>
      <Icon name="search" size={18} color={colors.muted} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        accessibilityLabel={label}
        autoFocus={autoFocus}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        selectionColor={colors.accent}
        keyboardAppearance={isDark ? "dark" : "light"}
        style={[styles.input, { color: colors.foreground }]}
      />
      {value ? <IconButton icon="x" label="Clear search" size={40} iconSize={18} onPress={() => onChange("")} style={styles.clear} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 46, borderRadius: radius.lg, borderCurve: "continuous", paddingHorizontal: 14 },
  // Under 16 the browser zooms into the field.
  input: { flex: 1, minWidth: 0, paddingVertical: 10, paddingHorizontal: 0, fontFamily: Fonts.regular, fontSize: 16 },
  clear: { marginRight: -10 },
});
