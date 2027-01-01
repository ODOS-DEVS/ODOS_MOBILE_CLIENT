import { GoneState, ScreenHeader } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { View } from "react-native";

/** A link to a page this version of the app doesn't have. */
export default function NotFoundScreen() {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader />
      <GoneState title="We couldn’t find that page" />
    </View>
  );
}
