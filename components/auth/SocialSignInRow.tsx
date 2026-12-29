import { Icon } from "@/components/ui/Icon";
import { Press } from "@/components/ui/Press";
import { Txt } from "@/components/ui/Txt";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { ActivityIndicator, Image, StyleSheet, View } from "react-native";

type SocialSignInRowProps = {
  onGooglePress: () => void | Promise<void>;
  googleLoading?: boolean;
  onApplePress: () => void | Promise<void>;
  appleLoading?: boolean;
  /** Apple is iOS-only, and only when the OS reports it available. */
  showApple: boolean;
  disabled?: boolean;
};

/**
 * Google, and Apple where the phone has it. Alone, Google gets the full width
 * and its words. Together they are equal halves with the logos only, which both
 * companies allow and which leaves room for the form on a small phone.
 */
export default function SocialSignInRow({
  onGooglePress,
  googleLoading = false,
  onApplePress,
  appleLoading = false,
  showApple,
  disabled = false,
}: SocialSignInRowProps) {
  const { colors, isDark } = useTheme();
  const off = disabled || googleLoading || appleLoading;

  return (
    <View style={styles.row}>
      <Press
        onPress={() => void onGooglePress()}
        disabled={off}
        sink={0.985}
        accessibilityLabel="Continue with Google"
        accessibilityState={{ disabled: off, busy: googleLoading }}
        style={[styles.button, { backgroundColor: colors.surface, borderColor: colors.line }]}
      >
        {googleLoading ? (
          <ActivityIndicator size="small" color={colors.foreground} />
        ) : (
          <Image source={require("@/assets/images/Icon - Google.png")} style={styles.google} resizeMode="contain" />
        )}
        {showApple ? null : (
          <Txt variant="label" weight="semibold" maxFontSizeMultiplier={1.5} style={styles.words}>
            Continue with Google
          </Txt>
        )}
      </Press>

      {showApple ? (
        <Press
          onPress={() => void onApplePress()}
          disabled={off}
          sink={0.985}
          accessibilityLabel="Continue with Apple"
          accessibilityState={{ disabled: off, busy: appleLoading }}
          // Apple asks for black on light and white on dark, which ink on paper already is.
          style={[styles.button, { backgroundColor: colors.foreground, borderColor: colors.foreground }]}
        >
          {appleLoading ? (
            <ActivityIndicator size="small" color={colors.background} />
          ) : (
            <Icon name="logo-apple" size={24} color={isDark ? colors.background : colors.surface} />
          )}
        </Press>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12 },
  button: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    minHeight: 50,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 16,
  },
  google: { width: 20, height: 20 },
  words: { fontSize: 15 },
});
