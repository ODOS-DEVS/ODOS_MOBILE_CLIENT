import React from "react";
import { StyleSheet, View } from "react-native";

const STRIPS = 7;

/** A shop's awning in its own cloth. It marks anything that is a shop, on cards and on its page. */
export function Awning({ width, fill, height = 30, strips = STRIPS }: { width: number; fill: string; height?: number; strips?: number }) {
  const strip = width / strips;
  return (
    <View pointerEvents="none" style={[styles.row, { width }]}>
      {Array.from({ length: strips }, (_, index) => (
        <View
          key={index}
          style={{ width: strip, height, backgroundColor: index % 2 ? "#ffffff" : fill, borderBottomLeftRadius: strip / 2, borderBottomRightRadius: strip / 2 }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: "row" } });
