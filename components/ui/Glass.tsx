import { useTheme } from "@/context/ThemeContext";
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import React, { useEffect, useState } from "react";
import { AccessibilityInfo, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

function hasLiquidGlass() {
  if (Platform.OS !== "ios") return false;
  try {
    return isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
  } catch {
    // A build made before the module was linked. It gets the solid bar.
    return false;
  }
}

const LIQUID = hasLiquidGlass();

/** True when the phone asks for solid surfaces instead of see-through ones. */
function useReduceTransparency() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (Platform.OS !== "ios") return;
    let mounted = true;
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then((value) => mounted && setReduced(value))
      .catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener("reduceTransparencyChanged", setReduced);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);
  return reduced;
}

const TINT = { light: "rgba(255,255,255,0.5)", dark: "rgba(27,26,22,0.55)" };
/** Without a blur behind it the bar is nearly solid, so words on it stay readable. */
const NEARLY_SOLID = { light: "rgba(255,255,255,0.96)", dark: "rgba(27,26,22,0.96)" };

/**
 * The floating material, for the tab bar and nothing that scrolls. Liquid Glass on
 * iPhones that have it, a blur in browsers, a nearly solid surface elsewhere.
 * Never fade it with `opacity`: Liquid Glass stops drawing.
 */
export function Glass({ radius, style, children }: { radius: number; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const { colors, isDark } = useTheme();
  const opaque = useReduceTransparency();
  const scheme = isDark ? "dark" : "light";
  const corner = { borderRadius: radius };

  if (LIQUID && !opaque) {
    return (
      <View style={[corner, style]}>
        <GlassView glassEffectStyle="regular" colorScheme={scheme} tintColor={TINT[scheme]} style={[StyleSheet.absoluteFill, corner]} />
        {children}
      </View>
    );
  }

  const fill = opaque ? colors.surface : Platform.OS === "web" ? TINT[scheme] : NEARLY_SOLID[scheme];
  const blur = Platform.OS === "web" ? ({ backdropFilter: "blur(22px) saturate(1.6)" } as object) : null;
  return (
    <View style={[corner, isDark ? styles.shadowDark : styles.shadow, style]}>
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, corner, isDark ? styles.edgeDark : styles.edge, { backgroundColor: fill }, blur]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: { boxShadow: "0 8px 28px rgba(22,20,15,0.18), 0 1px 4px rgba(22,20,15,0.10)" },
  shadowDark: { boxShadow: "0 8px 28px rgba(0,0,0,0.5)" },
  edge: { borderWidth: 1, borderColor: "rgba(22,20,15,0.07)" },
  edgeDark: { borderWidth: 1, borderColor: "rgba(255,255,255,0.13)" },
});
