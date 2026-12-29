import { Txt } from "@/components/ui/Txt";
import { useReducedMotion } from "@/components/ui/motion";
import Fonts from "@/constants/Fonts";
import { useTheme } from "@/context/ThemeContext";
import React, { type ReactNode } from "react";
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { Easing, FadeIn, Keyframe } from "react-native-reanimated";

export { useReducedMotion };

/**
 * The size of the picture that draws the mark 119 points wide, which is how
 * Android's own splash shows it. Starting anywhere else makes the mark jump.
 */
export const LAUNCH_MARK = 132;

type LaunchBackdropProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** The page colour, the same as the native splash behind it in both themes. */
export function LaunchBackdrop({ children, style }: LaunchBackdropProps) {
  const { colors } = useTheme();
  return <View style={[styles.backdrop, { backgroundColor: colors.background }, style]}>{children}</View>;
}

type OdosMarkProps = {
  size?: number;
  /** One small dip and rise, like an awning dropping open. False keeps it still. */
  animate?: boolean;
  delayMs?: number;
};

// It starts at full size and full strength, so the native splash hands over without a flicker.
const open = new Keyframe({
  0: { transform: [{ scaleY: 1 }] },
  35: { transform: [{ scaleY: 0.92 }], easing: Easing.inOut(Easing.quad) },
  70: { transform: [{ scaleY: 1.03 }], easing: Easing.out(Easing.cubic) },
  100: { transform: [{ scaleY: 1 }], easing: Easing.inOut(Easing.quad) },
});

/** The O under its striped canopy. */
export function OdosMark({ size = LAUNCH_MARK, animate = true, delayMs = 0 }: OdosMarkProps) {
  const { isDark } = useTheme();
  const reduced = useReducedMotion();
  return (
    <Animated.View
      entering={animate && !reduced ? open.duration(620).delay(delayMs) : undefined}
      style={styles.mark}
    >
      <Image
        source={isDark ? require("@/assets/images/logo-mark-dark.png") : require("@/assets/images/logo-mark.png")}
        style={{ width: size, height: size }}
        fadeDuration={0}
        accessibilityIgnoresInvertColors
      />
    </Animated.View>
  );
}

type OdosWordmarkProps = {
  compact?: boolean;
  delayMs?: number;
  /** False shows it at once, for screens that are not opening the app. */
  animate?: boolean;
};

/** "odos." as the website writes it. */
export function OdosWordmark({ compact = false, delayMs = 260, animate = true }: OdosWordmarkProps) {
  const reduced = useReducedMotion();
  return (
    <Animated.View entering={animate && !reduced ? FadeIn.duration(320).delay(delayMs) : undefined}>
      <Txt accessibilityLabel="ODOS" maxFontSizeMultiplier={1.2} style={[styles.word, compact ? styles.compact : null]}>
        odos
        <Txt color="accent" maxFontSizeMultiplier={1.2} style={[styles.word, compact ? styles.compact : null]}>.</Txt>
      </Txt>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1 },
  mark: { transformOrigin: "bottom" },
  word: { fontFamily: Fonts.bold, fontSize: 36, lineHeight: 44, letterSpacing: -1.4 },
  compact: { fontSize: 24, lineHeight: 30, letterSpacing: -0.9 },
});
