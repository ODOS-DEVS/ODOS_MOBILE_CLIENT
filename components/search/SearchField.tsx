import { Icon } from "@/components/ui/Icon";
import { IconButton } from "@/components/ui/IconButton";
import { Press } from "@/components/ui/Press";
import { Txt } from "@/components/ui/Txt";
import Fonts from "@/constants/Fonts";
import { TOUCH } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useResponsive } from "@/styles/responsive";
import React, { useState } from "react";
import { StyleSheet, TextInput, View, type ViewStyle } from "react-native";

type SearchFieldProps = {
  placeholder?: string;
  value?: string;
  onChangeText?: (value: string) => void;
  /** Makes the field a button that opens search. */
  onPress?: () => void;
  onSubmit?: () => void;
  containerStyle?: ViewStyle;
  /** Fills its parent instead of keeping the page's side margins. */
  embedded?: boolean;
  /** Kept for older callers. Search is one size now. */
  size?: "default" | "large";
  autoFocus?: boolean;
  showClear?: boolean;
};

export default function SearchField({
  placeholder = "Search products and stores",
  value = "",
  onChangeText,
  onPress,
  onSubmit,
  containerStyle,
  embedded = false,
  autoFocus = false,
  showClear = true,
}: SearchFieldProps) {
  const { horizontalPadding } = useResponsive();
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  const box = [
    styles.box,
    { borderColor: focused ? colors.foreground : "transparent", backgroundColor: colors.surfaceMuted },
    embedded ? styles.embedded : { marginTop: 12, marginHorizontal: horizontalPadding },
    containerStyle,
  ];
  const glass = <Icon name="search" size={18} strokeWidth={2.2} color={colors.foreground} />;

  if (onPress && !onChangeText) {
    return (
      <Press sink={0.99} onPress={onPress} accessibilityRole="search" accessibilityLabel={placeholder} style={box}>
        {glass}
        <Txt color="muted" weight="medium" numberOfLines={1} style={styles.words}>
          {placeholder}
        </Txt>
      </Press>
    );
  }

  return (
    <View style={box}>
      {glass}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        accessibilityLabel={placeholder}
        style={[styles.input, { color: colors.foreground }]}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        autoFocus={autoFocus}
        onSubmitEditing={onSubmit}
      />
      {showClear && value.length > 0 ? (
        <IconButton icon="x" iconSize={18} size={36} label="Clear search" onPress={() => onChangeText?.("")} style={styles.clear} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1.5,
    borderRadius: 12,
    borderCurve: "continuous",
    paddingHorizontal: 14,
  },
  embedded: { alignSelf: "stretch", width: "100%" },
  words: { flex: 1 },
  // Browsers draw their own focus ring; the border already answers focus.
  input: { flex: 1, minWidth: 0, minHeight: TOUCH - 2, paddingVertical: 0, fontFamily: Fonts.medium, fontSize: 14.5, outlineWidth: 0 },
  clear: { marginRight: -8 },
});
