import { Rule } from "@/components/ui/Card";
import { Txt } from "@/components/ui/Txt";
import React from "react";
import { StyleSheet, View } from "react-native";

export default function AuthDivider({ label = "or" }: { label?: string }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.line}><Rule /></View>
      <Txt variant="small" color="muted">{label}</Txt>
      <View style={styles.line}><Rule /></View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 14 },
  line: { flex: 1 },
});
