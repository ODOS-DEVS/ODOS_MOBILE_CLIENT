import { Pop } from "@/components/brand/Reveal";
import { haptic, Icon, Txt, useReducedMotion } from "@/components/ui";
import { cloth } from "@/constants/theme";
import React, { useEffect, useRef } from "react";
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";

const DOT = 64;
const LAND_MS = 380;
const OPEN_MS = 520;
const STAYS_MS = 3200;

/** The moment an order arrives while its page is open: the dot lands and opens over the screen. Closes by itself, or on a tap. */
export default function DeliveryCelebration({ visible, collected, onDone }: { visible: boolean; collected: boolean; onDone: () => void }) {
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    if (!visible) return;
    haptic.success();
    const timer = setTimeout(() => done.current(), STAYS_MS);
    return () => clearTimeout(timer);
  }, [visible]);

  if (!visible) return null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onDone} statusBarTranslucent navigationBarTranslucent>
      <Moment collected={collected} onDone={onDone} />
    </Modal>
  );
}

function Moment({ collected, onDone }: { collected: boolean; onDone: () => void }) {
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const size = useSharedValue(reduced ? 1 : 0);
  const fall = useSharedValue(reduced ? 1 : 0);
  // Enough for the dot to cover the corners from the middle.
  const cover = (Math.hypot(width, height) / DOT) * 1.05;
  useEffect(() => {
    if (reduced) return;
    fall.value = withTiming(1, { duration: LAND_MS, easing: Easing.bounce });
    size.value = withDelay(LAND_MS, withTiming(1, { duration: OPEN_MS, easing: Easing.bezier(0.7, 0, 0.2, 1) }));
  }, [fall, reduced, size]);
  const dot = useAnimatedStyle(() => ({
    transform: [{ translateY: (fall.value - 1) * height * 0.6 }, { scale: 1 + size.value * (cover - 1) }],
  }));
  const after = LAND_MS + OPEN_MS - 140;
  const words = reduced ? undefined : FadeInDown.delay(after + 120).springify();

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${collected ? "You have your order" : "Your order has arrived"}. Close`} style={styles.page} onPress={onDone}>
      <Animated.View style={[styles.dot, dot]} />
      <Pop delay={after}>
        <View style={styles.tick}>
          <Icon name="check" size={56} color={cloth.dot.fill} strokeWidth={3.4} />
        </View>
      </Pop>
      <Animated.View entering={words}>
        <Txt variant="hero" align="center" style={styles.words}>
          {collected ? "All yours." : "It’s here."}
        </Txt>
        <Txt weight="medium" align="center" style={styles.words}>
          Enjoy your order.
        </Txt>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: "center", justifyContent: "center", gap: 24, padding: 24, overflow: "hidden" },
  dot: { position: "absolute", width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: cloth.dot.fill },
  tick: { width: 116, height: 116, borderRadius: 58, backgroundColor: cloth.night.fill, alignItems: "center", justifyContent: "center" },
  words: { color: cloth.dot.ink },
});
