import { KeepInView } from "@/components/auth/keyboard";
import { Txt } from "@/components/ui/Txt";
import Fonts from "@/constants/Fonts";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React, { useContext, useEffect, useRef, useState } from "react";
import { StyleSheet, TextInput, View, type StyleProp, type TextInputInstance, type ViewStyle } from "react-native";

export const OTP_LENGTH = 6;

type OtpCodeInputProps = {
  value: string[];
  onChange: (next: string[]) => void;
  onComplete?: (code: string) => void;
  /** Smaller boxes, for panels inside another form. */
  compact?: boolean;
  autoFocus?: boolean;
  editable?: boolean;
  invalid?: boolean;
  /** Where the code was sent, which decides who offers to fill it in. */
  source?: "sms" | "email";
  containerStyle?: StyleProp<ViewStyle>;
};

function digitsToArray(code: string) {
  const chars = code.replace(/\D/g, "").slice(0, OTP_LENGTH).split("");
  return Array.from({ length: OTP_LENGTH }, (_, index) => chars[index] ?? "");
}

/**
 * Six boxes over one real text field, so the phone can offer the code from the
 * message, and pasting and deleting work as they do anywhere else.
 */
export default function OtpCodeInput({
  value,
  onChange,
  onComplete,
  compact = false,
  autoFocus = false,
  editable = true,
  invalid = false,
  source = "sms",
  containerStyle,
}: OtpCodeInputProps) {
  const { colors, isDark } = useTheme();
  const reveal = useContext(KeepInView);
  const input = useRef<TextInputInstance | null>(null);
  const [focused, setFocused] = useState(false);
  const code = value.join("");

  useEffect(() => {
    if (!autoFocus || !editable) return;
    // Once the screen has finished arriving; sooner, and Android keeps the keyboard shut.
    const timer = setTimeout(() => input.current?.focus(), 350);
    return () => clearTimeout(timer);
  }, [autoFocus, editable]);

  const type = (text: string) => {
    const digits = text.replace(/\D/g, "").slice(0, OTP_LENGTH);
    onChange(digitsToArray(digits));
    if (digits.length === OTP_LENGTH && digits !== code) onComplete?.(digits);
  };

  return (
    <View style={[styles.row, compact ? styles.rowCompact : null, containerStyle]}>
      {value.map((digit, index) => {
        const next = focused && index === Math.min(code.length, OTP_LENGTH - 1);
        return (
          <View
            key={index}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[
              styles.box,
              compact ? styles.boxCompact : null,
              {
                backgroundColor: digit || next ? colors.surface : colors.surfaceMuted,
                borderColor: invalid ? colors.danger : next || digit ? colors.foreground : "transparent",
                borderWidth: 1.5,
              },
              editable ? null : styles.off,
            ]}
          >
            <Txt tabular maxFontSizeMultiplier={1.3} style={compact ? styles.digitCompact : styles.digit}>
              {digit}
            </Txt>
          </View>
        );
      })}
      <TextInput
        ref={input}
        value={code}
        onChangeText={type}
        onFocus={() => {
          setFocused(true);
          reveal();
        }}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        keyboardAppearance={isDark ? "dark" : "light"}
        textContentType="oneTimeCode"
        autoComplete={source === "sms" ? "sms-otp" : "one-time-code"}
        // Room for a pasted "123 456", which is trimmed above.
        maxLength={OTP_LENGTH + 6}
        editable={editable}
        caretHidden
        selectionColor="transparent"
        accessibilityLabel={`${OTP_LENGTH}-digit code`}
        style={[StyleSheet.absoluteFill, styles.input]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 8 },
  rowCompact: { gap: 6, marginBottom: 8 },
  box: { flex: 1, maxWidth: 60, minHeight: 54, borderRadius: radius.md, borderCurve: "continuous", alignItems: "center", justifyContent: "center" },
  boxCompact: { maxWidth: 44, minHeight: 48 },
  off: { opacity: 0.6 },
  digit: { fontFamily: Fonts.extrabold, fontSize: 22, lineHeight: 28 },
  digitCompact: { fontFamily: Fonts.semibold, fontSize: 18, lineHeight: 24 },
  input: { color: "transparent", backgroundColor: "transparent", fontSize: 16, outlineStyle: "solid", outlineWidth: 0 },
});
