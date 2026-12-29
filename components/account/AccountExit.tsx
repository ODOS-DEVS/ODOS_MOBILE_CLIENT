import { Press, Txt } from "@/components/ui";
import { useLogOut } from "@/hooks/useLogOut";
import { router, type Href } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

function Out({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} accessibilityLabel={label} style={styles.out}>
      <Txt weight="semibold" color="danger">
        {label}
      </Txt>
    </Press>
  );
}

/** The very end of the page, for both sides of the app. */
export function AccountExit() {
  const { logOut } = useLogOut();
  return (
    <View style={styles.row}>
      <Out label="Log out" onPress={() => void logOut()} />
      <Out label="Delete account" onPress={() => router.push("/(root)/screens/profileScreens/Account/DeleteAccount" as Href)} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", columnGap: 16 },
  out: { minHeight: 48, paddingHorizontal: 16, alignItems: "center", justifyContent: "center" },
});
