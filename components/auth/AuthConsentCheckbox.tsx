import { Icon } from "@/components/ui/Icon";
import { Press } from "@/components/ui/Press";
import { Txt } from "@/components/ui/Txt";
import { haptic } from "@/components/ui/haptics";
import { radius, TOUCH } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { router, type Href } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

type AuthConsentCheckboxProps = {
  checked: boolean;
  onToggle: (next: boolean) => void;
  error?: string;
};

const LEGAL = "/(root)/screens/profileScreens/helpAndSupport/LegalPolicy";

export default function AuthConsentCheckbox({ checked, onToggle, error }: AuthConsentCheckboxProps) {
  const { colors } = useTheme();
  const link = (label: string, doc: "terms" | "privacy") => (
    <Txt variant="label" weight="semibold" accessibilityRole="link" onPress={() => router.push(`${LEGAL}?doc=${doc}` as Href)} style={styles.link}>
      {label}
    </Txt>
  );

  return (
    <View>
      <View style={styles.row}>
        <Press
          onPress={() => {
            haptic.tap();
            onToggle(!checked);
          }}
          sink={0.9}
          accessibilityRole="checkbox"
          accessibilityLabel="I agree to the Terms of Service and Privacy Policy"
          accessibilityState={{ checked }}
          accessibilityHint={error}
          style={styles.target}
        >
          <View
            style={[
              styles.box,
              {
                borderColor: error ? colors.danger : checked ? colors.foreground : colors.muted,
                backgroundColor: checked ? colors.foreground : colors.surface,
              },
            ]}
          >
            {checked ? <Icon name="check" size={16} strokeWidth={3} color={colors.background} /> : null}
          </View>
        </Press>
        <Txt variant="label" weight="regular" onPress={() => onToggle(!checked)} style={styles.words}>
          I agree to the {link("Terms of Service", "terms")} and {link("Privacy Policy", "privacy")}.
        </Txt>
      </View>
      {error ? (
        <Txt variant="small" color="danger" accessibilityLiveRegion="polite">{error}</Txt>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", marginLeft: -12 },
  target: { width: TOUCH, height: TOUCH, alignItems: "center", justifyContent: "center" },
  box: { width: 24, height: 24, borderRadius: radius.sm, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  words: { flex: 1 },
  link: { textDecorationLine: "underline" },
});
