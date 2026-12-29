import { Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { codeDigits, spokenCode } from "@/utils/deliveryStatus";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

/**
 * A 4-digit handover code, large enough to read out across a counter or a doorstep.
 *
 * Each digit sits in its own box so "4719" can't be misread as "47 19". Screen readers get the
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
  /** "Your drop-off code", "Pickup code". */
  label: string;
  code: string | null | undefined;
  /** The one line telling the holder when to give it. */
  instruction: string;
  /** The rider is there: this is the moment to use it, so it stands out from the page. */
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
    <View
      style={[styles.box, { backgroundColor: now ? colors.foreground : colors.surface, borderColor: now ? colors.foreground : colors.line }, style]}
    >
      <Txt variant="label" color={ink}>
        {label}
      </Txt>
      <View style={styles.digits} accessible accessibilityRole="text" accessibilityLabel={spokenCode(label, code)}>
        {digits.map((digit, index) => (
          <View key={index} style={[styles.digit, { backgroundColor: now ? colors.background : colors.surfaceMuted }]}>
            <Txt weight="semibold" tabular maxFontSizeMultiplier={1.3} style={styles.number}>
              {digit}
            </Txt>
          </View>
        ))}
      </View>
      <Txt variant="small" color={ink}>
        {instruction}
      </Txt>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: radius.lg, padding: 14, gap: 10 },
  digits: { flexDirection: "row", gap: 8, maxWidth: 320 },
  digit: { flex: 1, minHeight: 56, alignItems: "center", justifyContent: "center", borderRadius: radius.md },
  number: { fontSize: 32, lineHeight: 40, letterSpacing: 0 },
});
