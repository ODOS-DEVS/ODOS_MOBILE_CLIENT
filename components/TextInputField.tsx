import { Icon, type IconName } from "@/components/ui/Icon";
import { IconButton } from "@/components/ui/IconButton";
import { Txt } from "@/components/ui/Txt";
import Fonts from "@/constants/Fonts";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React, { forwardRef, useState } from "react";
import {
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputInstance,
  type TextInputProps,
  type ViewStyle,
} from "react-native";

// Extends TextInputProps rather than naming a fixed list, so a screen can reach
// the platform behaviour it needs without editing this file. The closed list
// this replaced made two things impossible everywhere the component is used:
// password managers (textContentType / autoComplete), so iOS Keychain and
// Android Autofill never offered saved credentials and iOS never prompted to
// save one; and keyboard submission (returnKeyType / onSubmitEditing plus a ref
// to move focus), so every form had to be submitted by dismissing the keyboard
// and reaching for the button.
type TextInputFieldProps = Omit<TextInputProps, "style"> & {
  label: string;
  icon?: IconName;
  errorMessage?: string;
  helperText?: string;
  /** Beside the label: "Optional", or a link such as "Forgot password?". */
  hint?: React.ReactNode;
  /** At the end of the box, such as a unit or a button. */
  trailing?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  /**
   * Fixed text drawn inside the border, before the input.
   *
   * For the part of a value that is always the same and so should not be
   * something to type -- the `GHA-` on a Ghana Card number, where the
   * placeholder used to invite people to type three letters that were then
   * discarded, making the field look broken.
   */
  prefix?: string;
};

const TextInputField = forwardRef<TextInputInstance, TextInputFieldProps>(function TextInputField(
  {
    label,
    icon,
    secureTextEntry = false,
    errorMessage,
    helperText,
    hint,
    trailing,
    prefix,
    containerStyle,
    autoCapitalize = "sentences",
    autoCorrect = true,
    editable = true,
    multiline = false,
    numberOfLines = 1,
    accessibilityLabel,
    onFocus,
    onBlur,
    ...rest
  },
  ref,
) {
  const { colors, isDark } = useTheme();
  const [isVisible, setIsVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  const note = errorMessage || helperText;

  return (
    <View style={[styles.container, containerStyle]}>
      <View style={styles.labelRow}>
        <Txt variant="label" style={styles.label}>
          {label}
        </Txt>
        {typeof hint === "string" ? (
          <Txt variant="small" color="muted">
            {hint}
          </Txt>
        ) : (
          hint
        )}
      </View>

      <View
        style={[
          styles.box,
          multiline ? styles.boxMultiline : null,
          {
            backgroundColor: colors.surface,
            borderColor: errorMessage ? colors.danger : focused ? colors.foreground : colors.line,
          },
          editable ? null : styles.off,
        ]}
      >
        {icon ? <Icon name={icon} size={18} color={colors.muted} /> : null}

        {prefix ? (
          // Not read aloud on its own: it is part of the field's value, and the
          // accessible name already carries the label.
          <Txt color="muted" tabular importantForAccessibility="no" style={styles.prefix}>
            {prefix}
          </Txt>
        ) : null}

        <TextInput
          {...rest}
          ref={ref}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          placeholderTextColor={colors.placeholder}
          style={[styles.input, { color: colors.foreground }, multiline ? styles.inputMultiline : null]}
          secureTextEntry={secureTextEntry && !isVisible}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          editable={editable}
          multiline={multiline}
          numberOfLines={numberOfLines}
          textAlignVertical={multiline ? "top" : "center"}
          selectionColor={colors.accent}
          keyboardAppearance={isDark ? "dark" : "light"}
          // The visible label sits in a sibling Text, which a screen reader
          // reads separately from the field it belongs to.
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityHint={note}
        />

        {secureTextEntry ? (
          <IconButton
            icon={isVisible ? "eye-off" : "eye"}
            label={isVisible ? "Hide password" : "Show password"}
            onPress={() => setIsVisible(!isVisible)}
            disabled={!editable}
            size={40}
            style={styles.eye}
          />
        ) : null}
        {trailing}
      </View>

      {note ? (
        <Txt variant="small" color={errorMessage ? "danger" : "muted"} accessibilityLiveRegion="polite">
          {note}
        </Txt>
      ) : null}
    </View>
  );
});

export default TextInputField;

const styles = StyleSheet.create({
  container: { gap: 6, marginBottom: 16 },
  labelRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12 },
  label: { flexShrink: 1 },
  box: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 56,
    borderWidth: 2,
    borderCurve: "continuous",
    borderRadius: radius.md,
    paddingHorizontal: 16,
  },
  boxMultiline: { alignItems: "flex-start", paddingVertical: 12 },
  off: { opacity: 0.5 },
  prefix: { marginRight: -8 },
  input: {
    flex: 1,
    minWidth: 0,
    margin: 0,
    paddingHorizontal: 0,
    paddingVertical: 12,
    fontFamily: Fonts.medium,
    // Under 16 the browser zooms into the field.
    fontSize: 16,
    // The box around it already shows the focus; a browser would draw a second one inside.
    outlineStyle: "solid",
    outlineWidth: 0,
  },
  inputMultiline: { minHeight: 90, paddingVertical: 0 },
  eye: { marginRight: -8 },
});
