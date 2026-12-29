import { IconButton } from "@/components/ui/IconButton";
import { Txt } from "@/components/ui/Txt";
import { useTheme } from "@/context/ThemeContext";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** The top of a pushed screen: back, its name, and up to two actions. */
export function ScreenHeader({
  title,
  subtitle,
  onBack,
  back = true,
  actions,
  inset = true,
  style,
}: {
  title?: string;
  subtitle?: string;
  /** Defaults to the previous screen, or Home when there is none. */
  onBack?: () => void;
  back?: boolean;
  actions?: React.ReactNode;
  /** Adds the status bar's height. Off inside a SafeAreaView. */
  inset?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const goBack = () => {
    if (onBack) onBack();
    else if (router.canGoBack()) router.back();
    else router.replace("/(root)/(tabs)");
  };
  return (
    <View style={[styles.header, { backgroundColor: colors.background, paddingTop: inset ? insets.top + 4 : 4 }, style]}>
      {back ? <IconButton icon="arrow-left" variant="soft" label="Back" onPress={goBack} /> : <View style={styles.edge} />}
      <View style={styles.titles}>
        {title ? (
          <Txt variant="subheading" accessibilityRole="header" numberOfLines={1}>
            {title}
          </Txt>
        ) : null}
        {subtitle ? (
          <Txt variant="caption" color="muted" numberOfLines={1}>
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {actions}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingHorizontal: 16, paddingBottom: 6 },
  edge: { width: 8 },
  titles: { flex: 1, minWidth: 0 },
});
