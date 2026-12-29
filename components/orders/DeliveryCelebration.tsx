import { ease, haptic, Icon, Txt, useReducedMotion } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Modal, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";

const PIECES = 28;
const FALL_MS = 1900;
const STAYS_MS = 2600;

/** Scattered by position in the list, so a redraw never moves a piece that is already falling. */
const scatter = (index: number, salt: number) => {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

/** The moment an order arrives while its page is open. Closes by itself, or on a tap. */
export default function DeliveryCelebration({ visible, onDone }: { visible: boolean; onDone: () => void }) {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const [fall] = useState(() => new Animated.Value(0));
  const [mark] = useState(() => new Animated.Value(0));
  const [inks] = useState(["accent", "success", "warning", "onImage"] as const);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  useEffect(() => {
    if (!visible) return;
    haptic.success();
    fall.setValue(0);
    mark.setValue(reduced ? 1 : 0);
    if (!reduced) {
      Animated.parallel([
        Animated.timing(fall, { toValue: 1, duration: FALL_MS, easing: Easing.linear, useNativeDriver: true }),
        Animated.timing(mark, { toValue: 1, duration: 420, easing: ease.snap, useNativeDriver: true }),
      ]).start();
    }
    const timer = setTimeout(() => done.current(), STAYS_MS);
    return () => clearTimeout(timer);
  }, [fall, mark, reduced, visible]);

  if (!visible) return null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onDone} statusBarTranslucent>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Your order has arrived. Close"
        style={[styles.page, { backgroundColor: colors.backdrop }]}
        onPress={onDone}
      >
        {reduced
          ? null
          : Array.from({ length: PIECES }, (_, index) => {
              const start = scatter(index, 1) * 0.3;
              const size = 6 + scatter(index, 2) * 7;
              return (
                <Animated.View
                  key={index}
                  style={[
                    styles.piece,
                    {
                      left: scatter(index, 3) * width,
                      width: size,
                      height: size * (index % 3 ? 1 : 1.8),
                      borderRadius: index % 2 ? size : 2,
                      backgroundColor: colors[inks[index % inks.length]],
                      opacity: fall.interpolate({ inputRange: [0, start, 0.75, 1], outputRange: [0, 1, 1, 0] }),
                      transform: [
                        {
                          translateY: fall.interpolate({
                            inputRange: [start, 1],
                            outputRange: [-20, height * (0.6 + scatter(index, 4) * 0.4)],
                            extrapolate: "clamp",
                          }),
                        },
                        { translateX: fall.interpolate({ inputRange: [0, 1], outputRange: [0, (scatter(index, 5) - 0.5) * 120] }) },
                        { rotate: fall.interpolate({ inputRange: [0, 1], outputRange: ["0deg", index % 2 ? "300deg" : "-300deg"] }) },
                      ],
                    },
                  ]}
                />
              );
            })}
        <Animated.View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              opacity: mark,
              transform: [{ scale: mark.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }],
            },
          ]}
        >
          <View style={[styles.tick, { backgroundColor: colors.success }]}>
            <Icon name="check" size={34} color={colors.background} strokeWidth={3} />
          </View>
          <Txt variant="heading" align="center">
            Your order has arrived
          </Txt>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  piece: { position: "absolute", top: 0 },
  card: { borderRadius: 16, paddingHorizontal: 28, paddingVertical: 24, alignItems: "center", gap: 14 },
  tick: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center" },
});
