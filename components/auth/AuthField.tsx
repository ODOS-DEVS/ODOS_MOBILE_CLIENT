import TextField from "@/components/TextInputField";
import React, { forwardRef, useContext, type ComponentProps } from "react";
import { type TextInputInstance } from "react-native";
import { KeepInView } from "./keyboard";

/** The app's text field, kept in view by the sign-in frame while it has the focus. */
const AuthField = forwardRef<TextInputInstance, ComponentProps<typeof TextField>>(function AuthField({ onFocus, ...props }, ref) {
  const reveal = useContext(KeepInView);
  return (
    <TextField
      {...props}
      ref={ref}
      onFocus={(event) => {
        reveal();
        onFocus?.(event);
      }}
    />
  );
});

export default AuthField;

/** Everything an email field needs for the right keyboard and for autofill. */
export const emailField = {
  label: "Email",
  placeholder: "you@example.com",
  keyboardType: "email-address",
  autoCapitalize: "none",
  autoCorrect: false,
  spellCheck: false,
  autoComplete: "email",
  // Paired with a password field, this is what iOS looks for to offer a saved login.
  textContentType: "username",
} as const;

const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function emailProblem(value: string) {
  const email = value.trim();
  if (!email) return "Enter your email address.";
  return EMAIL_SHAPE.test(email) ? "" : "Enter a valid email address.";
}
