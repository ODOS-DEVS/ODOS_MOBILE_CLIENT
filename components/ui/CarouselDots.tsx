import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

type CarouselDotsProps = {
  count: number;
  activeIndex: number;
  onSelectIndex?: (index: number) => void;
};

export function CarouselDots({ count, activeIndex, onSelectIndex }: CarouselDotsProps) {
  const { colors } = useTheme();
  if (count <= 1) return null;
  return (
    <View style={styles.row}>
      {Array.from({ length: count }, (_, index) => (
        <Pressable
          key={index}
          hitSlop={{ top: 14, bottom: 14 }}
          accessibilityRole="button"
          accessibilityLabel={`Slide ${index + 1} of ${count}`}
          accessibilityState={{ selected: index === activeIndex }}
          onPress={() => onSelectIndex?.(index)}
          style={styles.target}
        >
          <View
            style={[
              styles.dot,
              index === activeIndex
                ? { width: 18, backgroundColor: colors.foreground }
                : { backgroundColor: colors.line },
            ]}
          />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: 8 },
  target: { paddingHorizontal: 4, paddingVertical: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
