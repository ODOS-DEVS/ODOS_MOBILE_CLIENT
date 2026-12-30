import { Txt } from "@/components/ui";
import { cloth, radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { codeDigits, spokenCode } from "@/utils/deliveryStatus";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

const TILES = [cloth.maize, cloth.rose, cloth.sky, cloth.dot] as const;

/**
 * A 4-digit handover code, large enough to read out across a counter or a doorstep.
 *
 * Each digit has its own tile so "4719" can't be misread as "47 19". Screen readers get the
 * digits one at a time ("Drop-off code: 4, 7, 1, 9") instead of "four thousand seven hundred…".
 */
export function HandoverCode({
  label,
  code,
  instruction,
  now = false,
  children,
  style,
}: {
  /** "Your code", "Pickup code". */
  label: string;
  code: string | null | undefined;
  /** The one line telling the holder when to give it. */
  instruction: string;
  /** This is the moment to use it, so it stands out from the page. */
  now?: boolean;
  /** More about the code, such as the tries left at it. */
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const digits = codeDigits(code);
  if (!digits) return null;
  const ink = now ? "background" : "foreground";
  return (
    <View style={[styles.box, { backgroundColor: now ? colors.foreground : colors.surfaceMuted }, style]}>
      <Txt variant="subheading" color={ink}>
        {label}
      </Txt>
      <View style={styles.digits} accessible accessibilityRole="text" accessibilityLabel={spokenCode(label, code)}>
        {digits.map((digit, index) => {
          const tile = TILES[index % TILES.length];
          return (
            <View key={index} style={[styles.digit, { backgroundColor: tile.fill }]}>
              <Txt weight="extrabold" tabular maxFontSizeMultiplier={1.2} style={[styles.number, { color: tile.ink }]}>
                {digit}
              </Txt>
            </View>
          );
        })}
      </View>
      <Txt variant="small" color={ink}>
        {instruction}
      </Txt>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.xl, borderCurve: "continuous", padding: 18, gap: 12 },
  digits: { flexDirection: "row", gap: 8, maxWidth: 360 },
  digit: { flex: 1, minHeight: 76, alignItems: "center", justifyContent: "center", borderRadius: radius.md, borderCurve: "continuous" },
  number: { fontSize: 42, lineHeight: 50, letterSpacing: 0 },
});
