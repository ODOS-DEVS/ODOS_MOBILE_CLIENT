import AuthField from "@/components/auth/AuthField";
import { Icon } from "@/components/ui/Icon";
import { Txt } from "@/components/ui/Txt";
import { passwordChecks } from "@/constants/password";
import { useTheme } from "@/context/ThemeContext";
import React, { forwardRef, type ComponentProps } from "react";
import { StyleSheet, View, type TextInputInstance } from "react-native";

/**
 * A password being chosen. The rules tick themselves off while it is typed, and
 * the eye shows what was typed, so nobody has to type it twice.
 */
const NewPasswordField = forwardRef<TextInputInstance, ComponentProps<typeof AuthField> & { value: string }>(function NewPasswordField(
  { value, ...props },
  ref,
) {
  const { colors } = useTheme();
  return (
    <View>
      <AuthField
        {...props}
        ref={ref}
        value={value}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="newPassword"
        autoComplete="new-password"
        returnKeyType="go"
        containerStyle={styles.field}
      />
      <View style={styles.rules}>
        {passwordChecks(value).map(({ label, met }) => (
          <View key={label} style={styles.rule} accessible accessibilityLabel={`${label}, ${met ? "done" : "not yet"}`}>
            <Icon name={met ? "check" : "circle"} size={14} strokeWidth={met ? 3 : 2} color={met ? colors.success : colors.muted} />
            <Txt variant="small" color={met ? "foreground" : "muted"}>
              {label}
            </Txt>
          </View>
        ))}
        <Txt variant="small" color="muted">
          Or 12 characters or more of anything you like.
        </Txt>
      </View>
    </View>
  );
});

export default NewPasswordField;

const styles = StyleSheet.create({
  field: { marginBottom: 10 },
  rules: { gap: 4 },
  rule: { flexDirection: "row", alignItems: "center", gap: 8 },
});
