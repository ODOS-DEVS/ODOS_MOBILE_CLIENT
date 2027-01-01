import { coverHeight } from "@/components/store/PlaceCard";
import { IconButton, Skeleton } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** The shapes of a shop's or market's page while it is on its way. */
export function PlaceWaiting({ label, inset, width, onBack }: { label: string; inset: number; width: number; onBack: () => void }) {
  const { colors } = useTheme();
  const { top } = useSafeAreaInsets();
  return (
    <View accessibilityLabel={label} style={[styles.screen, { backgroundColor: colors.background }]}>
      <Skeleton round={0} height={coverHeight(width, top)} />
      <IconButton icon="arrow-left" variant="overlay" size={38} label="Back" onPress={onBack} style={[styles.back, { top: top + 7 }]} />
      <View style={[styles.card, { marginHorizontal: inset, borderColor: colors.line, backgroundColor: colors.background }]}>
        <Skeleton width="60%" height={20} />
        <Skeleton width="80%" height={14} />
        <Skeleton height={44} />
      </View>
      <Skeleton height={46} round={12} style={{ marginHorizontal: inset, marginTop: 12 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  back: { position: "absolute", left: 16 },
  card: { marginTop: -44, borderWidth: 1, borderRadius: radius.xl, borderCurve: "continuous", padding: 14, gap: 12 },
});
