import { Icon, Media, Txt } from "@/components/ui";
import { ease, useAnimatedValue, useReducedMotion } from "@/components/ui/motion";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, PanResponder, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

/** The same place before and after, one photo over the other. Drag sideways to compare them. */
export function BeforeAfter({
  before,
  after,
  name,
  intro = false,
  style,
}: {
  before: string;
  after: string;
  name: string;
  /** Sweeps the handle once when it turns true, to show that it moves. */
  intro?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const [percent, setPercent] = useState(50);
  const at = useAnimatedValue(0.5);
  const held = useRef({ from: 0.5, now: 0.5, width: 0, touched: false });

  useEffect(() => {
    held.current.width = width;
  }, [width]);

  const played = useRef(false);
  useEffect(() => {
    if (!intro || reduced || played.current || !width) return;
    played.current = true;
    const to = (toValue: number) => Animated.timing(at, { toValue, duration: 650, easing: ease.move, useNativeDriver: false });
    const sweep = Animated.sequence([Animated.delay(250), to(0.18), to(0.82), to(0.5)]);
    if (!held.current.touched) sweep.start();
  }, [at, intro, reduced, width]);

  const put = (next: number) => {
    const clear = Math.min(1, Math.max(0, next));
    held.current.now = clear;
    held.current.touched = true;
    at.stopAnimation();
    at.setValue(clear);
  };

  const pan = useMemo(
    () =>
      // eslint-disable-next-line react-hooks/refs -- read while the finger moves, not while drawing
      PanResponder.create({
        // Up and down still scrolls the page.
        onMoveShouldSetPanResponder: (_, move) => Math.abs(move.dx) > 6 && Math.abs(move.dx) > Math.abs(move.dy),
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          at.stopAnimation((value) => {
            held.current.from = value;
          });
        },
        onPanResponderMove: (_, move) => put(held.current.from + move.dx / (held.current.width || 1)),
        onPanResponderRelease: () => setPercent(Math.round(held.current.now * 100)),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `put` only touches refs and the animated value
    [at],
  );

  const step = (by: number) => {
    put(held.current.now + by);
    setPercent(Math.round(held.current.now * 100));
  };
  const left = Animated.multiply(at, width);

  return (
    <View
      {...pan.panHandlers}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={`${name}, compare before and after`}
      accessibilityValue={{ min: 0, max: 100, now: percent, text: `${percent}% before` }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(event) => step(event.nativeEvent.actionName === "increment" ? 0.1 : -0.1)}
      style={[styles.frame, style]}
    >
      <Media source={after} name={name} style={StyleSheet.absoluteFill} />
      <Animated.View style={[styles.before, { width: left }]}>
        <Media source={before} name={name} style={[styles.full, { width }]} />
      </Animated.View>
      <View style={[styles.tag, styles.start, { backgroundColor: colors.scrim }]}>
        <Txt variant="small" weight="medium" color="onImage">
          Before
        </Txt>
      </View>
      <View style={[styles.tag, styles.end, { backgroundColor: colors.scrim }]}>
        <Txt variant="small" weight="medium" color="onImage">
          After
        </Txt>
      </View>
      <Animated.View pointerEvents="none" style={[styles.line, { backgroundColor: colors.onImage, transform: [{ translateX: left }] }]}>
        <View style={[styles.grip, { backgroundColor: colors.onImage }]}>
          <Icon name="chevrons-left-right" size={20} color={colors.alwaysDark} />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: "hidden", aspectRatio: 4 / 3, borderRadius: radius.lg },
  before: { position: "absolute", left: 0, top: 0, bottom: 0, overflow: "hidden" },
  full: { height: "100%" },
  tag: { position: "absolute", top: 10, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 3 },
  start: { left: 10 },
  end: { right: 10 },
  line: { position: "absolute", left: -1, top: 0, bottom: 0, width: 2, alignItems: "center", justifyContent: "center" },
  grip: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
});
